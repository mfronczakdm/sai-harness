'use client';

/**
 * Demo-only button next to the profile button: shows the current page the way an AI agent would read it, beside the
 * page people see. Scrolling the page moves the AI view to the matching section; clicking a section scrolls the page.
 * The content comes from /api/agent-view and is an illustration built from this page, not output of a product.
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { Loader2, X } from 'lucide-react';
import { approxTokens, toMarkup, type AgentViewReply } from 'lib/rr-agent-view';

const LOGO = '/scrunch-logo.png';
const PANEL_SHARE = 0.42;
const PANEL_WIDTH = `${PANEL_SHARE * 100}vw`;
/** A section is active once its heading is above this share of the window height. */
const ACTIVE_LINE = 0.4;
const WIDE = '(min-width: 900px)';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** While open: everything but the fixed demo widgets is scaled, so people's page keeps its real desktop layout. */
const PAGE_CSS = `body { margin-right: ${PANEL_WIDTH} !important; } body > *:not(.fixed) { zoom: ${1 - PANEL_SHARE}; }`;

const noSubscribe = () => () => {};

type Anchor = readonly [id: string, sourceHeading: string];

/** The page heading of every block. A heading text can occur twice, so each block takes the first one after the last. */
const headingsOnPage = (anchors: Anchor[]): Map<string, HTMLElement> => {
  const all = Array.from(document.querySelectorAll<HTMLElement>('main h1, main h2, main h3, main h4'))
    .filter((h) => h.offsetParent !== null)
    .map((el) => ({ el, text: norm(el.textContent || '') }));
  const found = new Map<string, HTMLElement>();
  let from = 0;
  for (const [id, source] of anchors) {
    const wanted = norm(source);
    if (!wanted) continue;
    const next = all.findIndex((h, i) => i >= from && h.text === wanted);
    const index = next >= 0 ? next : all.findIndex((h) => h.text === wanted);
    if (index < 0) continue;
    found.set(id, all[index].el);
    if (next >= 0) from = next + 1;
  }
  return found;
};

export const AgentViewWidget = () => {
  const pathname = usePathname() || '/';
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(true);
  const [tab, setTab] = useState<'content' | 'markup'>('content');
  const [replies, setReplies] = useState<Record<string, AgentViewReply>>({});
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState('top');
  const bodyRef = useRef<HTMLDivElement>(null);

  const reply = replies[pathname];

  useEffect(() => {
    if (!open || reply) return;
    const ctl = new AbortController();
    fetch(`/api/agent-view?path=${encodeURIComponent(pathname)}`, { signal: ctl.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<AgentViewReply>;
      })
      .then((data) => setReplies((prev) => ({ ...prev, [pathname]: data })))
      .catch(() => {
        if (!ctl.signal.aborted) setFailed(pathname);
      });
    return () => ctl.abort();
  }, [open, pathname, reply, attempt]);

  // Beside the page, not over it (PAGE_CSS); the scroll position is kept on the same spot of the page.
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia(WIDE);
    const style = document.createElement('style');
    style.textContent = PAGE_CSS;
    const shrink = (on: boolean) => {
      if (on === style.isConnected) return;
      const share = window.scrollY / document.documentElement.scrollHeight;
      if (on) document.head.append(style);
      else style.remove();
      window.scrollTo({ top: share * document.documentElement.scrollHeight, behavior: 'instant' });
    };
    const apply = () => {
      setWide(query.matches);
      shrink(query.matches);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    apply();
    query.addEventListener('change', apply);
    window.addEventListener('keydown', onKey);
    return () => {
      query.removeEventListener('change', apply);
      window.removeEventListener('keydown', onKey);
      shrink(false);
    };
  }, [open]);

  // [block id, heading on the human page] for everything that can follow the scroll
  const anchors = useMemo<Anchor[]>(() => {
    if (!reply) return [];
    const { sections, faq, faqSourceHeading } = reply.view;
    const list = sections.map((s, i) => [`s${i}`, s.sourceHeading] as const);
    return faq.length ? [...list, ['faq', faqSourceHeading] as const] : list;
  }, [reply]);

  useEffect(() => {
    if (!open || !reply) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * ACTIVE_LINE;
      let best = 'top';
      let bestTop = -Infinity;
      for (const [id, el] of headingsOnPage(anchors)) {
        const top = el.getBoundingClientRect().top;
        if (top <= line && top > bestTop) {
          best = id;
          bestTop = top;
        }
      }
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, reply, anchors]);

  useEffect(() => {
    const box = bodyRef.current;
    if (!box || tab !== 'content') return;
    const target = box.querySelector<HTMLElement>(`[data-block="${active}"]`);
    if (target) box.scrollTo({ top: active === 'top' ? 0 : target.offsetTop - 16, behavior: 'smooth' });
  }, [active, tab, reply]);

  const markup = useMemo(() => (reply ? toMarkup(reply.view, reply.url) : ''), [reply]);

  if (!mounted) return null;

  // stops with the heading just above the line that decides which section is active
  const goTo = (id: string) => {
    const target = headingsOnPage(anchors).get(id);
    if (!target) return;
    const top = target.getBoundingClientRect().top - window.innerHeight * (ACTIVE_LINE - 0.1);
    window.scrollBy({ top, behavior: 'smooth' });
  };

  const block = (id: string) =>
    `rounded-lg border-l-4 px-4 py-3 transition-colors duration-300 ${
      active === id ? 'border-black bg-neutral-100' : 'border-transparent'
    }`;
  const label = 'mb-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase';
  const heading =
    'm-0 cursor-pointer border-0 bg-transparent p-0 text-left text-base font-bold text-black';

  const view = reply?.view;

  return createPortal(
    <>
      {open && (
        <aside
          aria-label="What AI agents read on this page"
          className="fixed inset-y-0 right-0 flex flex-col border-l border-neutral-300 bg-white font-sans text-neutral-800 shadow-2xl"
          style={{ zIndex: 2147482000, width: wide ? PANEL_WIDTH : '100%' }}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO} alt="Scrunch" className="block h-5 w-auto" />
              <div className="mt-1 text-xs text-neutral-500">What AI agents read on this page</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex rounded-full bg-neutral-100 p-1 text-xs font-semibold">
                {(['content', 'markup'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tab === t}
                    onClick={() => setTab(t)}
                    className={`cursor-pointer rounded-full! border-0 px-3 py-1 ${
                      tab === t ? 'bg-black text-white' : 'bg-transparent text-neutral-600'
                    }`}
                  >
                    {t === 'content' ? 'Content' : 'Markup'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="cursor-pointer border-0 bg-transparent p-1 text-neutral-500 hover:text-black"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {reply && (
            <div className="shrink-0 border-b border-neutral-200 bg-neutral-50 px-5 py-2 text-xs text-neutral-600">
              Page people see: ~{approxTokens(reply.humanChars).toLocaleString('en-US')} tokens of code.
              For AI agents:{' '}
              <b className="text-black">
                ~{approxTokens(markup.length).toLocaleString('en-US')} tokens
              </b>
              .
            </div>
          )}

          <div
            ref={bodyRef}
            className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 text-sm leading-relaxed"
          >
            {!view &&
              (failed === pathname ? (
                <div className="px-4 py-6">
                  <p className="m-0 mb-3">The AI view of this page could not be built.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFailed('');
                      setAttempt((n) => n + 1);
                    }}
                    className="cursor-pointer rounded-full! border-0 bg-black px-4 py-2 text-xs font-semibold text-white"
                  >
                    Try again
                  </button>
                </div>
              ) : (
                <div role="status" className="flex items-center gap-2 px-4 py-6 text-neutral-500">
                  <Loader2 size={16} className="animate-spin" /> Reading this page as an AI agent…
                </div>
              ))}

            {view && tab === 'markup' && (
              <pre className="m-0 px-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-neutral-800">
                {markup}
              </pre>
            )}

            {view && tab === 'content' && (
              <div className="space-y-2">
                <div data-block="top" className={block('top')}>
                  <div className={label}>Summary</div>
                  <div className="mb-1 text-lg font-bold text-black">{view.title}</div>
                  <p className="m-0">{view.summary}</p>
                  {view.facts.length > 0 && (
                    <dl className="m-0 mt-3 grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-t border-neutral-200 pt-3">
                      {view.facts.map((f, i) => (
                        <div key={i} className="contents">
                          <dt className="font-semibold text-black">{f.label}</dt>
                          <dd className="m-0">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                {view.sections.map((s, i) => (
                  <div key={i} data-block={`s${i}`} className={block(`s${i}`)}>
                    <button type="button" className={heading} onClick={() => goTo(`s${i}`)}>
                      {s.heading}
                    </button>
                    {s.summary && <p className="m-0 mt-1">{s.summary}</p>}
                    {s.points.length > 0 && (
                      <ul className="m-0 mt-2 list-disc! space-y-1 pl-5">
                        {s.points.map((p, j) => (
                          <li key={j} className="list-disc!">
                            {p}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}

                {view.faq.length > 0 && (
                  <div data-block="faq" className={block('faq')}>
                    <button
                      type="button"
                      className={heading}
                      onClick={() => goTo('faq')}
                    >
                      Questions and answers
                    </button>
                    {view.faq.map((f, i) => (
                      <div key={i} className="mt-3">
                        <div className="font-semibold text-black">{f.question}</div>
                        <p className="m-0">{f.answer}</p>
                      </div>
                    ))}
                  </div>
                )}

                {view.actions.length > 0 && (
                  <div className={block('actions')}>
                    <div className={label}>Next steps</div>
                    <ul className="m-0 list-none space-y-1 p-0">
                      {view.actions.map((a, i) => (
                        <li key={i} className="break-words">
                          <span className="font-semibold text-black">{a.label}</span>{' '}
                          <span className="font-mono text-xs text-neutral-500">{a.url}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* room on the right for this button and the profile button, which stay on top */}
          <div className="flex h-16 shrink-0 items-center border-t border-neutral-200 pr-48 pl-5 text-xs text-neutral-500">
            Illustrative preview, built from this page
          </div>
        </aside>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Scrunch: see what AI agents read on this page"
        title="What AI agents read on this page"
        className="fixed flex h-8 cursor-pointer items-center rounded-full border border-neutral-300 bg-white px-3 shadow-md transition-colors hover:bg-neutral-100"
        style={{ zIndex: 2147482500, right: '3.5rem', bottom: '1rem' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO} alt="" className="block h-4 w-auto" />
      </button>
    </>,
    document.body
  );
};
