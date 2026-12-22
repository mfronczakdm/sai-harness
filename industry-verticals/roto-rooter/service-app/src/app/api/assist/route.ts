import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { alertsFor, governedContent, offersInForce, type GovernedContent } from '@/lib/edge';

/**
 * POST /api/assist { messages: [{ role, text }] }: FLO for technicians. Answers ONLY from governed SitecoreAI content
 * (published field alerts, procedures, offers, talk tracks) and cites the items it used.
 * With an Anthropic credential (ANTHROPIC_API_KEY, or a profile the SDK finds), Claude answers; without one, FLO
 * returns the best-matching governed items.
 */
export const dynamic = 'force-dynamic';

type Turn = { role: 'user' | 'assistant'; text: string };
type Source = { title: string; kind: string; updated: string | null };
type Reply = { reply: string; sources: Source[]; mode: 'ai' | 'search' };

const MODEL = 'claude-opus-5-5';
const strip = (h: string) => h.replace(/<li>/g, '\n- ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim();

type Doc = { title: string; kind: string; updated: string | null; text: string };

function docs(c: GovernedContent): Doc[] {
  return [
    ...alertsFor(c.alerts).map((a) => ({ title: a.headline, kind: `Field Alert (${a.severity})`, updated: a.updated,
      text: `${a.summary}\n${strip(a.body)}\nWhat to do: ${a.action}\nRegions: ${a.regions.join(', ')}. Service types: ${a.serviceTypes.join(', ')}.${a.equipmentModels.length ? ` Equipment: ${a.equipmentModels.join(', ')}.` : ''}` })),
    ...c.procedures.map((p) => ({ title: p.headline, kind: 'Technician Procedure', updated: p.updated,
      text: `${p.summary}\nSteps:${strip(p.steps)}\nSafety: ${strip(p.safety)}\nParts: ${p.parts.map((x) => `${x.code} ${x.name}`).join('; ')}${p.minutes ? `\nAbout ${p.minutes} minutes.` : ''}` })),
    ...offersInForce(c.offers).map((o) => ({ title: `${o.headline} (${o.code})`, kind: 'Service Offer', updated: o.updated,
      text: `${o.value}. ${strip(o.description)}\nEligibility: ${o.eligibility}\nLegal: ${o.disclaimer}${o.expires ? `\nExpires ${o.expires.slice(0, 10)}.` : ''}` })),
    ...c.talkTracks.map((t) => ({ title: t.topic, kind: 'Talk Track', updated: t.updated,
      text: `Opening: ${t.opening}\nPoints:${strip(t.points)}\nNever: ${t.avoid}` })),
  ];
}

function search(q: string, all: Doc[]): Reply {
  const words = q.toLowerCase().match(/[a-z0-9-]{3,}/g) ?? [];
  const scored = all
    .map((d) => ({ d, s: words.reduce((n, w) => n + (d.title.toLowerCase().includes(w) ? 3 : 0) + (d.text.toLowerCase().includes(w) ? 1 : 0), 0) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
  if (!scored.length) return { reply: "I couldn't find approved content on that. Try the Library, or call the branch.", sources: [], mode: 'search' };
  const top = scored[0].d;
  return {
    reply: `From “${top.title}” (${top.kind}):\n\n${top.text.slice(0, 700)}`,
    sources: scored.map(({ d }) => ({ title: d.title, kind: d.kind, updated: d.updated })),
    mode: 'search',
  };
}

const SYSTEM = `You are FLO, the assistant in the Roto-Rooter technicians' field app. You answer technicians' questions on the job.
Rules:
- Answer ONLY from the governed content provided below (published from SitecoreAI). If it does not cover the question, say so and suggest calling the branch.
- Never invent prices, rates, part numbers, offer terms or safety steps. Quote offer terms and safety instructions as written.
- Be brief: a technician reads this on a phone, often with gloves on. Short sentences or a short list.
- Plain text only: no Markdown (no **, no #). Start list items with "- " or "1.".
- End with a line "Sources:" naming the item titles you used.`;

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { messages?: Turn[] };
  const turns = (body.messages ?? []).filter((t) => t && typeof t.text === 'string' && t.text.trim()).slice(-10);
  const last = turns[turns.length - 1];
  if (!last || last.role !== 'user') return NextResponse.json({ error: 'messages must end with a user turn' }, { status: 400 });

  const content = await governedContent();
  const all = docs(content);
  if (content.error) return NextResponse.json({ reply: `Governed content is unavailable right now (${content.error}).`, sources: [], mode: 'search' } satisfies Reply);

  const hasCredential = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);
  if (!hasCredential) return NextResponse.json(search(last.text, all));

  try {
    const client = new Anthropic();
    const library = all.map((d, i) => `[${i + 1}] ${d.kind}: ${d.title}\n${d.text}`).join('\n\n');
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: SYSTEM },
        { type: 'text', text: `Governed content (published):\n\n${library}`, cache_control: { type: 'ephemeral' } },
      ],
      messages: turns.map((t) => ({ role: t.role, content: t.text })),
    });
    if (response.stop_reason === 'refusal') return NextResponse.json({ reply: "I can't help with that one. Call the branch.", sources: [], mode: 'ai' } satisfies Reply);
    const text = response.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
    const used = all.filter((d) => text.includes(d.title)).map((d) => ({ title: d.title, kind: d.kind, updated: d.updated }));
    return NextResponse.json({ reply: text || 'No answer.', sources: used, mode: 'ai' } satisfies Reply);
  } catch {
    return NextResponse.json(search(last.text, all));
  }
}
