'use client';

import { useState } from 'react';
import { IconSend } from './Icons';

type Msg = { role: 'user' | 'assistant'; text: string; sources?: { title: string; kind: string }[]; mode?: string };

const SUGGEST = [
  'What do I check first on an AquaTherm GX-50?',
  'Can I offer financing? What can I say?',
  'Steps to thaw a frozen pipe',
  'Is there a deep-freeze offer right now?',
];

export default function AskFlo() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'assistant', text: "Hi Mike. Ask me about today's alerts, a procedure, an offer or what you can say to a customer." },
  ]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: 'user' as const, text }];
    setMsgs(next); setQ(''); setBusy(true);
    try {
      const r = await fetch('/api/assist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(1).map(({ role, text }) => ({ role, text })) }),
      });
      const j = await r.json();
      setMsgs((m) => [...m, { role: 'assistant', text: j.reply || j.error || 'No answer.', sources: j.sources, mode: j.mode }]);
    } catch {
      setMsgs((m) => [...m, { role: 'assistant', text: 'No connection. Try again in a moment.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="chat" style={{ paddingTop: 4 }}>
      {msgs.map((m, i) => (
        <div key={i} className={`bubble ${m.role === 'user' ? 'me' : 'flo'}`}>
          {m.text}
          {m.sources && m.sources.length > 0 && (
            <div className="row wrap" style={{ gap: 4, marginTop: 8 }}>
              {m.sources.map((s) => <span key={s.title} className="chip" title={s.kind}>SitecoreAI · {s.title}</span>)}
            </div>
          )}
          {m.mode === 'search' && <div className="tiny muted" style={{ marginTop: 6 }}>Search mode (no AI key set)</div>}
        </div>
      ))}
      {busy && <div className="bubble flo muted">FLO is checking the approved content…</div>}
      {msgs.length < 2 && (
        <div className="suggest">{SUGGEST.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>
      )}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask FLO…" aria-label="Ask FLO" />
        <button className="btn" type="submit" disabled={busy || !q.trim()} aria-label="Send"><IconSend size={18} /></button>
      </form>
    </div>
  );
}
