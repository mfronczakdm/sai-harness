'use client';

import { useMemo, useState } from 'react';
import { Icon } from '@/components/Icons';
import { formatDate, type Choice, type LocationRow } from '@/lib/data';
import { statusOf, type CatalogueConfig, type CatalogueItem } from '@/lib/catalogue';
import { applyFilter, isFranchise, LocationFilters, NO_FILTER, ownershipOf, type LocationFilter } from './filters';

/**
 * Every item against every location: one check box per pair. A column's "All" / "None" applies to the locations shown
 * (filter first, e.g. Franchise + OH, then "All"). Nothing is written until Apply.
 */
export function AssignmentGrid({
  cfg,
  items,
  locations,
  branchTypes,
  has,
  saved,
  canEdit,
  setCell,
  onOpen,
}: {
  cfg: CatalogueConfig;
  items: CatalogueItem[];
  locations: LocationRow[];
  branchTypes: Choice[];
  has: (loc: LocationRow, item: CatalogueItem) => boolean;
  saved: (loc: LocationRow, item: CatalogueItem) => boolean;
  canEdit: (loc: LocationRow, item: CatalogueItem) => boolean;
  setCell: (locationIds: string[], itemId: string, on: boolean) => void;
  onOpen: (itemId: string) => void;
}) {
  const [filter, setFilter] = useState<LocationFilter>(NO_FILTER);
  const [showExpired, setShowExpired] = useState(false);
  const rows = useMemo(() => applyFilter(locations, filter), [locations, filter]);
  const expiredCount = items.filter((i) => statusOf(cfg, i.values) === 'expired').length;
  const cols = showExpired ? items : items.filter((i) => statusOf(cfg, i.values) !== 'expired' || locations.some((l) => has(l, i)));

  return (
    <section className="card card--grid">
      <div className="card__head">
        <div>
          <h2>All {cfg.label.toLowerCase()} × locations</h2>
          <p className="muted">{cfg.words.gridIntro} Filter the locations first, then use a column&apos;s All or None.</p>
        </div>
      </div>
      <LocationFilters value={filter} onChange={setFilter} locations={locations} branchTypes={branchTypes}>
        {expiredCount > 0 && (
          <label className="filters__check">
            <input type="checkbox" checked={showExpired} onChange={(e) => setShowExpired(e.target.checked)} />
            Show expired ({expiredCount})
          </label>
        )}
      </LocationFilters>

      <div className="table-wrap table-wrap--grid">
        <table className="table grid">
          <thead>
            <tr>
              <th className="grid__loc">Location</th>
              {cols.map((i) => {
                const status = statusOf(cfg, i.values);
                const editable = rows.filter((l) => canEdit(l, i));
                const onCount = editable.filter((l) => has(l, i)).length;
                const to = cfg.dates?.to ? i.values[cfg.dates.to] : '';
                return (
                  <th key={i.id} className={`grid__offer grid__offer--${cfg.preview}${status !== 'active' ? ' is-expired' : ''}`}>
                    <button type="button" className="grid__title" onClick={() => onOpen(i.id)} title={`Open this ${cfg.singular}`}>
                      {i.values[cfg.titleField] || i.name}
                    </button>
                    {cfg.preview === 'coupon' && <span className="grid__text">{i.values[cfg.textField]}</span>}
                    <span className="grid__meta">
                      {i.values.Code && <span className="code">{i.values.Code}</span>}
                      {status === 'expired' ? (
                        <span className="exp is-expired">Expired</span>
                      ) : status === 'scheduled' ? (
                        <span className="exp">Scheduled</span>
                      ) : to ? (
                        <span className="exp">Ends {formatDate(to)}</span>
                      ) : null}
                    </span>
                    <span className="grid__all">
                      <button type="button" className="link-btn" disabled={!editable.length || onCount === editable.length} onClick={() => setCell(editable.map((l) => l.id), i.id, true)}>
                        All
                      </button>
                      <button type="button" className="link-btn" disabled={onCount === 0} onClick={() => setCell(editable.map((l) => l.id), i.id, false)}>
                        None
                      </button>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => {
              const own = ownershipOf(l, branchTypes);
              return (
                <tr key={l.id}>
                  <th scope="row" className="grid__loc">
                    <span className="locname__label">{l.label}</span>
                    {own && <span className={`badge badge--tiny ${isFranchise(own) ? 'badge--franchise' : 'badge--company'}`}>{own}</span>}
                    {!l.canWrite && cfg.assignment.kind !== 'itemList' && (
                      <span className="lock" title="You do not have write access to this location">
                        <Icon name="lock" size={13} />
                      </span>
                    )}
                  </th>
                  {cols.map((i) => {
                    const on = has(l, i);
                    const changed = on !== saved(l, i);
                    return (
                      <td key={i.id} className={`grid__cell${changed ? (on ? ' is-add' : ' is-remove') : ''}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={!canEdit(l, i)}
                          onChange={(e) => setCell([l.id], i.id, e.target.checked)}
                          aria-label={`${i.values[cfg.titleField] || i.name} at ${l.label}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={cols.length + 1} className="table__empty">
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
