'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icons';
import { LocationList } from './LocationList';
import { LocationEditor, validateAll } from './LocationEditor';
import { connect, type Connection, type Gql } from '@/lib/connection';
import {
  loadCatalogue,
  loadIdentity,
  loadLocation,
  loadOptions,
  loadSitePages,
  loadSummaries,
  loadTemplate,
  publishLocation,
  saveLocation,
  toSummary,
  type Identity,
  type LocationRecord,
  type LocationSummary,
  type OptionItem,
  type SitePage,
  type TemplateSection,
} from '@/lib/locations';
import { sameId } from '@/lib/config';

type Toast = { id: number; kind: 'ok' | 'error' | 'info'; text: string };
type Pending = { kind: 'switch'; id: string } | { kind: 'publish' } | null;

const ENV_KEY = 'lm.environment';

export function App() {
  const [conn, setConn] = useState<Connection | null>(null);
  const [fatal, setFatal] = useState<string>('');
  const [envId, setEnvId] = useState<string>('');
  const gql: Gql | null = useMemo(() => (conn && envId ? conn.gqlFor(envId) : null), [conn, envId]);

  const [sections, setSections] = useState<TemplateSection[]>([]);
  const [pages, setPages] = useState<SitePage[]>([]);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [options, setOptions] = useState<Record<string, OptionItem[]>>({});
  const [catalogue, setCatalogue] = useState<Record<string, { title: string; text: string }>>({});
  const [loading, setLoading] = useState(true);
  const [identity, setIdentity] = useState<Identity | null>(null);

  const [record, setRecord] = useState<LocationRecord | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [recordLoading, setRecordLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [listOpen, setListOpen] = useState(false);
  const toastId = useRef(0);

  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 9000 : 4500);
  }, []);

  // 1. Connect (Marketplace SDK inside Cloud Portal, or the local dev route).
  useEffect(() => {
    connect()
      .then((c) => {
        setConn(c);
        const remembered = typeof localStorage !== 'undefined' ? localStorage.getItem(ENV_KEY) : null;
        const env = c.environments.find((e) => e.contextId === remembered) ?? c.environments[0];
        if (!env) setFatal('NO_ENV');
        else setEnvId(env.contextId);
      })
      .catch((e: Error) => setFatal(e.message === 'NOT_IN_PORTAL' ? 'NOT_IN_PORTAL' : e.message));
  }, []);

  // 2. Load the template, the site's pages, the locations and the choice lists.
  useEffect(() => {
    if (!gql) return;
    let cancelled = false;
    setLoading(true);
    setRecord(null);
    (async () => {
      try {
        const [tpl, site, cat, who] = await Promise.all([loadTemplate(gql), loadSitePages(gql), loadCatalogue(gql), loadIdentity(gql)]);
        const summaries = await loadSummaries(gql, site.locationIds);
        const lists = tpl.flatMap((s) => s.fields).filter((f) => /droplink|droplist|multilist|treelist/i.test(f.type));
        const loaded = await Promise.all(lists.map(async (f) => [f.name, await loadOptions(gql, f.source).catch(() => [])] as const));
        if (cancelled) return;
        setIdentity(who);
        setSections(tpl);
        setPages(site.pages);
        setLocations(summaries);
        setCatalogue(cat);
        setOptions(Object.fromEntries(loaded));
        const fromHash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
        const first = summaries.find((s) => sameId(s.id, fromHash)) ?? summaries[0];
        if (first) void openLocation(first.id, gql);
      } catch (e) {
        if (!cancelled) setFatal((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gql]);

  const openLocation = useCallback(
    async (id: string, runner: Gql | null = gql) => {
      if (!runner) return;
      setRecordLoading(true);
      setListOpen(false);
      try {
        const r = await loadLocation(runner, id);
        setRecord(r);
        setDraft({ ...r.values });
        if (typeof window !== 'undefined') history.replaceState(null, '', `#${r.id}`);
      } catch (e) {
        toast('error', (e as Error).message);
      } finally {
        setRecordLoading(false);
      }
    },
    [gql, toast],
  );

  const dirty = useMemo(() => (record ? Object.keys(draft).filter((k) => (draft[k] ?? '') !== (record.values[k] ?? '')) : []), [draft, record]);
  const errors = useMemo(() => validateAll(sections, draft), [sections, draft]);
  const relevantErrors = useMemo(() => Object.fromEntries(Object.entries(errors).filter(([k]) => dirty.includes(k))), [errors, dirty]);

  const select = (id: string) => {
    if (record && sameId(id, record.id)) return setListOpen(false);
    if (dirty.length) setPending({ kind: 'switch', id });
    else void openLocation(id);
  };

  const save = useCallback(async () => {
    if (!gql || !record || !record.canWrite || !dirty.length || Object.keys(relevantErrors).length) return;
    setSaving(true);
    try {
      const changes = Object.fromEntries(dirty.map((k) => [k, draft[k] ?? '']));
      const saved = await saveLocation(gql, record.id, changes);
      setRecord(saved);
      setDraft({ ...saved.values });
      // The list's facets read every field: refresh the whole summary from what Sitecore saved.
      setLocations((ls) => ls.map((l) => (sameId(l.id, saved.id) ? toSummary({ ...saved, itemId: saved.id }) : l)));
      toast('ok', `Saved ${dirty.length === 1 ? '1 change' : `${dirty.length} changes`}. Publish when you want them on the live website.`);
    } catch (e) {
      toast('error', `Not saved: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }, [gql, record, dirty, draft, relevantErrors, toast]);

  const publish = async () => {
    if (!gql || !record) return;
    setPending(null);
    setPublishing(true);
    try {
      await publishLocation(gql, record.id);
      toast('ok', 'Publishing started. The live website shows your changes in a few minutes.');
    } catch (e) {
      toast('error', `Publishing failed: ${(e as Error).message}`);
    } finally {
      setPublishing(false);
    }
  };

  // Ctrl/Cmd+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  if (fatal) return <Fatal code={fatal} />;

  const envName = conn?.environments.find((e) => e.contextId === envId)?.name;

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="topbar__menu" onClick={() => setListOpen((x) => !x)} aria-label="Locations">
          <Icon name="menu" size={20} />
        </button>
        <span className="topbar__logo" aria-hidden="true">
          <Icon name="location" size={18} />
        </span>
        <span className="topbar__name">Location Manager</span>
        <span className="topbar__spacer" />
        {conn?.mode === 'dev' && <span className="badge badge--dev">Local development</span>}
        {conn && conn.environments.length > 1 ? (
          <label className="topbar__env">
            <span>Environment</span>
            <select
              value={envId}
              onChange={(e) => {
                if (dirty.length && !confirmDiscardSync()) return;
                localStorage.setItem(ENV_KEY, e.target.value);
                setEnvId(e.target.value);
              }}
            >
              {conn.environments.map((env) => (
                <option key={env.contextId} value={env.contextId}>
                  {env.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          envName && conn?.mode !== 'dev' && <span className="topbar__envname">{envName}</span>
        )}
        {conn?.user?.name && (
          <span className="topbar__user" title={conn.user.email}>
            <Icon name="user" size={16} /> {conn.user.name}
          </span>
        )}
        {identity && (
          <span
            className={`topbar__sc${identity.isAdministrator ? ' is-admin' : ''}`}
            title={`Sitecore runs this app's requests as ${identity.name}${identity.isAdministrator ? ' (administrator: item security does not apply)' : ''}${identity.roles.length ? `\nRoles: ${identity.roles.join(', ')}` : ''}`}
          >
            <Icon name="shield" size={14} /> {identity.name.replace(/^sitecore\\/i, '')}
            {identity.isAdministrator && <strong>Admin</strong>}
          </span>
        )}
      </header>
      {identity?.isAdministrator && conn?.mode === 'marketplace' && (
        <div className="notice">
          <Icon name="alert" size={16} />
          {conn.auth === 'app' ? (
            <span>
              This app is running with <strong>built-in authorization</strong>: Sitecore runs its requests as the app&apos;s own administrator client
              (<strong>{identity.name}</strong>), so item security does not apply and every location is listed. Set up custom authorization (see the
              README) so the app runs as the signed-in user.
            </span>
          ) : (
            <span>
              Sitecore treats <strong>{identity.name}</strong> as an administrator, so item security is not applied and every location is listed. Sign in
              with a non-admin account to see a franchise owner&apos;s view.
            </span>
          )}
        </div>
      )}

      <div className={`body${listOpen ? ' list-open' : ''}`}>
        {loading ? (
          <Skeleton />
        ) : (
          <>
            <LocationList
              locations={locations}
              selectedId={record?.id}
              dirtyId={dirty.length ? record?.id : undefined}
              branchTypes={options.BranchType ?? []}
              offers={options.SpecialOffers ?? []}
              sections={sections}
              pages={pages}
              catalogue={catalogue}
              onSelect={select}
            />
            <main className="main">
              {recordLoading && !record ? (
                <div className="center muted">Loading location…</div>
              ) : record ? (
                <div className={recordLoading ? 'is-fading' : ''}>
                  <LocationEditor
                    key={record.id}
                    record={record}
                    draft={draft}
                    setValue={(name, value) => setDraft((d) => ({ ...d, [name]: value }))}
                    sections={sections}
                    ctx={{ options, pages, catalogue }}
                    errors={relevantErrors}
                    dirty={dirty}
                    saving={saving}
                    publishing={publishing}
                    onSave={save}
                    onDiscard={() => setDraft({ ...record.values })}
                    onPublish={() => setPending({ kind: 'publish' })}
                  />
                </div>
              ) : (
                <div className="center muted">{locations.length ? 'Choose a location on the left.' : 'No locations were found for this site.'}</div>
              )}
            </main>
          </>
        )}
      </div>

      {pending && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal__card">
            {pending.kind === 'switch' ? (
              <>
                <h3>You have unsaved changes</h3>
                <p>Save them before you leave this location, or they will be lost.</p>
                <div className="modal__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => setPending(null)}>
                    Keep editing
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      const id = pending.id;
                      setPending(null);
                      void openLocation(id);
                    }}
                  >
                    Discard changes
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3>Publish {record?.values.City || record?.displayName}?</h3>
                <p>Your saved changes go to the live website. They appear there within a few minutes.</p>
                <div className="modal__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => setPending(null)}>
                    Not now
                  </button>
                  <button type="button" className="btn btn--primary" onClick={publish}>
                    <Icon name="upload" size={16} /> Publish
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`}>
            <Icon name={t.kind === 'error' ? 'alert' : 'check'} size={16} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Environment switches are rare; a native confirm is fine there (and if the host blocks it, the switch is refused).
function confirmDiscardSync(): boolean {
  try {
    return window.confirm('Discard your unsaved changes?');
  } catch {
    return false;
  }
}

function Skeleton() {
  return (
    <>
      <aside className="list">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="sk sk--row" />
        ))}
      </aside>
      <main className="main">
        <div className="sk sk--title" />
        <div className="sk sk--tabs" />
        <div className="sk sk--panel" />
      </main>
    </>
  );
}

function Fatal({ code }: { code: string }) {
  const notInPortal = code === 'NOT_IN_PORTAL';
  return (
    <div className="fatal">
      <div className="fatal__card">
        <span className="fatal__icon">
          <Icon name={notInPortal ? 'location' : 'alert'} size={26} />
        </span>
        <h1>
          {notInPortal
            ? 'Open Location Manager from SitecoreAI'
            : code === 'NO_ENV'
              ? 'No environment connected'
              : code === 'NO_AUTH_SCOPE'
                ? 'Cannot sign you in'
                : 'Something went wrong'}
        </h1>
        <p>
          {notInPortal
            ? 'This app runs inside the Sitecore Cloud Portal. Open it from the Apps section on the Cloud Portal home page.'
            : code === 'NO_ENV'
              ? 'The app is installed without access to a SitecoreAI environment. Ask your Sitecore administrator to grant it SitecoreAI API access.'
              : code === 'NO_AUTH_SCOPE'
                ? 'Sitecore did not tell the app which organization and app installation it runs in, so it cannot sign you in. Open Location Manager from the Cloud Portal again.'
                : code}
        </p>
      </div>
    </div>
  );
}
