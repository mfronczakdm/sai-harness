'use client';

import { useMemo, useState } from 'react';
import { Icon } from '../Icons';
import { DAY_LABELS, displayTime, formatHours, parseHours, type Week } from '@/lib/hours';

/** The Hours field as a week grid (open/closed + from/to per day), written back as "Mon-Fri 7:00-17:00" lines. */
export function HoursEditor({ value, onChange, open247 }: { value: string; onChange: (v: string) => void; open247?: boolean }) {
  const week = useMemo(() => parseHours(value), [value]);
  const [raw, setRaw] = useState(false);

  if (!week || raw) {
    return (
      <div className="hours hours--raw">
        {!week && <p className="hint warn">These hours are written in a format the simple editor does not read. Edit them as text: one line per day, e.g. “Mon-Fri 7:00-17:00”.</p>}
        <textarea className="input textarea" rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
        {week && (
          <button type="button" className="link-btn" onClick={() => setRaw(false)}>
            Back to the simple editor
          </button>
        )}
      </div>
    );
  }

  const update = (i: number, patch: Partial<Week[number]>) => {
    const next = week.map((d, j) => (j === i ? { ...d, ...patch } : d));
    onChange(formatHours(next));
  };
  const copyToWeekdays = () => {
    const mon = week[0];
    onChange(formatHours(week.map((d, j) => (j > 0 && j < 5 ? { ...mon } : d))));
  };

  return (
    <div className={`hours${open247 ? ' is-muted' : ''}`}>
      {open247 && <p className="hint">You are open 24/7, so your page shows that instead. These are your office hours.</p>}
      <div className="hours__grid">
        {week.map((d, i) => (
          <div key={DAY_LABELS[i]} className={`hours__day${d.open ? '' : ' is-closed'}`}>
            <span className="hours__name">{DAY_LABELS[i]}</span>
            <label className="mini-switch">
              <input type="checkbox" checked={d.open} onChange={(e) => update(i, { open: e.target.checked })} />
              <span>{d.open ? 'Open' : 'Closed'}</span>
            </label>
            {d.open ? (
              <span className="hours__times">
                <input type="time" className="input input--time" value={d.from} onChange={(e) => update(i, { from: e.target.value })} aria-label={`${DAY_LABELS[i]} opens`} />
                <span className="hours__to">to</span>
                <input type="time" className="input input--time" value={d.to} onChange={(e) => update(i, { to: e.target.value })} aria-label={`${DAY_LABELS[i]} closes`} />
                <span className="hours__readable">
                  {displayTime(d.from)} – {displayTime(d.to)}
                </span>
              </span>
            ) : (
              <span className="hours__times muted">Closed all day</span>
            )}
          </div>
        ))}
      </div>
      <div className="hours__actions">
        <button type="button" className="link-btn" onClick={copyToWeekdays}>
          <Icon name="copy" size={14} /> Copy Monday to all weekdays
        </button>
        <button type="button" className="link-btn" onClick={() => setRaw(true)}>
          Edit as text
        </button>
      </div>
    </div>
  );
}
