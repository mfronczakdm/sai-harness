'use client';

import { Icon } from '@/components/Icons';
import type { Choice, LocationRow } from '@/lib/data';

export type LocationFilter = { q: string; state: string; ownership: string };
export const NO_FILTER: LocationFilter = { q: '', state: '', ownership: '' };

export function applyFilter(locations: LocationRow[], f: LocationFilter): LocationRow[] {
  const q = f.q.trim().toLowerCase();
  return locations.filter(
    (l) =>
      (!f.state || l.state === f.state) &&
      (!f.ownership || l.branchTypeId === f.ownership) &&
      (!q || [l.label, l.city, l.state, l.franchiseName, l.name].some((s) => s.toLowerCase().includes(q))),
  );
}

export const ownershipOf = (l: LocationRow, branchTypes: Choice[]) => branchTypes.find((b) => b.id === l.branchTypeId)?.label || '';
export const isFranchise = (label: string) => /franchis/i.test(label);

/** Search, state and ownership: the same filters above the location table and the grid. */
export function LocationFilters({
  value,
  onChange,
  locations,
  branchTypes,
  children,
}: {
  value: LocationFilter;
  onChange: (f: LocationFilter) => void;
  locations: LocationRow[];
  branchTypes: Choice[];
  children?: React.ReactNode;
}) {
  const states = [...new Set(locations.map((l) => l.state).filter(Boolean))].sort();
  const used = branchTypes.filter((b) => locations.some((l) => l.branchTypeId === b.id));
  return (
    <div className="filters">
      <label className="list__search filters__search">
        <Icon name="search" size={16} />
        <input value={value.q} placeholder="Search locations" onChange={(e) => onChange({ ...value, q: e.target.value })} aria-label="Search locations" />
        {value.q && (
          <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => onChange({ ...value, q: '' })}>
            <Icon name="x" size={14} />
          </button>
        )}
      </label>
      {states.length > 1 && (
        <div className="select-wrap filters__state">
          <select className="input select" value={value.state} onChange={(e) => onChange({ ...value, state: e.target.value })} aria-label="State">
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
      {used.length > 1 && (
        <div className="filters__pills" role="group" aria-label="Ownership">
          <button type="button" className={`pill${!value.ownership ? ' is-on' : ''}`} onClick={() => onChange({ ...value, ownership: '' })}>
            All
          </button>
          {used.map((b) => (
            <button key={b.id} type="button" className={`pill${value.ownership === b.id ? ' is-on' : ''}`} onClick={() => onChange({ ...value, ownership: b.id })}>
              {b.label}
            </button>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
