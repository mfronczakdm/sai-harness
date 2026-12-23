'use client';

import { useMemo, useState } from 'react';
import { Icon } from './Icons';
import { sameId } from '@/lib/config';
import type { LocationSummary, OptionItem } from '@/lib/locations';

type Props = {
  locations: LocationSummary[];
  selectedId?: string;
  dirtyId?: string;
  branchTypes: OptionItem[];
  onSelect: (id: string) => void;
};

export function LocationList({ locations, selectedId, dirtyId, branchTypes, onSelect }: Props) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'company' | 'franchise'>('all');
  const codeOf = (l: LocationSummary) => (branchTypes.find((b) => sameId(b.id, l.branchTypeId))?.fields.Code || '').toLowerCase();

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return locations.filter((l) => {
      if (filter !== 'all' && codeOf(l) !== filter) return false;
      if (!s) return true;
      return [l.city, l.state, l.displayName, l.franchiseName, l.phone, l.name].some((x) => x.toLowerCase().includes(s));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, q, filter, branchTypes]);

  return (
    <aside className="list">
      <div className="list__search">
        <Icon name="search" size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, state or phone" aria-label="Search locations" />
      </div>
      {branchTypes.length > 0 && (
        <div className="list__filters" role="radiogroup" aria-label="Show">
          {(['all', 'company', 'franchise'] as const).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={filter === f} className={`pill${filter === f ? ' is-on' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'company' ? 'Company-owned' : 'Franchise'}
            </button>
          ))}
        </div>
      )}
      <p className="list__count">
        {shown.length} of {locations.length} locations
      </p>
      <ul className="list__items">
        {shown.map((l) => {
          const on = sameId(l.id, selectedId);
          const code = codeOf(l);
          return (
            <li key={l.id}>
              <button type="button" className={`loc${on ? ' is-on' : ''}`} onClick={() => onSelect(l.id)} aria-current={on ? 'true' : undefined}>
                <span className={`loc__avatar${code === 'franchise' ? ' is-franchise' : ''}`}>{(l.city || l.displayName).slice(0, 2).toUpperCase()}</span>
                <span className="loc__text">
                  <span className="loc__name">
                    {l.city || l.displayName}
                    {l.state && <span className="loc__state">, {l.state}</span>}
                  </span>
                  <span className="loc__meta">{code === 'franchise' ? 'Franchise' : code === 'company' ? 'Company-owned' : l.franchiseName || l.name}</span>
                </span>
                {sameId(l.id, dirtyId) && <span className="dot" title="Unsaved changes" />}
                <Icon name="chevron" size={16} className="loc__chev" />
              </button>
            </li>
          );
        })}
        {!shown.length && <li className="list__empty">No locations match “{q}”.</li>}
      </ul>
    </aside>
  );
}
