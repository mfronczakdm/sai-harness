'use client';

import { JSX, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Field, Text, useSitecore } from '@sitecore-content-sdk/nextjs';
import NextLink from 'next/link';
import { ComponentProps } from 'lib/component-props';
import { useChosenLocation, useDictionary } from 'lib/rr-location';
import { getSiteThemeClass } from 'lib/site-theme';
import { demoGeo, rrTrack } from 'lib/rr-demo-activity';

/**
 * FLO: the Roto-Rooter AI assistant, placed once in the Footer partial design so it is on every page.
 * Its name, tagline, greeting, input hint, quick actions and disclaimer are datasource fields (Data/Flo Assistant).
 * Answers come from /api/flo: Claude with site tools when an Anthropic credential is configured, otherwise the site
 * search assistant. Other components open it with window.dispatchEvent(new CustomEvent('flo-open', { detail: { question } })).
 */

interface Fields {
  Name?: Field<string>;
  Tagline?: Field<string>;
  Greeting?: Field<string>;
  InputPlaceholder?: Field<string>;
  QuickAction1?: Field<string>;
  QuickAction2?: Field<string>;
  QuickAction3?: Field<string>;
  QuickAction4?: Field<string>;
  Disclaimer?: Field<string>;
}

type FloAssistantProps = ComponentProps & { fields: Fields };

type Card = { title: string; url: string; topic?: string; contentType?: string; readTime?: string };
type Action = { kind: 'call' | 'schedule' | 'link'; label: string; href: string };
type Advisory = { headline: string; message: string; link?: { href: string; text?: string } };
type Local = { city: string; state: string; phone: string; page: string; source: 'question' | 'chosen' | 'nearby'; advisories: Advisory[] };
type Msg = { role: 'user' | 'assistant'; text: string; cards?: Card[]; actions?: Action[]; local?: Local };

const STORE = 'rr_flo_chat';

const FloMark = ({ size = 40 }: { size?: number }): JSX.Element => (
  <svg className="rr-flo__mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="24" fill="#da291c" />
    <path d="M24 9c5 7 11 13 11 20a11 11 0 01-22 0c0-7 6-13 11-20z" fill="#fff" />
    <circle cx="20" cy="29" r="2.2" fill="#2a1768" />
    <circle cx="28" cy="29" r="2.2" fill="#2a1768" />
    <path d="M20 34.5q4 3 8 0" fill="none" stroke="#2a1768" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const Default = (props: FloAssistantProps): JSX.Element => {
  const f = props.fields;
  const { page } = useSitecore();
  const t = useDictionary();
  const loc = useChosenLocation();
  const isEditing = !!page?.mode?.isEditing;
  const name = f?.Name?.value || 'FLO';
  const quick = [f?.QuickAction1, f?.QuickAction2, f?.QuickAction3, f?.QuickAction4].filter(
    (q): q is Field<string> => !!q?.value
  );

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgsRef = useRef<Msg[]>([]);
  msgsRef.current = msgs;

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE);
      if (saved) setMsgs(JSON.parse(saved) as Msg[]);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-20)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy]);

  const send = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || busy) return;
      rrTrack('flo_question', { text: q }); // demo activity for the service app (no-op unless enabled)
      setOpen(true);
      setInput('');
      const history = [...msgsRef.current, { role: 'user' as const, text: q }];
      setMsgs(history);
      setBusy(true);
      try {
        const res = await fetch('/api/flo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: history.map((m) => ({ role: m.role, text: m.text })),
            site: page?.siteName,
            locale: page?.locale,
            context: {
              phone: t('LocationBarNationalPhone'),
              scheduleUrl: t('LocationBarScheduleUrl', '/schedule-service'),
              findUrl: t('LocationBarFindUrl', '/locations'),
              location: loc,
              demoGeo: demoGeo(),
            },
          }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { reply: string; cards?: Card[]; actions?: Action[]; local?: Local };
        setMsgs((m) => [
          ...m,
          { role: 'assistant', text: data.reply, cards: data.cards, actions: data.actions, local: data.local },
        ]);
      } catch {
        setMsgs((m) => [
          ...m,
          {
            role: 'assistant',
            text: t('FloError', "Sorry, I'm having trouble right now. You can always call us, 24/7."),
            actions: t('LocationBarNationalPhone')
              ? [{ kind: 'call', label: t('LocationBarNationalPhone'), href: `tel:${t('LocationBarNationalPhone').replace(/[^0-9+]/g, '')}` }]
              : [],
          },
        ]);
      } finally {
        setBusy(false);
        inputRef.current?.focus();
      }
    },
    [busy, page?.siteName, page?.locale, loc, t]
  );

  useEffect(() => {
    const onOpen = (e: Event) => {
      const question = (e as CustomEvent<{ question?: string }>).detail?.question;
      setOpen(true);
      if (question) void send(question);
      else setTimeout(() => inputRef.current?.focus(), 50);
    };
    window.addEventListener('flo-open', onOpen);
    return () => window.removeEventListener('flo-open', onOpen);
  }, [send]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  /* In Pages: show the panel inline so every text is editable. */
  if (isEditing) {
    return (
      <div className="component rr-flo rr-flo--editing">
        <div className="rr-flo__panel">
          <div className="rr-flo__head">
            <FloMark />
            <div>
              <div className="rr-flo__name">
                <Text field={f?.Name} />
              </div>
              <div className="rr-flo__tagline">
                <Text field={f?.Tagline} />
              </div>
            </div>
          </div>
          <div className="rr-flo__list">
            <div className="rr-flo__msg rr-flo__msg--bot">
              <Text field={f?.Greeting} />
            </div>
            <div className="rr-flo__quick">
              {[f?.QuickAction1, f?.QuickAction2, f?.QuickAction3, f?.QuickAction4].map((q, i) => (
                <span key={i} className="rr-chip">
                  <Text field={q} />
                </span>
              ))}
            </div>
          </div>
          <div className="rr-flo__form">
            <Text field={f?.InputPlaceholder} tag="span" />
          </div>
          <p className="rr-flo__disclaimer">
            <Text field={f?.Disclaimer} />
          </p>
        </div>
      </div>
    );
  }

  // A floating widget, rendered into <body>: not a band of the footer it is authored in.
  if (!mounted) return <></>;
  return createPortal(
    <div className={`${getSiteThemeClass(page?.siteName)} rr-flo-root`}>
    <div className={`rr-flo ${open ? 'is-open' : ''}`}>
      {open && (
        <div className="rr-flo__panel" role="dialog" aria-label={`${name} assistant`}>
          <div className="rr-flo__head">
            <FloMark />
            <div>
              <div className="rr-flo__name">
                {name} <span className="rr-flo__live" aria-hidden="true" />
              </div>
              {f?.Tagline?.value && <div className="rr-flo__tagline">{f.Tagline.value}</div>}
            </div>
            <button type="button" className="rr-flo__close" onClick={() => setOpen(false)} aria-label={t('FloClose', 'Close')}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="rr-flo__list" ref={listRef} aria-live="polite">
            {f?.Greeting?.value && <div className="rr-flo__msg rr-flo__msg--bot">{f.Greeting.value}</div>}
            {!msgs.length && quick.length > 0 && (
              <div className="rr-flo__quick">
                {quick.map((q) => (
                  <button key={q.value} type="button" className="rr-chip" onClick={() => void send(q.value || '')}>
                    {q.value}
                  </button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`rr-flo__turn rr-flo__turn--${m.role}`}>
                <div className={`rr-flo__msg rr-flo__msg--${m.role === 'user' ? 'user' : 'bot'}`}>{m.text}</div>
                {m.local && (
                  <div className="rr-flo__local">
                    <NextLink href={m.local.page || '#'} className="rr-flo__local-head">
                      <svg viewBox="0 0 16 20" aria-hidden="true">
                        <path d="M8 0a8 8 0 018 8c0 6-8 12-8 12S0 14 0 8a8 8 0 018-8z" fill="currentColor" />
                        <circle cx="8" cy="8" r="3" fill="#fff" />
                      </svg>
                      <span>
                        <strong>
                          Roto-Rooter {m.local.city}, {m.local.state}
                        </strong>
                        <em>
                          {m.local.source === 'chosen'
                            ? t('FloLocalChosen', 'Your location')
                            : m.local.source === 'question'
                              ? t('FloLocalZip', 'Serves your ZIP')
                              : t('FloLocalNear', 'Near you')}{' '}
                          · {m.local.phone}
                        </em>
                      </span>
                    </NextLink>
                    {m.local.advisories.map((a) => (
                      <div key={a.headline} className="rr-flo__advisory">
                        <span className="rr-flo__advisory-tag">{t('FloLocalAdvisory', 'Local advisory')}</span>
                        <strong>{a.headline}</strong>
                        <span>{a.message}</span>
                        {a.link?.href && (
                          <NextLink href={a.link.href} className="rr-flo__advisory-link">
                            {a.link.text || t('FloLearnMore', 'Learn more')} ›
                          </NextLink>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {!!m.cards?.length && (
                  <div className="rr-flo__cards">
                    {m.cards.map((c) => (
                      <NextLink key={c.url} href={c.url} className="rr-flo__card">
                        <span className="rr-flo__card-meta">
                          {[c.topic, c.contentType].filter(Boolean).join(' · ') || t('FloPage', 'Page')}
                        </span>
                        <span className="rr-flo__card-title">{c.title}</span>
                        {c.readTime && <span className="rr-flo__card-time">{c.readTime}</span>}
                      </NextLink>
                    ))}
                  </div>
                )}
                {!!m.actions?.length && (
                  <div className="rr-flo__actions">
                    {m.actions.map((a) => (
                      <a key={a.href} href={a.href} className={`rr-flo__action rr-flo__action--${a.kind}`}>
                        {a.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="rr-flo__msg rr-flo__msg--bot rr-flo__typing" aria-label={t('FloThinking', 'FLO is typing')}>
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form className="rr-flo__form" onSubmit={onSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={f?.InputPlaceholder?.value || ''}
              aria-label={f?.InputPlaceholder?.value || name}
              maxLength={500}
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label={t('FloSend', 'Send')}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 10l14-7-5 15-2-6z" fill="currentColor" />
              </svg>
            </button>
          </form>
          {f?.Disclaimer?.value && <p className="rr-flo__disclaimer">{f.Disclaimer.value}</p>}
          {msgs.length > 0 && (
            <button type="button" className="rr-flo__reset" onClick={() => setMsgs([])}>
              {t('FloNewChat', 'Start a new chat')}
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className="rr-flo__launcher"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? t('FloClose', 'Close') : `${t('FloAsk', 'Ask')} ${name}`}
      >
        <FloMark size={44} />
        {!open && (
          <span className="rr-flo__launcher-text">
            <strong>
              {t('FloAsk', 'Ask')} {name}
            </strong>
            <span>{t('FloLauncherHint', 'Clogs, leaks, scheduling')}</span>
          </span>
        )}
      </button>
    </div>
    </div>,
    document.body
  );
};
