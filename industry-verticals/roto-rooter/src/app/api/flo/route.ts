import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import scConfig from 'sitecore.config';
import { findLocation, FoundLocation } from 'lib/rr-locations-server';
import { entryText, IndexEntry, searchIndex, SearchHit, siteIndex } from 'lib/rr-site-index';
import { advisoriesFor, LocalAdvisory } from 'lib/rr-local-advisories';

/**
 * POST /api/flo: the FLO assistant (FloAssistant component, footer partial design).
 * With ANTHROPIC_API_KEY set (or another Anthropic credential the SDK finds), Claude answers, using three tools that
 * only read this site's Sitecore content: search_site / read_article (Tips & How-To articles and pages), find_location
 * (Location Details records) and schedule_service (the booking link of the chosen location, or the Schedule Service
 * page). FLO never books by itself: it hands the visitor the booking link or the phone number.
 * Without a credential, FLO is a site search assistant: intent rules (emergency, schedule, location) plus the same
 * site search.
 *
 * Local answers: FLO works out the visitor's Roto-Rooter location (a ZIP in the question, else the location chosen on
 * the site, else the demo override `demoGeo`, else Vercel's IP geolocation headers) and answers with that branch's
 * phone and booking link plus the Local Advisories (Sitecore content, Data/Local Advisories) that fit the question.
 */

export const dynamic = 'force-dynamic';

type Turn = { role: 'user' | 'assistant'; text: string };
type Ctx = {
  phone?: string;
  scheduleUrl?: string;
  findUrl?: string;
  location?: { city?: string; state?: string; phone?: string; page?: string; booking?: { href: string } } | null;
  /** Demo stand-in for IP geolocation on localhost (?demoGeo=<zip> or a demo identity): a 5-digit ZIP. */
  demoGeo?: string;
};
type LocalSource = 'question' | 'chosen' | 'nearby';
type Local = {
  city: string;
  state: string;
  phone: string;
  page: string;
  booking?: string;
  source: LocalSource;
  advisories: LocalAdvisory[];
};
type Near = { loc: FoundLocation; source: LocalSource } | null;
type Action = { kind: 'call' | 'schedule' | 'link'; label: string; href: string };
type FloReply = {
  reply: string;
  cards: SearchHit[];
  actions: Action[];
  location?: FoundLocation;
  local?: Local;
  mode: 'ai' | 'search';
};

const MODEL = 'claude-opus-5-5';
const MAX_STEPS = 6;

const telHref = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, '')}`;

const EMERGENCY = /\b(emergenc\w*|flood\w*|burst\w*|frozen|freez\w*|cracked pipe|pipe (cracked|split)|sewage|sewer back\w*|overflow\w*|gas leak|no water|water everywhere|leaking through|ceiling)\b/i;
const SCHEDULE = /\b(schedul\w*|book\w*|appointment|send (a|someone)|technician|plumber (out|over)|come out)\b/i;
const LOCATE = /\b(near me|nearby|local|location|in my area|zip)\b|\b\d{5}\b/i;

function callAction(ctx: Ctx, loc?: FoundLocation | null): Action | undefined {
  const phone = loc?.phone || ctx.location?.phone || ctx.phone;
  return phone ? { kind: 'call', label: `Call ${phone}`, href: telHref(phone) } : undefined;
}

function scheduleAction(ctx: Ctx, loc?: FoundLocation | null): Action {
  const href = loc?.booking?.href || ctx.location?.booking?.href || ctx.scheduleUrl || '/schedule-service';
  return { kind: 'schedule', label: 'Schedule online', href };
}

const compact = (a: (Action | undefined)[]) => {
  const seen = new Set<string>();
  return a.filter((x): x is Action => !!x && !seen.has(x.href) && !!seen.add(x.href));
};

/* ---------------------------------------------------------------- the visitor's location and local advisories */

async function resolveLocation(req: NextRequest, ctx: Ctx, question: string, site: string, language: string): Promise<Near> {
  const find = (q: string) => findLocation(q, site, language).catch(() => null);
  if (/\b\d{5}\b/.test(question)) {
    const loc = await find(question);
    if (loc) return { loc, source: 'question' };
  }
  if (ctx.location?.city) {
    const loc = await find(`${ctx.location.city}, ${ctx.location.state || ''}`);
    if (loc) return { loc, source: 'chosen' };
  }
  if (ctx.demoGeo && /^\d{5}$/.test(ctx.demoGeo)) {
    const loc = await find(ctx.demoGeo);
    if (loc) return { loc, source: 'nearby' };
  }
  // Vercel sets these on deployed sites (absent on localhost).
  const zip = req.headers.get('x-vercel-ip-postal-code') || '';
  const city = decodeURIComponent(req.headers.get('x-vercel-ip-city') || '');
  const region = req.headers.get('x-vercel-ip-country-region') || '';
  const loc = (/^\d{5}$/.test(zip) ? await find(zip) : null) ?? (city ? await find(`${city}, ${region}`) : null);
  return loc ? { loc, source: 'nearby' } : null;
}

async function localFor(near: NonNullable<Near>, question: string, site: string, language: string): Promise<Local> {
  const { loc, source } = near;
  return {
    city: loc.city,
    state: loc.state,
    phone: loc.phone,
    page: loc.page,
    booking: loc.booking?.href,
    source,
    advisories: await advisoriesFor(loc.city, loc.state, question, site, language),
  };
}

/** Best matches across topics: the best hit of each topic first, so a two-part problem shows both parts. */
function diverseHits(entries: IndexEntry[], q: string, limit: number): SearchHit[] {
  const hits = searchIndex(entries, q, 10);
  const seen = new Set<string>();
  const first = hits.filter((h) => !seen.has(h.topic || h.url) && !!seen.add(h.topic || h.url));
  return [...first, ...hits.filter((h) => !first.includes(h))].slice(0, limit);
}

/* ---------------------------------------------------------------- no credential: site search assistant */

async function searchReply(question: string, site: string, language: string, ctx: Ctx, near: Near): Promise<FloReply> {
  const q = question.trim();
  const base = { cards: [] as SearchHit[], mode: 'search' as const };

  if (EMERGENCY.test(q)) {
    const entries = await siteIndex(site, language).catch(() => []);
    const loc = near?.loc;
    return {
      ...base,
      reply: `That sounds urgent. Shut off the water at the main valve if you can, keep away from wet electrical outlets, and call us now: ${
        loc ? `Roto-Rooter ${loc.city} plumbers are` : 'Roto-Rooter plumbers are'
      } on call 24/7, 365 days a year.`,
      cards: diverseHits(entries, q, 3),
      actions: compact([scheduleAction(ctx, loc), callAction(ctx, loc)]),
      location: loc,
      local: near ? await localFor(near, q, site, language) : undefined,
    };
  }

  const zipOrCity = q.match(/\b\d{5}\b/) || /\b(in|near|around)\s+(?!me\b|my\b)[a-z]/i.test(q);
  if (LOCATE.test(q) || zipOrCity) {
    const loc = zipOrCity ? await findLocation(q, site, language).catch(() => null) : null;
    if (loc) {
      return {
        ...base,
        reply: `Good news: Roto-Rooter ${loc.city}, ${loc.state} serves that area. You can call the local team or book a visit online.`,
        location: loc,
        actions: compact([
          callAction(ctx, loc),
          scheduleAction(ctx, loc),
          { kind: 'link', label: `Roto-Rooter ${loc.city}`, href: loc.page },
        ]),
      };
    }
    if (ctx.location?.city && !zipOrCity) {
      return {
        ...base,
        reply: `Your local Roto-Rooter is ${ctx.location.city}, ${ctx.location.state}. Want a different area? Tell me a ZIP code.`,
        actions: compact([
          callAction(ctx),
          scheduleAction(ctx),
          ctx.location.page ? { kind: 'link', label: `Roto-Rooter ${ctx.location.city}`, href: ctx.location.page } : undefined,
        ]),
      };
    }
    return {
      ...base,
      reply: zipOrCity
        ? "I couldn't match that to a Roto-Rooter location yet. Try a 5-digit ZIP code, or use the location finder."
        : 'Sure! What is your ZIP code? I will find the Roto-Rooter that serves you.',
      actions: compact([{ kind: 'link', label: 'Find a location', href: ctx.findUrl || '/locations' }, callAction(ctx)]),
    };
  }

  if (SCHEDULE.test(q)) {
    return {
      ...base,
      reply:
        'Happy to help you book a plumber. Pick a time online in a couple of minutes, or call and a dispatcher will set it up for you.',
      actions: compact([scheduleAction(ctx), callAction(ctx)]),
    };
  }

  const entries = await siteIndex(site, language);
  const hits = diverseHits(entries, q, 3);
  if (hits.length) {
    const top = hits[0];
    const local = near ? await localFor(near, q, site, language) : undefined;
    const withLocal = !!local?.advisories.length;
    return {
      ...base,
      reply: `Here's what I found${top.topic ? ` on ${top.topic.toLowerCase()}` : ''}.${
        top.snippet ? ` ${top.snippet}` : ''
      } If the fix doesn't work, a Roto-Rooter pro can take it from here.`,
      cards: hits,
      actions: compact([scheduleAction(ctx, near?.loc), withLocal ? callAction(ctx, near?.loc) : undefined]),
      location: near?.loc,
      local: withLocal ? local : undefined,
    };
  }
  return {
    ...base,
    reply:
      "I couldn't find a guide for that one. Try other words (like 'clogged toilet' or 'sump pump'), or talk to a Roto-Rooter pro.",
    actions: compact([callAction(ctx), scheduleAction(ctx), { kind: 'link', label: 'Browse all tips', href: '/blog' }]),
  };
}

/* ---------------------------------------------------------------- with a credential: Claude + site tools */

const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'search_site',
    description:
      "Search this website's Roto-Rooter content: the Tips & How-To articles (water heaters, frozen pipes, drains, toilets, showerheads, sinks, pipes, sump pumps, garbage disposals, leaks, sewer lines) and the main pages (services, locations, scheduling). Returns the best matches with title, url, topic and a snippet. Use it before giving any how-to advice.",
    input_schema: {
      type: 'object',
      properties: { query: { type: 'string', description: "The visitor's problem in a few keywords, e.g. 'kitchen sink clog'." } },
      required: ['query'],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: 'read_article',
    description:
      'Read the full text of one article found by search_site, to answer from it. Pass the url exactly as search_site returned it.',
    input_schema: {
      type: 'object',
      properties: { url: { type: 'string', description: 'The article url from search_site, e.g. /blog/how-to-snake-a-drain.' } },
      required: ['url'],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: 'find_location',
    description:
      'Find the Roto-Rooter location that serves a ZIP code, city or state. Returns the local phone number, location page and booking link, or found: false.',
    input_schema: {
      type: 'object',
      properties: { query: { type: 'string', description: "A 5-digit ZIP code, or 'City, State'." } },
      required: ['query'],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: 'schedule_service',
    description:
      "Get the online booking link and phone number for a service visit, for the visitor's local Roto-Rooter when one is known. FLO cannot book by itself: give the visitor this link or number. The site shows them as buttons under your answer.",
    input_schema: {
      type: 'object',
      properties: {
        service: { type: 'string', description: "What the visit is for, e.g. 'drain cleaning' or 'water heater repair'." },
        zip: { type: 'string', description: "The visitor's ZIP code, when they gave one; otherwise an empty string." },
      },
      required: ['service', 'zip'],
      additionalProperties: false,
    },
    strict: true,
  },
];

const SYSTEM = `You are FLO, the friendly plumbing assistant on the Roto-Rooter website. You help homeowners find the right fix in Roto-Rooter's own guides, find their local Roto-Rooter, and get a plumber scheduled.

How to answer:
- Keep it short: two to four plain sentences, or a short numbered list of steps when the visitor asks how to do something. No markdown headings, bold or links; the site shows the pages and buttons you found under your answer.
- Use search_site before giving how-to advice, and read_article when you need the steps. Base advice on those guides only. If no guide fits, say so and offer a pro.
- When the problem has more than one part (for example a frozen pipe and a water heater with no hot water), call search_site once for each part, so the visitor gets a guide for each.
- When the visitor's local Roto-Rooter is given below, don't ask for a ZIP code: name the local team once, and if a local advisory is listed, work its point into one short sentence. The site shows the advisory and the local buttons under your answer.
- Safety first: flooding, sewage backup, a burst pipe, water near electrics or a gas smell means telling the visitor to shut off the water (or leave, for gas) and call right away.
- To find a location, use find_location with a ZIP code or city. If the visitor wants a plumber nearby and you don't know where they are, ask for their ZIP code.
- To book, use schedule_service and tell the visitor to use the Schedule online button or call. You cannot book, confirm times or quote prices yourself; never make up prices, arrival times or availability.
- Stay on plumbing, drains, water cleanup and Roto-Rooter services. Politely decline anything else.`;

async function claudeReply(turns: Turn[], site: string, language: string, ctx: Ctx, near: Near): Promise<FloReply> {
  const client = new Anthropic();
  const entries = await siteIndex(site, language).catch(() => []);
  const searches: SearchHit[][] = [];
  const actions: (Action | undefined)[] = [];
  let location: FoundLocation | undefined = near?.loc;
  const question = turns[turns.length - 1]?.text || '';
  const firstLocal = near ? await localFor(near, question, site, language) : undefined;

  const how = { question: 'from the ZIP code in their message', chosen: 'chosen on the site', nearby: 'near the visitor' };
  const known = firstLocal
    ? [
        `The visitor's local Roto-Rooter is ${firstLocal.city}, ${firstLocal.state} (${how[firstLocal.source]}), phone ${firstLocal.phone}.`,
        ...firstLocal.advisories.map((a) => `Local advisory from Roto-Rooter ${firstLocal.city}: ${a.headline}. ${a.message}`),
      ].join('\n')
    : "The visitor's location is not known yet.";
  /** One card per search first (a two-part problem shows both parts), then the rest; at most 4. */
  const pickCards = () => {
    const out = new Map<string, SearchHit>();
    searches.forEach((s) => s[0] && out.set(s[0].url, s[0]));
    searches.flat().forEach((h) => out.size < 4 && out.set(h.url, h));
    return [...out.values()].slice(0, 4);
  };
  const finish = async (reply: string): Promise<FloReply> => {
    const local =
      location && location.city !== firstLocal?.city
        ? await localFor({ loc: location, source: 'question' }, question, site, language)
        : firstLocal;
    return {
      reply,
      cards: pickCards(),
      actions: compact([scheduleAction(ctx, location), callAction(ctx, location), ...actions]),
      location,
      local,
      mode: 'ai',
    };
  };
  const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((t) => ({ role: t.role, content: t.text }));

  async function run(name: string, input: Record<string, string>): Promise<string> {
    if (name === 'search_site') {
      const hits = searchIndex(entries, input.query || '', 4);
      searches.push(hits.slice(0, 3));
      return JSON.stringify(hits.length ? hits : { results: [], note: 'No matching page on this site.' });
    }
    if (name === 'read_article') {
      return entryText(entries, input.url || '') ?? JSON.stringify({ error: 'No article at that url.' });
    }
    if (name === 'find_location') {
      const loc = await findLocation(input.query || '', site, language).catch(() => null);
      if (!loc) return JSON.stringify({ found: false });
      location = loc;
      actions.push(callAction(ctx, loc), { kind: 'link', label: `Roto-Rooter ${loc.city}`, href: loc.page });
      return JSON.stringify({ found: true, city: loc.city, state: loc.state, phone: loc.phone, page: loc.page, booking: loc.booking?.href });
    }
    if (name === 'schedule_service') {
      const loc = input.zip ? (await findLocation(input.zip, site, language).catch(() => null)) ?? location : location;
      if (loc) location = loc;
      const sched = scheduleAction(ctx, loc);
      const call = callAction(ctx, loc);
      actions.unshift(sched, call);
      return JSON.stringify({ bookingLink: sched.href, phone: call?.label.replace(/^Call /, '') ?? null, location: loc ? `${loc.city}, ${loc.state}` : null });
    }
    return JSON.stringify({ error: `Unknown tool ${name}` });
  }

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
        { type: 'text', text: known },
      ],
      tools: TOOLS,
      messages,
    });

    if (response.stop_reason === 'refusal') {
      return {
        reply: "I can't help with that one, but a Roto-Rooter pro can. Call us any time.",
        cards: [],
        actions: compact([callAction(ctx)]),
        mode: 'ai',
      };
    }

    const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === 'tool_use');
    if (response.stop_reason !== 'tool_use' || !toolUses.length) {
      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
        .trim();
      return finish(text || "Sorry, I didn't catch that. Could you tell me a bit more?");
    }

    messages.push({ role: 'assistant', content: response.content });
    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const t of toolUses) {
      try {
        results.push({ type: 'tool_result', tool_use_id: t.id, content: await run(t.name, (t.input ?? {}) as Record<string, string>) });
      } catch (e) {
        results.push({ type: 'tool_result', tool_use_id: t.id, content: (e as Error).message, is_error: true });
      }
    }
    messages.push({ role: 'user', content: results });
  }
  return finish('Let me hand you to a pro for this one: call us or book online.');
}

/* ---------------------------------------------------------------- handler */

const hasCredential = () =>
  !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.FLO_USE_ANTHROPIC_PROFILE === 'true');

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: { messages?: Turn[]; site?: string; locale?: string; context?: Ctx };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 });
  }
  const turns = (body.messages ?? [])
    .filter((t) => (t.role === 'user' || t.role === 'assistant') && typeof t.text === 'string' && t.text.trim())
    .slice(-12)
    .map((t) => ({ role: t.role, text: t.text.slice(0, 2000) }));
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const last = turns[turns.length - 1];
  if (!last || last.role !== 'user') return NextResponse.json({ error: 'a user message is required' }, { status: 400 });
  const site = body.site || scConfig.defaultSite || '';
  const language = body.locale || scConfig.defaultLanguage || 'en';
  const ctx = body.context ?? {};

  try {
    const near = await resolveLocation(req, ctx, last.text, site, language);
    if (hasCredential()) {
      try {
        return NextResponse.json(await claudeReply(turns, site, language, ctx, near), { headers: { 'Cache-Control': 'no-store' } });
      } catch (e) {
        if (e instanceof Anthropic.AuthenticationError) console.error('[api/flo] Anthropic credential rejected');
        else if (e instanceof Anthropic.RateLimitError) console.error('[api/flo] rate limited');
        else if (e instanceof Anthropic.APIError) console.error(`[api/flo] API error ${e.status}: ${e.message}`);
        else throw e;
        // fall through to the search assistant
      }
    }
    return NextResponse.json(await searchReply(last.text, site, language, ctx, near), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[api/flo]', (e as Error).message);
    return NextResponse.json({ error: 'FLO is unavailable' }, { status: 502 });
  }
}
