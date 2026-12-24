'use client';

import { useEffect, useMemo, useState } from 'react';
import { Icon } from './Icons';
import { sameId } from '@/lib/config';
import { FIELDS, SECTIONS, specFor } from '@/lib/fieldSpec';
import { hasId, idsOf, type LocationSummary, type OptionItem, type SitePage, type TemplateSection } from '@/lib/locations';

type Props = {
  locations: LocationSummary[];
  selectedId?: string;
  dirtyId?: string;
  branchTypes: OptionItem[];
  offers: OptionItem[];
  sections: TemplateSection[];
  pages: SitePage[];
  catalogue: Record<string, { title: string; text: string }>;
  onSelect: (id: string) => void;
};

/** A location with everything the filters need worked out once. */
type Row = LocationSummary & {
  code: string; // company | franchise | ''
  countryKey: string;
  countryLabel: string;
  regionKey: string;
  regionLabel: string;
  pct: number;
  missing: string[];
  updatedAt: number;
  haystack: string;
};

type Opt = { id: string; label: string; parent?: string; test: (r: Row) => boolean };
/** any: a location matches when it has ONE of the ticked values; all: when it has EVERY ticked value (services, programs). */
type Group = { id: string; title: string; mode: 'any' | 'all'; options: Opt[]; hint?: string };
type Sort = 'region' | 'city' | 'complete' | 'updated';

const STORE = 'lm.list-filters';
const COUNTRY_NAMES: Record<string, string> = { us: 'United States', usa: 'United States', ca: 'Canada' };
const parentPath = (p: string) => p.slice(0, p.lastIndexOf('/'));
const lastSeg = (p: string) => p.slice(p.lastIndexOf('/') + 1);
const isOn = (v?: string) => v === '1' || v?.toLowerCase() === 'true';
/** "20261223T101500Z" -> epoch ms (0 when empty). */
const sitecoreDate = (s: string) => {
  const m = s.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : 0;
};
const ago = (t: number) => {
  if (!t) return '';
  const d = Math.floor((Date.now() - t) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString();
};

function loadSaved(): { q: string; sel: Record<string, string[]>; sort: Sort } {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) || '');
    return { q: s.q || '', sel: s.sel || {}, sort: s.sort || 'region' };
  } catch {
    return { q: '', sel: {}, sort: 'region' };
  }
}

export function LocationList({ locations, selectedId, dirtyId, branchTypes, offers, sections, pages, catalogue, onSelect }: Props) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<Sort>('region');
  const [panel, setPanel] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Keep the filters while the admin moves between locations or reloads the app (this browser tab only).
  useEffect(() => {
    const s = loadSaved();
    setQ(s.q);
    setSel(s.sel);
    setSort(s.sort);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ q, sel, sort }));
    } catch {
      /* storage blocked in the iframe: filters just reset on reload */
    }
  }, [q, sel, sort]);

  // ---- rows ------------------------------------------------------------------------------------------------
  const labelOf = useMemo(() => new Map(pages.map((p) => [p.path, p.label])), [pages]);
  const importantFields = useMemo(() => sections.flatMap((s) => s.fields).filter((f) => FIELDS[f.name]?.important), [sections]);

  const rows: Row[] = useMemo(
    () =>
      locations.map((l) => {
        const regionKey = parentPath(l.path);
        const countryKey = parentPath(regionKey);
        const countryRaw = labelOf.get(countryKey) || lastSeg(countryKey);
        const countryLabel = countryRaw.length <= 3 ? COUNTRY_NAMES[countryRaw.toLowerCase()] || countryRaw.toUpperCase() : countryRaw;
        const missing = importantFields.filter((f) => !(l.values[f.name] ?? '').trim()).map((f) => specFor(f.name, f.title).label);
        const code = (branchTypes.find((b) => sameId(b.id, l.branchTypeId))?.fields.Code || '').toLowerCase();
        return {
          ...l,
          code,
          countryKey,
          countryLabel,
          regionKey,
          regionLabel: labelOf.get(regionKey) || lastSeg(regionKey),
          pct: importantFields.length ? Math.round(((importantFields.length - missing.length) / importantFields.length) * 100) : 100,
          missing,
          updatedAt: sitecoreDate(l.updated),
          haystack: [l.city, l.state, l.displayName, l.franchiseName, l.phone, l.name, l.values.Manager, l.values.BranchNumber, l.values.FranchiseOwner, l.values.ZipCodes, l.values.Address]
            .filter(Boolean)
            .join(' ')
            .toLowerCase(),
        };
      }),
    [locations, labelOf, importantFields, branchTypes],
  );

  // ---- facet groups (built from the data and the template, so a new region, service or offer shows up by itself) ----
  const groups: Group[] = useMemo(() => {
    const out: Group[] = [];
    const regions = new Map<string, Opt>();
    const countries = new Map<string, string>();
    for (const r of rows) {
      countries.set(r.countryKey, r.countryLabel);
      if (!regions.has(r.regionKey)) regions.set(r.regionKey, { id: r.regionKey, label: r.regionLabel, parent: r.countryKey, test: (x) => x.regionKey === r.regionKey });
    }
    out.push({
      id: 'region',
      title: 'Region',
      mode: 'any',
      options: [...regions.values()].sort((a, b) => (countries.get(a.parent!)! + a.label).localeCompare(countries.get(b.parent!)! + b.label)),
    });
    out.push({
      id: 'ownership',
      title: 'Ownership',
      mode: 'any',
      options: [
        { id: 'company', label: 'Company-owned', test: (r) => r.code === 'company' },
        { id: 'franchise', label: 'Franchise', test: (r) => r.code === 'franchise' },
      ],
    });
    out.push({
      id: 'profile',
      title: 'Profile',
      mode: 'any',
      options: [
        { id: 'incomplete', label: 'Needs attention', test: (r) => r.pct < 100 },
        { id: 'complete', label: 'Complete', test: (r) => r.pct === 100 },
      ],
    });
    // Checkbox fields, one group per template section: Services, Programs, then the rest together.
    const other: Opt[] = [];
    for (const s of sections) {
      const boxes = s.fields.filter((f) => f.type.toLowerCase() === 'checkbox');
      if (!boxes.length) continue;
      const opts = boxes.map((f) => ({ id: f.name, label: catalogue[f.name]?.title || specFor(f.name, f.title).label, test: (r: Row) => isOn(r.values[f.name]) }));
      if (s.name === 'Services' || s.name === 'Programs') out.push({ id: `cb:${s.name}`, title: SECTIONS[s.name]?.title || s.name, mode: 'all', options: opts, hint: 'offers all ticked' });
      else other.push(...opts);
    }
    if (offers.length) {
      out.push({
        id: 'offers',
        title: 'Special offers',
        mode: 'any',
        options: [
          ...offers.map((o) => ({ id: o.id, label: o.label, test: (r: Row) => hasId(idsOf(r.values.SpecialOffers || ''), o.id) })),
          { id: 'none', label: 'No offers', test: (r: Row) => !idsOf(r.values.SpecialOffers || '').length },
        ],
      });
    }
    if (other.length) out.push({ id: 'cb:other', title: 'Other', mode: 'all', options: other, hint: 'has all ticked' });
    return out;
  }, [rows, sections, catalogue, offers]);

  // ---- matching and counts --------------------------------------------------------------------------------------
  const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (r: Row, skip?: string) => {
    if (terms.length && !terms.every((t) => r.haystack.includes(t))) return false;
    return groups.every((g) => {
      const ids = sel[g.id] ?? [];
      if (g.id === skip || !ids.length) return true;
      const opts = g.options.filter((o) => ids.includes(o.id));
      if (!opts.length) return true; // a saved value that no longer exists
      return g.mode === 'any' ? opts.some((o) => o.test(r)) : opts.every((o) => o.test(r));
    });
  };
  /** How many locations a value would show: an "any" group ignores its own ticks, an "all" group narrows from the current result. */
  const countFor = (g: Group, o: Opt) => rows.filter((r) => matches(r, g.mode === 'any' ? g.id : undefined) && o.test(r)).length;

  const shown = rows.filter((r) => matches(r));
  shown.sort((a, b) => {
    if (sort === 'complete') return a.pct - b.pct || a.city.localeCompare(b.city);
    if (sort === 'updated') return b.updatedAt - a.updatedAt;
    if (sort === 'region') return (a.countryLabel + a.regionLabel + a.city).localeCompare(b.countryLabel + b.regionLabel + b.city);
    return (a.city || a.displayName).localeCompare(b.city || b.displayName);
  });

  const toggle = (gid: string, ids: string[], on: boolean) =>
    setSel((s) => {
      const cur = new Set(s[gid] ?? []);
      ids.forEach((id) => (on ? cur.add(id) : cur.delete(id)));
      return { ...s, [gid]: [...cur] };
    });
  const only = (gid: string, id: string | null) => setSel((s) => ({ ...s, [gid]: id ? [id] : [] }));

  const chips = groups.flatMap((g) => (sel[g.id] ?? []).map((id) => ({ g, o: g.options.find((o) => o.id === id) })).filter((c): c is { g: Group; o: Opt } => !!c.o));
  const panelCount = chips.filter((c) => c.g.id !== 'ownership' && !(c.g.id === 'profile' && c.o.id === 'incomplete')).length;
  const clearAll = () => {
    setSel({});
    setQ('');
  };

  const ownership = groups.find((g) => g.id === 'ownership')!;
  const profile = groups.find((g) => g.id === 'profile')!;
  const ownSel = sel.ownership ?? [];
  const attention = (sel.profile ?? []).includes('incomplete');

  // ---- render ----------------------------------------------------------------------------------------------
  const renderGroup = (g: Group) => {
    if (g.id === 'region') {
      const byCountry = new Map<string, Opt[]>();
      g.options.forEach((o) => byCountry.set(o.parent!, [...(byCountry.get(o.parent!) ?? []), o]));
      return [...byCountry].map(([ck, opts]) => {
        const ids = opts.map((o) => o.id);
        const picked = ids.filter((id) => (sel.region ?? []).includes(id)).length;
        const cCount = rows.filter((r) => matches(r, 'region') && r.countryKey === ck).length;
        return (
          <div key={ck} className="facet__tree">
            <label className="facet__opt facet__opt--parent">
              <input
                type="checkbox"
                checked={picked === ids.length}
                ref={(el) => {
                  if (el) el.indeterminate = picked > 0 && picked < ids.length;
                }}
                onChange={(e) => toggle('region', ids, e.target.checked)}
              />
              <span>{rows.find((r) => r.countryKey === ck)?.countryLabel}</span>
              <em>{cCount}</em>
            </label>
            {opts.map((o) => renderOpt(g, o, true))}
          </div>
        );
      });
    }
    return g.options.map((o) => renderOpt(g, o));
  };
  const renderOpt = (g: Group, o: Opt, nested = false) => {
    const on = (sel[g.id] ?? []).includes(o.id);
    const n = countFor(g, o);
    return (
      <label key={o.id} className={`facet__opt${nested ? ' facet__opt--child' : ''}${!n && !on ? ' is-empty' : ''}`}>
        <input type="checkbox" checked={on} disabled={!n && !on} onChange={(e) => toggle(g.id, [o.id], e.target.checked)} />
        <span>{o.label}</span>
        <em>{n}</em>
      </label>
    );
  };

  let lastRegion = '';
  return (
    <aside className="list">
      <div className="list__search">
        <Icon name="search" size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="City, ZIP, phone, manager, branch #" aria-label="Search locations" />
        {q && (
          <button type="button" className="list__clear" onClick={() => setQ('')} aria-label="Clear search">
            <Icon name="x" size={14} />
          </button>
        )}
      </div>

      <div className="list__filters" role="group" aria-label="Quick filters">
        <button type="button" className={`pill${!ownSel.length ? ' is-on' : ''}`} onClick={() => only('ownership', null)}>
          All
        </button>
        {ownership.options.map((o) => (
          <button key={o.id} type="button" className={`pill${ownSel.length === 1 && ownSel[0] === o.id ? ' is-on' : ''}`} onClick={() => only('ownership', o.id)}>
            {o.label} <span className="pill__n">{countFor(ownership, o)}</span>
          </button>
        ))}
        <button
          type="button"
          className={`pill pill--warn${attention ? ' is-on' : ''}`}
          onClick={() => toggle('profile', ['incomplete'], !attention)}
          title="Locations where an important field is still empty"
        >
          <Icon name="alert" size={13} /> Needs attention <span className="pill__n">{countFor(profile, profile.options[0])}</span>
        </button>
      </div>

      <div className="list__toolbar">
        <button type="button" className={`list__more${panel ? ' is-open' : ''}`} onClick={() => setPanel((p) => !p)} aria-expanded={panel}>
          <Icon name="filter" size={15} /> Filters{panelCount ? <span className="list__badge">{panelCount}</span> : null}
          <Icon name="chevron" size={14} className="list__more-chev" />
        </button>
        <label className="list__sort">
          <span className="sr-only">Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="region">By region</option>
            <option value="city">City A–Z</option>
            <option value="complete">Least complete first</option>
            <option value="updated">Recently updated</option>
          </select>
        </label>
      </div>

      {panel && (
        <div className="facets">
          {groups
            .filter((g) => g.id !== 'ownership')
            .map((g) => (
              <section key={g.id} className="facet">
                <button type="button" className="facet__head" onClick={() => setCollapsed((c) => ({ ...c, [g.id]: !c[g.id] }))} aria-expanded={!collapsed[g.id]}>
                  <span>{g.title}</span>
                  {g.hint && <small>{g.hint}</small>}
                  <Icon name="chevron" size={14} className={`facet__chev${collapsed[g.id] ? '' : ' is-open'}`} />
                </button>
                {!collapsed[g.id] && <div className="facet__body">{renderGroup(g)}</div>}
              </section>
            ))}
        </div>
      )}

      {(chips.length > 0 || q) && (
        <div className="chips">
          {chips.map(({ g, o }) => (
            <button key={`${g.id}:${o.id}`} type="button" className="chip" onClick={() => toggle(g.id, [o.id], false)} title={`Remove ${g.title}: ${o.label}`}>
              {o.label}
              <Icon name="x" size={12} />
            </button>
          ))}
          <button type="button" className="chips__clear" onClick={clearAll}>
            Clear all
          </button>
        </div>
      )}

      <p className="list__count">
        {shown.length} of {locations.length} locations
      </p>
      <ul className="list__items">
        {shown.map((l) => {
          const on = sameId(l.id, selectedId);
          const heading = sort === 'region' && l.regionKey !== lastRegion;
          lastRegion = l.regionKey;
          const groupKey = `${l.countryLabel} › ${l.regionLabel}`;
          return (
            <li key={l.id}>
              {heading && (
                <div className="list__group">
                  <span>{groupKey}</span>
                  <em>{shown.filter((x) => x.regionKey === l.regionKey).length}</em>
                </div>
              )}
              <button type="button" className={`loc${on ? ' is-on' : ''}`} onClick={() => onSelect(l.id)} aria-current={on ? 'true' : undefined}>
                <span className={`loc__avatar${l.code === 'franchise' ? ' is-franchise' : ''}`}>{(l.city || l.displayName).slice(0, 2).toUpperCase()}</span>
                <span className="loc__text">
                  <span className="loc__name">
                    {l.city || l.displayName}
                    {l.state && <span className="loc__state">, {l.state}</span>}
                  </span>
                  <span className="loc__meta">
                    {l.code === 'franchise' ? 'Franchise' : l.code === 'company' ? 'Company-owned' : l.franchiseName || l.name}
                    {sort === 'updated' && l.updatedAt ? ` · ${ago(l.updatedAt)}` : sort !== 'region' ? ` · ${l.regionLabel}` : ''}
                  </span>
                </span>
                <span
                  className={`loc__pct${l.pct === 100 ? ' is-full' : l.pct < 80 ? ' is-low' : ''}`}
                  title={l.missing.length ? `Still to fill in: ${l.missing.join(', ')}` : 'Everything important is filled in'}
                >
                  {l.pct === 100 ? <Icon name="check" size={12} /> : `${l.pct}%`}
                </span>
                {sameId(l.id, dirtyId) && <span className="dot" title="Unsaved changes" />}
              </button>
            </li>
          );
        })}
        {!shown.length && (
          <li className="list__empty">
            No locations match these filters.{' '}
            <button type="button" className="linkbtn" onClick={clearAll}>
              Clear all
            </button>
          </li>
        )}
      </ul>
    </aside>
  );
}
