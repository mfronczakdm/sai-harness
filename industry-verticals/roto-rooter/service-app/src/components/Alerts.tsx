'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { FieldAlert } from '@/lib/edge';
import { Governed, ContentHub } from './Sources';
import { IconAlert, IconCheck } from './Icons';

// An acknowledgement is tied to the item AND its last update: when an editor changes and republishes an alert, every
// technician has to acknowledge it again.
const ackKey = (a: FieldAlert) => `rr-ack:${a.itemId}:${a.updated ?? ''}`;

function useAcks(alerts: FieldAlert[]) {
  const [acked, setAcked] = useState<Record<string, string>>({});
  // A stable dependency: callers pass a new array on every render.
  const keys = alerts.map((a) => `${a.itemId}|${a.updated ?? ''}`).join(',');
  useEffect(() => {
    const list = keys ? keys.split(',').map((k) => { const [itemId, updated] = k.split('|'); return { itemId, updated: updated || null }; }) : [];
    const read = () => {
      const m: Record<string, string> = {};
      for (const a of list) { const v = localStorage.getItem(`rr-ack:${a.itemId}:${a.updated ?? ''}`); if (v) m[a.itemId] = v; }
      setAcked(m);
    };
    read();
    window.addEventListener('rr-ack', read);
    return () => window.removeEventListener('rr-ack', read);
  }, [keys]);
  const ack = (a: FieldAlert) => {
    const at = new Date().toISOString();
    localStorage.setItem(ackKey(a), at);
    window.dispatchEvent(new Event('rr-ack'));
  };
  return { acked, ack };
}

const sevChip = (s: FieldAlert['severity']) => (s === 'Critical' ? 'red' : s === 'Warning' ? 'amber' : s === 'Advisory' ? 'blue' : '');

export function AlertCard({ alert, mode, compact = false }: { alert: FieldAlert; mode: 'live' | 'preview'; compact?: boolean }) {
  const { acked, ack } = useAcks([alert]);
  const done = acked[alert.itemId];
  const until = alert.to ? new Date(alert.to).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null;
  return (
    <article className={`alert ${alert.severity}`}>
      <div className="row between wrap">
        <span className={`chip ${sevChip(alert.severity)}`}><IconAlert size={13} /> {alert.severity}</span>
        <span className="tiny muted">{alert.regions.join(', ') || 'All regions'}{until ? ` · until ${until}` : ''}</span>
      </div>
      <h3>{alert.headline}</h3>
      <p className="small" style={{ color: 'var(--ink-2)', lineHeight: 1.45 }}>{alert.summary}</p>
      {!compact && alert.body && <div className="rich" style={{ marginTop: 8 }} dangerouslySetInnerHTML={{ __html: alert.body }} />}
      {alert.action && (
        <div className="action"><b>What to do</b>{alert.action}</div>
      )}
      {!compact && alert.image && <img src={alert.image.src} alt={alert.image.alt} loading="lazy" />}
      {alert.requiresAck && (
        <div style={{ marginTop: 12 }}>
          {done ? (
            <span className="chip green"><IconCheck size={13} /> Acknowledged {new Date(done).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
          ) : (
            <button className="btn red block" onClick={() => ack(alert)}>I've read this — acknowledge</button>
          )}
        </div>
      )}
      <div className="stamps">
        <Governed template="Field Alert" updated={alert.updated} mode={mode} />
        {!compact && alert.image && <ContentHub />}
      </div>
    </article>
  );
}

/** The red bar on Today: required alerts this technician has not acknowledged yet. */
export function AckBanner({ alerts }: { alerts: FieldAlert[] }) {
  const required = alerts.filter((a) => a.requiresAck);
  const { acked } = useAcks(required);
  const open = required.filter((a) => !acked[a.itemId]);
  if (!open.length) return null;
  return (
    <Link href="/alerts" className="ackbar">
      <IconAlert size={20} />
      <span>{open.length} alert{open.length > 1 ? 's' : ''} to acknowledge before your first job: {open[0].headline}</span>
    </Link>
  );
}
