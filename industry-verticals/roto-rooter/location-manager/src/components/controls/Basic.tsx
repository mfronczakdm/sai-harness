'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { Icon } from '../Icons';
import type { OptionItem } from '@/lib/locations';
import { sameId, guid } from '@/lib/config';
import { parseImage } from '@/lib/link';

type Base = { value: string; onChange: (v: string) => void; placeholder?: string; invalid?: boolean; id?: string };

export function TextInput({ value, onChange, placeholder, invalid, id, type = 'text', inputMode }: Base & { type?: string; inputMode?: 'numeric' | 'decimal' | 'tel' | 'email' | 'url' | 'text' }) {
  return (
    <input
      id={id}
      className={`input${invalid ? ' is-invalid' : ''}`}
      type={type}
      inputMode={inputMode}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({ value, onChange, placeholder, invalid, id, rows = 3 }: Base & { rows?: number }) {
  return (
    <textarea
      id={id}
      className={`input textarea${invalid ? ' is-invalid' : ''}`}
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** A Checkbox field ("1" / ""), shown as a switch. */
export function Toggle({ value, onChange, label, hint, id }: Base & { label: string; hint?: string }) {
  const on = value === '1';
  return (
    <label className={`toggle-row${on ? ' is-on' : ''}`} htmlFor={id}>
      <span className="toggle-row__text">
        <span className="toggle-row__label">{label}</span>
        {hint && <span className="toggle-row__hint">{hint}</span>}
      </span>
      <span className="switch">
        <input id={id} type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked ? '1' : '')} />
        <span className="switch__track" aria-hidden="true">
          <span className="switch__thumb" />
        </span>
      </span>
    </label>
  );
}

/** A service or program checkbox, as a large tile you tap. */
export function Tile({ value, onChange, label, hint, icon }: Base & { label: string; hint?: string; icon: string }) {
  const on = value === '1';
  return (
    <button type="button" className={`tile${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => onChange(on ? '' : '1')}>
      <span className="tile__icon">
        <Icon name={icon} size={22} />
      </span>
      <span className="tile__text">
        <span className="tile__label">{label}</span>
        {hint && <span className="tile__hint">{hint}</span>}
      </span>
      <span className="tile__check" aria-hidden="true">
        <Icon name="check" size={14} />
      </span>
    </button>
  );
}

/** A Droplink: a segmented control for 2–3 choices, a dropdown for more. Stores the chosen item's {GUID}. */
export function Choice({ value, onChange, options, id }: Base & { options: OptionItem[] }) {
  const current = options.find((o) => sameId(o.id, value));
  if (options.length > 0 && options.length <= 3) {
    return (
      <div className="segmented" role="radiogroup">
        {options.map((o) => {
          const on = current?.id === o.id;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} className={`segmented__opt${on ? ' is-on' : ''}`} onClick={() => onChange(guid(o.id))}>
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="select-wrap">
      <select id={id} className="input select" value={current ? current.id : ''} onChange={(e) => onChange(e.target.value ? guid(e.target.value) : '')}>
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A Multilist shown as checkable chips. Stores "{GUID}|{GUID}" in the options' order. */
export function MultiChips({ value, onChange, options }: Base & { options: OptionItem[] }) {
  const chosen = value.split('|').filter(Boolean);
  const isOn = (id: string) => chosen.some((c) => sameId(c, id));
  const toggle = (id: string) => {
    const next = options.filter((o) => (o.id === id ? !isOn(id) : isOn(o.id))).map((o) => guid(o.id));
    onChange(next.join('|'));
  };
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.id} type="button" className={`chip${isOn(o.id) ? ' is-on' : ''}`} aria-pressed={isOn(o.id)} onClick={() => toggle(o.id)}>
          {isOn(o.id) && <Icon name="check" size={14} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

const sitecoreDate = (v: string): Date | null => {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

/** The Special Offers multilist, as coupon cards. */
export function OfferCards({ value, onChange, options }: Base & { options: OptionItem[] }) {
  const chosen = value.split('|').filter(Boolean);
  const isOn = (id: string) => chosen.some((c) => sameId(c, id));
  const toggle = (id: string) => onChange(options.filter((o) => (o.id === id ? !isOn(id) : isOn(o.id))).map((o) => guid(o.id)).join('|'));
  if (!options.length) return <p className="muted">No coupons have been set up for the site yet.</p>;
  return (
    <div className="offers">
      {options.map((o) => {
        const on = isOn(o.id);
        const expires = sitecoreDate(o.fields.ExpiresOn || '');
        const expired = !!expires && expires.getTime() < Date.now();
        return (
          <button key={o.id} type="button" className={`offer${on ? ' is-on' : ''}${expired ? ' is-expired' : ''}`} aria-pressed={on} onClick={() => toggle(o.id)}>
            <span className="offer__check" aria-hidden="true">
              <Icon name="check" size={14} />
            </span>
            <span className="offer__title">{o.fields.Title || o.label}</span>
            <span className="offer__text">{o.fields.Text}</span>
            <span className="offer__meta">
              {o.fields.Code && <span className="offer__code">{o.fields.Code}</span>}
              {expires && (
                <span className={expired ? 'offer__exp is-expired' : 'offer__exp'}>
                  {expired ? 'Expired ' : 'Until '}
                  {expires.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** ZIP codes ("85034, 850, 851") as removable chips; type and press Enter or comma to add. */
export function ZipChips({ value, onChange, placeholder }: Base) {
  const [draft, setDraft] = useState('');
  const zips = value.split(/[,\n;]+/).map((z) => z.trim()).filter(Boolean);
  const write = (list: string[]) => onChange(Array.from(new Set(list)).join(', '));
  const add = () => {
    const parts = draft.split(/[\s,;]+/).map((z) => z.trim().toUpperCase()).filter((z) => /^[A-Z0-9]{3,7}$/.test(z));
    if (parts.length) write([...zips, ...parts]);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && zips.length) {
      write(zips.slice(0, -1));
    }
  };
  return (
    <div className="zipbox">
      {zips.map((z) => (
        <span key={z} className="zip">
          {z}
          <button type="button" aria-label={`Remove ${z}`} onClick={() => write(zips.filter((x) => x !== z))}>
            <Icon name="x" size={12} />
          </button>
        </span>
      ))}
      <input className="zipbox__input" value={draft} placeholder={zips.length ? 'Add another…' : placeholder || 'e.g. 45202'} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} onBlur={add} inputMode="numeric" />
    </div>
  );
}

/** A 0–5 rating with stars beside the number. */
export function Rating({ value, onChange, invalid, id }: Base) {
  const n = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="rating">
      <input id={id} className={`input rating__input${invalid ? ' is-invalid' : ''}`} inputMode="decimal" value={value} placeholder="4.8" onChange={(e) => onChange(e.target.value)} />
      <span className="rating__stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="rating__star">
            <Icon name="star" size={18} />
            <span className="rating__fill" style={{ width: `${Math.max(0, Math.min(1, n - i + 1)) * 100}%` }}>
              <Icon name="star" size={18} />
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}

/** An Image field: shows the current photo. (Photos come from the DAM; the marketing team changes them.) */
export function ImagePreview({ value }: { value: string }) {
  const { src, alt } = parseImage(value);
  return (
    <div className="image-preview">
      {src ? <img src={src} alt={alt} /> : <div className="image-preview__empty"><Icon name="page" size={28} /><span>No photo yet</span></div>}
      <p className="hint">Need a new photo? Ask your marketing contact to add it.</p>
    </div>
  );
}

export function useFieldId(name: string) {
  return `${useId()}-${name}`;
}
