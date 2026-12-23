'use client';

import { useMemo } from 'react';
import { Icon } from '../Icons';
import { buildLink, parseLink, type LinkType, type LinkValue } from '@/lib/link';
import type { SitePage } from '@/lib/locations';
import { guid, sameId } from '@/lib/config';

type Props = { value: string; onChange: (v: string) => void; pages: SitePage[]; invalid?: boolean; linkDefault?: 'internal' | 'external' };

const KINDS: { type: LinkType; label: string; icon: string }[] = [
  { type: 'internal', label: 'A page on our site', icon: 'page' },
  { type: 'external', label: 'Web address', icon: 'globe' },
  { type: 'mailto', label: 'Email', icon: 'mail' },
  { type: 'tel', label: 'Phone', icon: 'phone' },
];

/** A General Link as "button text + where it goes", never raw XML. */
export function LinkEditor({ value, onChange, pages, invalid, linkDefault = 'external' }: Props) {
  const link = useMemo(() => parseLink(value), [value]);
  const type: LinkType = link.type === 'none' ? linkDefault : link.type;
  const set = (patch: Partial<LinkValue>) => onChange(buildLink({ ...link, type, ...patch }));
  const target = pages.find((p) => sameId(p.id, link.id));

  return (
    <div className={`linked${invalid ? ' is-invalid' : ''}`}>
      <div className="linked__kinds" role="tablist" aria-label="Link goes to">
        {KINDS.map((k) => (
          <button
            key={k.type}
            type="button"
            role="tab"
            aria-selected={type === k.type}
            className={`linked__kind${type === k.type ? ' is-on' : ''}`}
            onClick={() => onChange(buildLink({ ...link, type: k.type, url: k.type === type ? link.url : '', id: k.type === 'internal' ? link.id : '' }))}
          >
            <Icon name={k.icon} size={15} />
            {k.label}
          </button>
        ))}
      </div>
      <div className="linked__row">
        <label className="linked__field">
          <span className="linked__cap">Button text</span>
          <input className="input" value={link.text} placeholder="e.g. Schedule online" onChange={(e) => set({ text: e.target.value })} />
        </label>
        <label className="linked__field">
          <span className="linked__cap">
            {type === 'internal' ? 'Page' : type === 'mailto' ? 'Email address' : type === 'tel' ? 'Phone number' : 'Web address'}
          </span>
          {type === 'internal' ? (
            <div className="select-wrap">
              <select className="input select" value={target?.id || ''} onChange={(e) => set({ id: e.target.value ? guid(e.target.value) : '' })}>
                <option value="">{link.id && !target ? 'A page outside this list' : 'Choose a page…'}</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {'\u00a0\u00a0'.repeat(p.depth)}
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input
              className="input"
              value={link.url}
              inputMode={type === 'tel' ? 'tel' : type === 'mailto' ? 'email' : 'url'}
              placeholder={type === 'mailto' ? 'name@example.com' : type === 'tel' ? '555-555-0100' : 'https://'}
              onChange={(e) => set({ url: e.target.value })}
            />
          )}
        </label>
      </div>
      {(type === 'internal' || type === 'external') && (
        <label className="linked__tab">
          <input type="checkbox" checked={link.newTab} onChange={(e) => set({ newTab: e.target.checked })} />
          Open in a new tab
        </label>
      )}
      {value && (
        <button type="button" className="linked__clear" onClick={() => onChange('')}>
          Remove link
        </button>
      )}
    </div>
  );
}

/** FranchiseEmail: just an address (stored as a mailto link whose text is the address). */
export function EmailLink({ value, onChange, invalid, placeholder }: Props & { placeholder?: string }) {
  const link = useMemo(() => parseLink(value), [value]);
  return (
    <div className="input-icon">
      <Icon name="mail" size={16} />
      <input
        className={`input${invalid ? ' is-invalid' : ''}`}
        type="email"
        inputMode="email"
        value={link.url}
        placeholder={placeholder}
        onChange={(e) => {
          const url = e.target.value.trim();
          const keepText = link.text && link.text !== link.url;
          onChange(url ? buildLink({ ...link, type: 'mailto', url, text: keepText ? link.text : url }) : '');
        }}
      />
    </div>
  );
}

/** FranchiseWebsite: just a web address (an external link opening in a new tab; its text is the address without https://). */
export function WebsiteLink({ value, onChange, invalid, placeholder }: Props & { placeholder?: string }) {
  const link = useMemo(() => parseLink(value), [value]);
  const bare = (u: string) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  return (
    <div className="input-icon">
      <Icon name="globe" size={16} />
      <input
        className={`input${invalid ? ' is-invalid' : ''}`}
        inputMode="url"
        value={link.url}
        placeholder={placeholder}
        onChange={(e) => {
          const url = e.target.value.trim();
          const autoText = !link.text || link.text === bare(link.url);
          onChange(url ? buildLink({ ...link, type: 'external', url, newTab: true, text: autoText ? bare(url) : link.text }) : '');
        }}
      />
    </div>
  );
}
