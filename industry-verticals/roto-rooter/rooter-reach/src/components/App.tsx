'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Icons';
import { connect, type Connection, type Gql } from '@/lib/connection';
import { publishItems } from '@/lib/data';
import { CATALOGUES } from '@/lib/catalogue';
import { CatalogueModule } from '@/modules/catalogue/CatalogueModule';

export type ToastKind = 'ok' | 'error' | 'info';
export type ToastFn = (kind: ToastKind, text: string) => void;

/**
 * What every module gets from the shell. A module that holds unsaved work reports it through setDirty; what it saved
 * goes on the shell's publish list (markUnpublished), so one Publish covers every tab.
 */
export type ModuleProps = { gql: Gql; toast: ToastFn; setDirty: (dirty: boolean) => void; markUnpublished: (ids: string[]) => void };

/**
 * The hub's modules, one tab each. The catalogues (offers, services, programs, local advisories) share one module,
 * configured in src/lib/catalogue.ts; a different kind of tool is a folder under src/modules and one entry here.
 */
const MODULES: { id: string; label: string; icon: string; render: (p: ModuleProps) => React.ReactNode }[] = CATALOGUES.map((cfg) => ({
  id: cfg.id,
  label: cfg.label,
  icon: cfg.icon,
  render: (p: ModuleProps) => <CatalogueModule {...p} cfg={cfg} />,
}));

type Toast = { id: number; kind: ToastKind; text: string };

const ENV_KEY = 'rr.environment';

export function App() {
  const [conn, setConn] = useState<Connection | null>(null);
  const [fatal, setFatal] = useState('');
  const [envId, setEnvId] = useState('');
  const gql: Gql | null = useMemo(() => (conn && envId ? conn.gqlFor(envId) : null), [conn, envId]);
  const [moduleId, setModuleId] = useState(MODULES[0].id);
  const [dirty, setDirty] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [unpublished, setUnpublished] = useState<string[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const markUnpublished = useCallback((ids: string[]) => setUnpublished((u) => [...new Set([...u, ...ids])]), []);
  const toastId = useRef(0);

  const toast = useCallback<ToastFn>((kind, text) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 10000 : 5000);
  }, []);

  // Connect: the Marketplace SDK inside Cloud Portal, or the local dev route.
  useEffect(() => {
    connect()
      .then((c) => {
        setConn(c);
        const remembered = typeof localStorage !== 'undefined' ? localStorage.getItem(ENV_KEY) : null;
        const env = c.environments.find((e) => e.contextId === remembered) ?? c.environments[0];
        if (!env) setFatal('NO_ENV');
        else setEnvId(env.contextId);
      })
      .catch((e: Error) => setFatal(e.message));
  }, []);

  // A warning before the tab closes with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  const publish = async () => {
    if (!gql) return;
    setPublishOpen(false);
    setPublishing(true);
    try {
      const { failed } = await publishItems(gql, unpublished);
      const done = unpublished.length - failed.length;
      setUnpublished(failed.map((f) => f.id));
      if (done) toast('ok', `Publishing started for ${done} item${done === 1 ? '' : 's'}. The live website shows the changes in a few minutes.`);
      if (failed.length) toast('error', `${failed.length} item${failed.length === 1 ? '' : 's'} could not be published: ${failed[0].error}`);
    } finally {
      setPublishing(false);
    }
  };

  if (fatal) return <Fatal code={fatal} />;

  const envName = conn?.environments.find((e) => e.contextId === envId)?.name;
  const active = MODULES.find((m) => m.id === moduleId) ?? MODULES[0];

  return (
    <div className="app">
      <header className="topbar">
        <span className="topbar__logo" aria-hidden="true">
          <Icon name="reach" size={18} />
        </span>
        <span className="topbar__name">
          Rooter Reach <span className="topbar__sub">Marketing Hub</span>
        </span>
        <nav className="modnav" aria-label="Tools">
          {MODULES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`modnav__tab${m.id === active.id ? ' is-on' : ''}`}
              aria-current={m.id === active.id ? 'page' : undefined}
              onClick={() => {
                if (m.id === active.id) return;
                if (dirty && !confirmDiscard()) return;
                setDirty(false);
                setModuleId(m.id);
              }}
            >
              <Icon name={m.icon} size={16} />
              {m.label}
            </button>
          ))}
        </nav>
        <span className="topbar__spacer" />
        <button
          type="button"
          className="btn btn--secondary btn--small"
          disabled={!unpublished.length || publishing}
          title={unpublished.length ? 'Send what you saved to the live website' : 'Nothing to publish'}
          onClick={() => setPublishOpen(true)}
        >
          <Icon name="upload" size={15} />
          {publishing ? 'Publishing…' : `Publish${unpublished.length ? ` (${unpublished.length})` : ''}`}
        </button>
        {conn?.mode === 'dev' && <span className="badge badge--dev">Local development</span>}
        {conn && conn.environments.length > 1 ? (
          <label className="topbar__env">
            <span>Environment</span>
            <select
              value={envId}
              onChange={(e) => {
                if (dirty && !confirmDiscard()) return;
                setDirty(false);
                setUnpublished([]);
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
      </header>

      {gql ? (
        <div className="module" key={`${envId}:${active.id}`}>
          {active.render({ gql, toast, setDirty, markUnpublished })}
        </div>
      ) : (
        <div className="center muted">Connecting to SitecoreAI…</div>
      )}

      {publishOpen && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal__card">
            <h3>Publish to the live website?</h3>
            <p>
              The {unpublished.length} item{unpublished.length === 1 ? '' : 's'} you saved in this session (location pages, and the content they use) go to
              Experience Edge. The live website shows them within a few minutes.
            </p>
            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setPublishOpen(false)}>
                Not now
              </button>
              <button type="button" className="btn btn--primary" onClick={publish}>
                <Icon name="upload" size={16} /> Publish
              </button>
            </div>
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

// Module and environment switches are rare; a native confirm is fine there (if the host blocks it, the switch is refused).
function confirmDiscard(): boolean {
  try {
    return window.confirm('Discard your unapplied changes?');
  } catch {
    return false;
  }
}

function Fatal({ code }: { code: string }) {
  const notInPortal = code === 'NOT_IN_PORTAL';
  return (
    <div className="fatal">
      <div className="fatal__card">
        <span className="fatal__icon">
          <Icon name={notInPortal ? 'reach' : 'alert'} size={26} />
        </span>
        <h1>
          {notInPortal
            ? 'Open Rooter Reach from SitecoreAI'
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
                ? 'Sitecore did not tell the app which organization and app installation it runs in, so it cannot sign you in. Open Rooter Reach from the Cloud Portal again.'
                : code}
        </p>
      </div>
    </div>
  );
}
