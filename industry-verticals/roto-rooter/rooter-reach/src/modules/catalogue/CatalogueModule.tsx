'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/Icons';
import type { ModuleProps } from '@/components/App';
import { CONFIG } from '@/lib/config';
import {
  formatDate,
  loadBranchTypes,
  loadLocations,
  loadLocationTemplate,
  loadSitePages,
  readFolder,
  type Choice,
  type LocationRow,
  type SitePage,
  type TemplateSection,
} from '@/lib/data';
import { applyCells, isAssigned, isWired, statusOf, type CatalogueConfig, type CatalogueItem, type Cell, type Status } from '@/lib/catalogue';
import { AssignmentGrid } from './AssignmentGrid';
import { ItemEditor } from './ItemEditor';
import { LocationPicker } from './LocationPicker';
import { Preview } from './Preview';

type View = 'item' | 'grid';
type Filter = 'all' | Status;
type Modal = { kind: 'review' } | { kind: 'switch'; to: string } | null;
const NEW = '__new';
const cellKey = (itemId: string, locId: string) => `${itemId}|${locId}`;

/**
 * One catalogue (offers, services, programs, advisories): write its items, and choose which locations have each one.
 * Location changes are staged (across items and both views) and written together by Apply; the shell's Publish then
 * sends what was saved to the live website.
 */
export function CatalogueModule({ cfg, gql, toast, setDirty, markUnpublished }: ModuleProps & { cfg: CatalogueConfig }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState<CatalogueItem[]>([]);
  const [folder, setFolder] = useState({ id: '', canCreate: false });
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [template, setTemplate] = useState<TemplateSection[]>([]);
  const [branchTypes, setBranchTypes] = useState<Choice[]>([]);
  const [pages, setPages] = useState<SitePage[]>([]);

  const [view, setView] = useState<View>('item');
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [itemDirty, setItemDirty] = useState(false);
  /** Staged location changes: `${itemId}|${locationId}` -> wanted state (only entries that differ from Sitecore). */
  const [draft, setDraft] = useState<Map<string, boolean>>(new Map());
  const [modal, setModal] = useState<Modal>(null);
  const [applying, setApplying] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [f, site, tpl] = await Promise.all([readFolder(gql, cfg.folder, cfg.templateId), loadSitePages(gql), loadLocationTemplate(gql)]);
      const [locs, bt] = await Promise.all([loadLocations(gql, site.locationIds), loadBranchTypes(gql, tpl)]);
      setItems(f.children);
      setFolder({ id: f.folderId, canCreate: f.canCreate });
      setPages(site.pages);
      setTemplate(tpl);
      setLocations(locs);
      setBranchTypes(bt);
      setSelected((s) => (s && (s === NEW || f.children.some((x) => x.id === s)) ? s : (f.children[0]?.id ?? null)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [gql, cfg]);

  useEffect(() => {
    void load();
  }, [load]);

  // ---------- staged assignments ----------
  const saved = useCallback((l: LocationRow, i: CatalogueItem) => isAssigned(cfg, i, l), [cfg]);
  const has = useCallback((l: LocationRow, i: CatalogueItem) => draft.get(cellKey(i.id, l.id)) ?? isAssigned(cfg, i, l), [cfg, draft]);
  const canEdit = useCallback(
    (l: LocationRow, i: CatalogueItem) => (cfg.assignment.kind === 'itemList' ? i.canWrite : l.canWrite && isWired(cfg, i, template)),
    [cfg, template],
  );

  const cells: Cell[] = useMemo(
    () =>
      [...draft.entries()].map(([k, on]) => {
        const [itemId, locationId] = k.split('|');
        return { itemId, locationId, on };
      }),
    [draft],
  );
  useEffect(() => setDirty(cells.length > 0 || itemDirty), [cells.length, itemDirty, setDirty]);

  const setOn = useCallback(
    (locationIds: string[], itemId: string, on: boolean) => {
      const item = items.find((i) => i.id === itemId);
      if (!item) return;
      setDraft((d) => {
        const next = new Map(d);
        for (const id of locationIds) {
          const loc = locations.find((l) => l.id === id);
          if (!loc || !canEdit(loc, item)) continue;
          if (on === isAssigned(cfg, item, loc)) next.delete(cellKey(itemId, id));
          else next.set(cellKey(itemId, id), on);
        }
        return next;
      });
    },
    [items, locations, canEdit, cfg],
  );

  const apply = async () => {
    setModal(null);
    setApplying(true);
    try {
      const res = await applyCells(gql, cfg, cells, items);
      const fresh = new Map(res.written.map((w) => [w.id, w.values]));
      if (cfg.assignment.kind === 'itemList') setItems((is) => is.map((i) => (fresh.has(i.id) ? { ...i, values: { ...i.values, ...fresh.get(i.id) } } : i)));
      else setLocations((ls) => ls.map((l) => (fresh.has(l.id) ? { ...l, values: { ...l.values, ...fresh.get(l.id) } } : l)));
      setDraft((d) => {
        const next = new Map(d);
        for (const c of res.ok) next.delete(cellKey(c.itemId, c.locationId));
        return next;
      });
      // What to publish: the written items, and (offers) the offers now picked on a location.
      const added = cfg.assignment.kind === 'multilist' ? res.ok.filter((c) => c.on).map((c) => c.itemId) : [];
      markUnpublished([...res.written.map((w) => w.id), ...added]);
      const places = new Set(res.ok.map((c) => c.locationId)).size;
      if (res.ok.length) toast('ok', `Applied ${res.ok.length} change${res.ok.length === 1 ? '' : 's'} across ${places} location${places === 1 ? '' : 's'}. Publish when you want them on the live website.`);
      if (res.failed.length) {
        const label = (c: Cell) => `${items.find((i) => i.id === c.itemId)?.values[cfg.titleField] || c.itemId} at ${locations.find((l) => l.id === c.locationId)?.label || c.locationId}`;
        toast('error', `${res.failed.length} change${res.failed.length === 1 ? ' was' : 's were'} not applied: ${res.failed.slice(0, 3).map((f) => `${label(f.cell)} (${f.error})`).join('; ')}`);
      }
    } catch (e) {
      toast('error', `Nothing was applied: ${(e as Error).message}`);
    } finally {
      setApplying(false);
    }
  };

  // ---------- items ----------
  const choose = (to: string) => {
    setListOpen(false);
    if (to === selected && view === 'item') return;
    if (itemDirty && to !== selected) return setModal({ kind: 'switch', to });
    if (to !== '__grid') setSelected(to);
    setView(to === '__grid' ? 'grid' : 'item');
  };

  const onSaved = (item: CatalogueItem, created: boolean, alsoPublish: string[]) => {
    setItems((is) => (created ? [...is, item] : is.map((i) => (i.id === item.id ? item : i))));
    markUnpublished([item.id, ...alsoPublish]);
    setItemDirty(false);
    if (created) {
      setSelected(item.id);
      if (alsoPublish.length) void loadLocationTemplate(gql).then(setTemplate).then(() => loadLocations(gql, locations.map((l) => l.id)).then(setLocations));
      toast('ok', `"${item.values[cfg.titleField]}" created. Now choose its locations.`);
    } else toast('ok', `Saved. Publish when you want the change on the live website.`);
  };

  const hasDates = !!cfg.dates;
  const filters: Filter[] = hasDates ? (cfg.dates?.from ? ['all', 'active', 'scheduled', 'expired'] : ['all', 'active', 'expired']) : [];
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => filter === 'all' || statusOf(cfg, i.values) === filter)
      .filter((i) => !q || [i.name, i.values[cfg.titleField], i.values[cfg.textField], i.values.Code, i.values.Keywords].some((s) => (s || '').toLowerCase().includes(q)));
  }, [items, filter, query, cfg]);

  const current = selected && selected !== NEW ? (items.find((i) => i.id === selected) ?? null) : null;
  const icons = useMemo(() => items.map((i) => i.values.Icon || '').filter(Boolean), [items]);
  const keys = useMemo(() => items.map((i) => i.values.Key || '').filter(Boolean), [items]);
  const locLabel = (id: string) => locations.find((l) => l.id === id)?.label || id;
  const itemLabel = (id: string) => {
    const i = items.find((x) => x.id === id);
    return i ? `${i.values[cfg.titleField] || i.name}${cfg.preview === 'coupon' && i.values[cfg.textField] ? ` · ${i.values[cfg.textField]}` : ''}` : id;
  };
  const changedItems = useMemo(() => new Set(cells.map((c) => c.itemId)), [cells]);
  const placesTouched = new Set(cells.map((c) => c.locationId)).size;

  if (error)
    return (
      <div className="center">
        <div className="fatal__card">
          <span className="fatal__icon">
            <Icon name="alert" size={26} />
          </span>
          <h1>{cfg.label} could not be loaded</h1>
          <p>{error}</p>
          <button type="button" className="btn btn--secondary" onClick={() => void load()} style={{ marginTop: 16 }}>
            Try again
          </button>
        </div>
      </div>
    );

  const wiringNotice =
    current && !isWired(cfg, current, template) ? (
      <div className="notice notice--inline">
        <Icon name="alert" size={16} />
        <span>
          Location pages have no &quot;{current.values.Key || '(no key)'}&quot; checkbox, so locations cannot offer this {cfg.singular} yet. A developer adds that
          field to the Location Page template ({cfg.assignment.kind === 'checkbox' ? cfg.assignment.section : ''} section), or create the {cfg.singular} again here.
        </span>
      </div>
    ) : undefined;

  return (
    <div className={`body${listOpen ? ' list-open' : ''}`}>
      <aside className="list">
        <div className="list__top">
          <h2 className="list__title">{cfg.label}</h2>
          <button type="button" className="btn btn--primary btn--small" onClick={() => choose(NEW)} disabled={loading || !folder.canCreate} title={folder.canCreate ? '' : 'You cannot create items in this folder'}>
            <Icon name="plus" size={15} /> New
          </button>
        </div>
        <label className="list__search">
          <Icon name="search" size={16} />
          <input value={query} placeholder={`Search ${cfg.label.toLowerCase()}`} onChange={(e) => setQuery(e.target.value)} aria-label={`Search ${cfg.label.toLowerCase()}`} />
        </label>
        {filters.length > 0 && (
          <div className="list__filters">
            {filters.map((f) => (
              <button key={f} type="button" className={`pill${filter === f ? ' is-on' : ''}`} onClick={() => setFilter(f)}>
                {f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        )}
        <div className="list__count">
          {shown.length} {shown.length === 1 ? cfg.singular : cfg.label.toLowerCase()}
        </div>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="sk sk--row" />)
        ) : (
          <ul className="list__items">
            {selected === NEW && (
              <li>
                <button type="button" className="offeritem is-on">
                  <span className="offeritem__new">
                    <Icon name="plus" size={16} />
                  </span>
                  <span className="offeritem__body">
                    <span className="offeritem__title">New {cfg.singular}</span>
                    <span className="offeritem__text">Not created yet</span>
                  </span>
                </button>
              </li>
            )}
            {shown.map((i) => {
              const count = locations.filter((l) => has(l, i)).length;
              const status = statusOf(cfg, i.values);
              const to = cfg.dates?.to ? i.values[cfg.dates.to] : '';
              const wired = isWired(cfg, i, template);
              return (
                <li key={i.id}>
                  <button type="button" className={`offeritem${i.id === selected && view === 'item' ? ' is-on' : ''}${status !== 'active' ? ' is-expired' : ''}`} onClick={() => choose(i.id)}>
                    <Preview cfg={cfg} values={i.values} small />
                    <span className="offeritem__body">
                      <span className="offeritem__text">{cfg.preview === 'coupon' ? i.values[cfg.textField] || i.name : i.values[cfg.titleField] || i.name}</span>
                      <span className="offeritem__meta">
                        <span>{wired ? `${count} of ${locations.length} locations` : 'No location checkbox'}</span>
                        {status === 'expired' ? (
                          <span className="exp is-expired">Expired</span>
                        ) : status === 'scheduled' ? (
                          <span className="exp">Starts {formatDate(i.values[cfg.dates!.from!])}</span>
                        ) : (
                          to && <span className="exp">Ends {formatDate(to)}</span>
                        )}
                        {changedItems.has(i.id) && <span className="dot" title="Unapplied changes" />}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!shown.length && <li className="list__empty">{items.length ? 'Nothing matches.' : `No ${cfg.label.toLowerCase()} yet. Create the first one.`}</li>}
          </ul>
        )}
      </aside>

      <main className="main">
        <div className="modhead">
          <button type="button" className="topbar__menu modhead__menu" onClick={() => setListOpen((x) => !x)} aria-label={cfg.label}>
            <Icon name="menu" size={20} />
          </button>
          <div className="segmented" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === 'item'} className={`segmented__opt${view === 'item' ? ' is-on' : ''}`} onClick={() => setView('item')}>
              <Icon name={cfg.icon} size={15} /> By {cfg.singular}
            </button>
            <button type="button" role="tab" aria-selected={view === 'grid'} className={`segmented__opt${view === 'grid' ? ' is-on' : ''}`} onClick={() => (view === 'grid' ? undefined : choose('__grid'))}>
              <Icon name="grid" size={15} /> All {cfg.label.toLowerCase()} × locations
            </button>
          </div>
        </div>

        {loading ? (
          <>
            <div className="sk sk--title" />
            <div className="sk sk--panel" />
          </>
        ) : view === 'grid' ? (
          <AssignmentGrid
            cfg={cfg}
            items={items.filter((i) => isWired(cfg, i, template))}
            locations={locations}
            branchTypes={branchTypes}
            has={has}
            saved={saved}
            canEdit={canEdit}
            setCell={setOn}
            onOpen={(id) => choose(id)}
          />
        ) : selected === NEW || current ? (
          <div className="stack">
            <ItemEditor
              key={current?.id ?? NEW}
              cfg={cfg}
              gql={gql}
              item={current}
              folderId={folder.id}
              canCreate={folder.canCreate}
              pages={pages}
              template={template}
              icons={icons}
              keys={keys}
              notice={wiringNotice}
              onSaved={onSaved}
              onCancelNew={() => {
                setItemDirty(false);
                setSelected(items[0]?.id ?? null);
              }}
              onDirty={setItemDirty}
              onError={(m) => toast('error', m)}
            />
            {current ? (
              <LocationPicker
                cfg={cfg}
                item={current}
                locations={locations}
                branchTypes={branchTypes}
                has={(l) => has(l, current)}
                saved={(l) => saved(l, current)}
                canEdit={(l) => canEdit(l, current)}
                lockReason={
                  cfg.assignment.kind === 'itemList'
                    ? `You do not have write access to this ${cfg.singular}`
                    : !isWired(cfg, current, template)
                      ? 'Location pages have no checkbox for this yet'
                      : 'You do not have write access to this location'
                }
                setOn={(ids, on) => setOn(ids, current.id, on)}
                publicSiteUrl={CONFIG.publicSiteUrl}
                siteHome={`${CONFIG.siteRoot}/Home`}
              />
            ) : (
              <section className="card card--muted">
                <Icon name="pin" size={18} /> Create the {cfg.singular} first; then you can choose its locations.
              </section>
            )}
          </div>
        ) : (
          <div className="center muted">{items.length ? `Choose a ${cfg.singular} on the left.` : `No ${cfg.label.toLowerCase()} yet. Create the first one.`}</div>
        )}
      </main>

      <div className={`savebar${cells.length ? ' is-visible' : ''}`} role="region" aria-label="Unapplied changes">
        <span className="savebar__text">
          <span className="dot" />
          {placesTouched} location{placesTouched === 1 ? '' : 's'} · {cells.length} change{cells.length === 1 ? '' : 's'} not applied yet
        </span>
        <span className="savebar__actions">
          <button type="button" className="btn btn--light" onClick={() => setDraft(new Map())} disabled={applying}>
            Discard
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setModal({ kind: 'review' })} disabled={applying}>
            <Icon name="check" size={16} /> {applying ? 'Applying…' : 'Review & apply'}
          </button>
        </span>
      </div>

      {modal && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className={`modal__card${modal.kind === 'review' ? ' modal__card--wide' : ''}`}>
            {modal.kind === 'review' ? (
              <>
                <h3>Apply these changes?</h3>
                <p>
                  {cfg.assignment.kind === 'checkbox'
                    ? 'Each location page gets its checkboxes set as shown.'
                    : 'The current lists are read again first, so anything added elsewhere in the meantime is kept.'}
                </p>
                <div className="review">
                  {[...changedItems].map((itemId) => {
                    const adds = cells.filter((c) => c.itemId === itemId && c.on).map((c) => locLabel(c.locationId));
                    const removes = cells.filter((c) => c.itemId === itemId && !c.on).map((c) => locLabel(c.locationId));
                    return (
                      <div key={itemId} className="review__offer">
                        <div className="review__title">{itemLabel(itemId)}</div>
                        {adds.length > 0 && (
                          <div className="review__line review__line--add">
                            <Icon name="plus" size={14} /> Add to {adds.join(', ')}
                          </div>
                        )}
                        {removes.length > 0 && (
                          <div className="review__line review__line--remove">
                            <Icon name="minus" size={14} /> Remove from {removes.join(', ')}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="modal__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>
                    Back
                  </button>
                  <button type="button" className="btn btn--primary" onClick={apply}>
                    <Icon name="check" size={16} /> Apply {cells.length} change{cells.length === 1 ? '' : 's'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3>This {cfg.singular} has unsaved changes</h3>
                <p>Save them before you leave it, or they will be lost. Location changes you have not applied are kept.</p>
                <div className="modal__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => setModal(null)}>
                    Keep editing
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      const to = modal.to;
                      setModal(null);
                      setItemDirty(false);
                      if (to === '__grid') setView('grid');
                      else {
                        setSelected(to);
                        setView('item');
                      }
                    }}
                  >
                    Discard changes
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
