'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/Icons';
import type { Choice, LocationRow } from '@/lib/data';
import type { CatalogueConfig, CatalogueItem } from '@/lib/catalogue';
import { applyFilter, isFranchise, LocationFilters, NO_FILTER, ownershipOf, type LocationFilter } from './filters';

type Shown = 'all' | 'on' | 'off';

/**
 * The mass edit for ONE item: every location with a check box. Tick locations (or "select all" after filtering), then
 * add or remove them together; the switch on a row changes one location. Nothing is written until Apply.
 */
export function LocationPicker({
  cfg,
  item,
  locations,
  branchTypes,
  has,
  saved,
  canEdit,
  lockReason,
  setOn,
  publicSiteUrl,
  siteHome,
}: {
  cfg: CatalogueConfig;
  item: CatalogueItem;
  locations: LocationRow[];
  branchTypes: Choice[];
  has: (loc: LocationRow) => boolean;
  saved: (loc: LocationRow) => boolean;
  canEdit: (loc: LocationRow) => boolean;
  lockReason: string;
  setOn: (locationIds: string[], on: boolean) => void;
  publicSiteUrl: string;
  siteHome: string;
}) {
  const [filter, setFilter] = useState<LocationFilter>(NO_FILTER);
  const [shown, setShown] = useState<Shown>('all');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  useEffect(() => setPicked(new Set()), [item.id]);

  const visible = useMemo(() => {
    const rows = applyFilter(locations, filter);
    return shown === 'all' ? rows : rows.filter((l) => has(l) === (shown === 'on'));
  }, [locations, filter, shown, has]);

  const editable = visible.filter(canEdit);
  const pickedVisible = editable.filter((l) => picked.has(l.id));
  const allPicked = editable.length > 0 && pickedVisible.length === editable.length;
  const somePicked = pickedVisible.length > 0 && !allPicked;
  const head = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (head.current) head.current.indeterminate = somePicked;
  }, [somePicked]);

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const bulk = (on: boolean) => {
    setOn(pickedVisible.map((l) => l.id), on);
    setPicked(new Set());
  };

  const count = locations.filter(has).length;
  const toAdd = pickedVisible.filter((l) => !has(l)).length;
  const toRemove = pickedVisible.filter((l) => has(l)).length;
  const title = item.values[cfg.titleField] || item.name;

  return (
    <section className="card">
      <div className="card__head">
        <div>
          <h2>Locations</h2>
          <p className="muted">
            <strong>{count}</strong> of {locations.length} locations. {cfg.words.intro}
          </p>
        </div>
      </div>

      <LocationFilters value={filter} onChange={setFilter} locations={locations} branchTypes={branchTypes}>
        <div className="filters__pills" role="group" aria-label={cfg.words.column}>
          {(['all', 'on', 'off'] as Shown[]).map((s) => (
            <button key={s} type="button" className={`pill${shown === s ? ' is-on' : ''}`} onClick={() => setShown(s)}>
              {s === 'all' ? 'Any' : s === 'on' ? cfg.words.has : cfg.words.missing}
            </button>
          ))}
        </div>
      </LocationFilters>

      <div className={`bulkbar${pickedVisible.length ? ' is-active' : ''}`}>
        <span className="bulkbar__count">{pickedVisible.length ? `${pickedVisible.length} selected` : 'Select locations to change them together'}</span>
        <span className="bulkbar__spacer" />
        {pickedVisible.length > 0 && (
          <button type="button" className="link-btn" onClick={() => setPicked(new Set())}>
            Clear
          </button>
        )}
        <button type="button" className="btn btn--secondary btn--small" disabled={!toAdd} onClick={() => bulk(true)}>
          <Icon name="plus" size={15} /> Add{toAdd ? ` to ${toAdd}` : ''}
        </button>
        <button type="button" className="btn btn--ghost btn--small" disabled={!toRemove} onClick={() => bulk(false)}>
          <Icon name="minus" size={15} /> Remove{toRemove ? ` from ${toRemove}` : ''}
        </button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th className="table__check">
                <input
                  ref={head}
                  type="checkbox"
                  aria-label="Select all shown locations"
                  checked={allPicked}
                  disabled={!editable.length}
                  onChange={() =>
                    setPicked((p) => {
                      const n = new Set(p);
                      for (const l of editable) if (allPicked) n.delete(l.id);
                      else n.add(l.id);
                      return n;
                    })
                  }
                />
              </th>
              <th>Location</th>
              <th>Ownership</th>
              <th className="table__status">{cfg.words.column}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((l) => {
              const on = has(l);
              const was = saved(l);
              const can = canEdit(l);
              const own = ownershipOf(l, branchTypes);
              const href = publicSiteUrl && l.path.toLowerCase().startsWith(siteHome.toLowerCase()) ? `${publicSiteUrl}${l.path.slice(siteHome.length)}` : '';
              return (
                <tr key={l.id} className={`${picked.has(l.id) ? 'is-picked' : ''}${on !== was ? ' is-changed' : ''}`}>
                  <td className="table__check">
                    {can ? (
                      <input type="checkbox" checked={picked.has(l.id)} onChange={() => toggle(l.id)} aria-label={`Select ${l.label}`} />
                    ) : (
                      <span className="lock" title={lockReason}>
                        <Icon name="lock" size={15} />
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="locname">
                      <span className="locname__label">{l.label}</span>
                      {href && (
                        <a className="locname__link" href={href} target="_blank" rel="noreferrer" title="View the live page">
                          <Icon name="external" size={13} />
                        </a>
                      )}
                    </div>
                    {l.franchiseName && <div className="locname__sub">{l.franchiseName}</div>}
                  </td>
                  <td>{own && <span className={`badge ${isFranchise(own) ? 'badge--franchise' : 'badge--company'}`}>{own}</span>}</td>
                  <td className="table__status">
                    <label className={`switch${!can ? ' is-disabled' : ''}`} title={on ? cfg.words.has : cfg.words.missing}>
                      <input type="checkbox" checked={on} disabled={!can} onChange={(e) => setOn([l.id], e.target.checked)} aria-label={`${title} at ${l.label}`} />
                      <span className="switch__track">
                        <span className="switch__thumb" />
                      </span>
                    </label>
                    {on !== was && (
                      <span className={`change ${on ? 'change--add' : 'change--remove'}`}>
                        {on ? 'Adding' : 'Removing'}
                        <button type="button" className="change__undo" onClick={() => setOn([l.id], was)} aria-label="Undo">
                          <Icon name="undo" size={13} />
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {!visible.length && (
              <tr>
                <td colSpan={4} className="table__empty">
                  No locations match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
