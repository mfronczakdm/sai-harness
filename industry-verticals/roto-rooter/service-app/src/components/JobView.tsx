'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Asset, Customer, HistoryLine, PriceLine, ServiceOrder, StockLine } from '@/lib/jde';
import type { FieldAlert, Offer, Procedure } from '@/lib/edge';
import type { ActivityEvent } from '@/lib/events';
import { describe, relTime } from '@/lib/insights';
import { AlertCard } from './Alerts';
import { Activity, ContentHub, Governed, Jde } from './Sources';
import { IconCamera, IconChat, IconCheck, IconNav, IconPhone, IconSend, IconTank } from './Icons';

export type ClientInterest = {
  topic: string; insight: string; opening: string; points: string; avoid: string; strength: 'Strong' | 'Moderate' | 'Light';
  score: number; evidenceIds: string[]; updated: string | null; offerId: string | null;
};

type Props = {
  order: ServiceOrder; customer: Customer; assets: (Asset & { age: number })[]; history: HistoryLine[]; prices: PriceLine[];
  jdeTables: string[]; stock: StockLine[]; stockTables: string[]; lead: string; alerts: FieldAlert[];
  interests: ClientInterest[]; events: ActivityEvent[]; procedure: Procedure | null;
  offers: { recommended: Offer[]; forService: Offer[] }; mode: 'live' | 'preview'; contentError: string | null;
};

const TABS = ['Brief', 'Equipment', 'Procedure', 'Offers', 'Wrap-up'] as const;
type Tab = (typeof TABS)[number];
const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: n % 1 ? 2 : 0 });
const tel = (p: string) => `tel:${p.replace(/[^0-9+]/g, '')}`;

export default function JobView(p: Props) {
  const [tab, setTab] = useState<Tab>('Brief');
  const [events, setEvents] = useState(p.events);
  const [interests, setInterests] = useState(p.interests);
  const [fresh, setFresh] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const seen = useRef(new Set(p.events.map((e) => e.id)));

  // Live activity: while the job is open, new website / FLO activity for this customer shows up within seconds.
  useEffect(() => {
    if (!p.customer.digitalId) return;
    let stop = false;
    const tick = async () => {
      try {
        const r = await fetch(`/api/events?customer=${encodeURIComponent(p.customer.digitalId!)}&interests=1`, { cache: 'no-store' });
        if (!r.ok) return;
        const j = (await r.json()) as { events: ActivityEvent[]; interests: ClientInterest[] };
        if (stop) return;
        const added = j.events.filter((e) => !seen.current.has(e.id));
        if (added.length) {
          added.forEach((e) => seen.current.add(e.id));
          setFresh((f) => [...added.map((e) => e.id), ...f]);
          setToast(`New activity: ${describe(added[0])}`);
          setTimeout(() => setToast(null), 3500);
        }
        setEvents(j.events);
        setInterests(j.interests);
      } catch { /* offline: keep what we have */ }
    };
    const id = setInterval(tick, 8000);
    return () => { stop = true; clearInterval(id); };
  }, [p.customer.digitalId]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2600); };
  const maps = `https://maps.google.com/?q=${encodeURIComponent(`${p.order.site.line1}, ${p.order.site.city}, ${p.order.site.state} ${p.order.site.zip}`)}`;

  return (
    <>
      <section className="hero">
        <div className="tiny" style={{ opacity: 0.75 }}>Service order {p.order.doco} · {p.order.window}</div>
        <h2 style={{ marginTop: 4 }}>{p.customer.name}</h2>
        <div className="meta">{p.order.site.line1}, {p.order.site.city}, {p.order.site.state} {p.order.site.zip}</div>
        <div className="chips">
          <span className="chip">{p.customer.kind}</span>
          <span className="chip">Customer since {p.customer.since.slice(0, 4)}</span>
          {p.customer.membership && <span className="chip">{p.customer.membership}</span>}
          {p.alerts.some((a) => a.severity === 'Critical' || a.severity === 'Warning') && <span className="chip red">{p.alerts.filter((a) => a.severity === 'Critical' || a.severity === 'Warning').length} alerts</span>}
        </div>
        <div className="quick">
          <a href={tel(p.customer.phone)}><IconPhone />Call</a>
          <a href={`sms:${p.customer.phone.replace(/[^0-9+]/g, '')}?&body=${encodeURIComponent(`Hi ${p.customer.first}, this is ${'Mike'} from Roto-Rooter. I'm on my way and should arrive within the ${p.order.window} window.`)}`}><IconChat />On my way</a>
          <a href={maps} target="_blank" rel="noreferrer"><IconNav />Navigate</a>
          <button onClick={() => flash('Photo added to the service order')}><IconCamera />Photo</button>
        </div>
      </section>

      <nav className="tabs" aria-label="Job sections">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t}
            {t === 'Brief' && p.alerts.length > 0 && <span className="n">{p.alerts.length}</span>}
          </button>
        ))}
      </nav>

      <div className="pad" style={{ paddingTop: 2 }}>
        {p.contentError && <div className="err" style={{ marginBottom: 10 }}>Governed content is unavailable ({p.contentError}).</div>}
        {tab === 'Brief' && <Brief {...p} events={events} interests={interests} fresh={fresh} />}
        {tab === 'Equipment' && <Equipment {...p} />}
        {tab === 'Procedure' && <ProcedureTab {...p} />}
        {tab === 'Offers' && <Offers {...p} interests={interests} />}
        {tab === 'Wrap-up' && <WrapUp {...p} flash={flash} />}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

/* ------------------------------------------------------------------------------------------------------ Brief */

function Brief(p: Props & { events: ActivityEvent[]; interests: ClientInterest[]; fresh: string[] }) {
  const top = p.interests[0];
  const maxScore = Math.max(1, ...p.interests.map((i) => i.score));
  const hasLive = p.events.some((e) => e.source === 'live');
  return (
    <div className="stack">
      <div className="card brief">
        <div className="row between"><span className="section-title" style={{ margin: 0 }}>Before you knock</span>{hasLive && <span className="live-pill">LIVE</span>}</div>
        <p className="lead" style={{ marginTop: 8 }}>{p.lead}</p>
        <div className="stamps">
          <Jde tables={['F4801', 'F0101', 'F1201']} />
          {p.events.length > 0 && <Activity />}
          {p.interests.length > 0 && <Governed template="Talk Track" updated={top?.updated ?? null} mode={p.mode} />}
        </div>
      </div>

      {p.alerts.length > 0 && (
        <>
          <div className="section-title">Alerts for this job</div>
          {p.alerts.map((a) => <AlertCard key={a.itemId} alert={a} mode={p.mode} compact />)}
        </>
      )}

      {top && (
        <>
          <div className="section-title">How to start the conversation</div>
          <div className="card">
            <div className="row between"><h3>{top.topic}</h3><span className="chip red">{top.strength} signal</span></div>
            <div className="say"><b>Say</b>“{top.opening}”</div>
            {top.points && <div className="rich" style={{ marginTop: 10 }} dangerouslySetInnerHTML={{ __html: top.points }} />}
            {top.avoid && <div className="avoid"><b>Never</b>{top.avoid}</div>}
            <div className="stamps"><Governed template="Talk Track" updated={top.updated} mode={p.mode} /></div>
          </div>
        </>
      )}

      {p.interests.length > 0 && (
        <>
          <div className="section-title">Likely interests</div>
          <div className="card">
            {p.interests.map((i) => (
              <div key={i.topic} className="interest">
                <div className="row between"><span className="strong">{i.topic}</span><span className="tiny muted">{i.evidenceIds.length} signal{i.evidenceIds.length === 1 ? '' : 's'}</span></div>
                <div className="small muted" style={{ marginTop: 3 }}>{i.insight}</div>
                <div className="meter"><i style={{ width: `${Math.round((i.score / maxScore) * 100)}%` }} /></div>
              </div>
            ))}
            <div className="stamps"><Activity /><Governed template="Talk Track rules" updated={null} mode={p.mode} /></div>
          </div>
        </>
      )}

      <div className="section-title">Customer</div>
      <div className="card">
        <dl className="kv">
          <dt>Phone</dt><dd>{p.customer.phone}</dd>
          <dt>Prefers</dt><dd>{p.customer.preferredContact}</dd>
          <dt>Account</dt><dd>AN8 {p.customer.an8} · {p.customer.creditStatus}</dd>
          <dt>Balance</dt><dd style={{ color: p.customer.arBalance > 0 ? 'var(--red)' : undefined }}>{p.customer.arBalance > 0 ? `${money(p.customer.arBalance)} open` : 'Nothing owed'}</dd>
          <dt>Lifetime</dt><dd>{money(p.customer.lifetimeValue)}</dd>
          <dt>Booked via</dt><dd>{p.order.bookedVia}</dd>
          {p.order.notes && (<><dt>Site notes</dt><dd>{p.order.notes}</dd></>)}
        </dl>
        <div className="stamps"><Jde tables={['F0101', 'F0116', 'F03B11']} /></div>
      </div>

      <div className="section-title">Digital activity {p.events.length ? `· ${p.events.length}` : ''}</div>
      <div className="card">
        {p.events.length === 0 && <div className="empty" style={{ padding: 10 }}>No online activity linked to this customer.</div>}
        {p.events.length > 0 && (
          <div className="timeline">
            {p.events.slice(0, 14).map((e) => (
              <div key={e.id} className={`tl ${e.channel === 'flo' ? 'flo' : ''} ${e.type === 'booking' ? 'booking' : ''} ${p.fresh.includes(e.id) || e.source === 'live' ? 'live' : ''}`}>
                <div className="what">{describe(e)}</div>
                <div className="when">
                  {relTime(e.at)} · {e.channel === 'flo' ? 'FLO assistant' : 'rotorooter.com'}{e.path && e.type === 'page_view' ? ` · ${e.path}` : ''}
                  {e.source === 'live' && <> · <span className="live-pill">live</span></>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="stamps"><Activity /></div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------- Equipment */

function Equipment(p: Props) {
  const alertFor = (a: Asset) => p.alerts.find((x) => x.equipmentModels.some((m) => a.model.toLowerCase().includes(m.toLowerCase())));
  return (
    <div className="stack">
      {p.assets.length === 0 && <div className="card empty">No equipment on file for this site. Add it at wrap-up.</div>}
      {p.assets.map((a) => {
        const al = alertFor(a);
        return (
          <div key={a.assetNumber} className="card">
            <div className="asset">
              <div className="ico"><IconTank size={26} /></div>
              <div>
                <h3>{a.description}</h3>
                <div className="small muted">{a.model} · S/N {a.serial}</div>
              </div>
            </div>
            <div className="row between" style={{ marginTop: 12 }}>
              <div><div className="age">{a.age} yrs</div><div className="tiny muted">installed {a.installed}</div></div>
              <dl className="kv small" style={{ fontSize: 12.5 }}>
                <dt>Location</dt><dd>{a.location}</dd>
                <dt>Warranty</dt><dd>{a.warranty}</dd>
                {a.fuel && (<><dt>Fuel</dt><dd>{a.fuel}</dd></>)}
              </dl>
            </div>
            {al && <div style={{ marginTop: 12 }}><AlertCard alert={al} mode={p.mode} compact /></div>}
            <div className="stamps"><Jde tables={['F1201', 'F1217']} /></div>
          </div>
        );
      })}

      <div className="section-title">Service history</div>
      <div className="card">
        {p.history.length === 0 && <div className="empty" style={{ padding: 10 }}>First visit.</div>}
        <table className="lines"><tbody>
          {p.history.map((h) => (
            <tr key={h.doco}><td><div className="strong">{h.description}</div><div className="tiny muted">{h.date} · {h.technician} · SO {h.doco}</div></td><td>{money(h.amount)}</td></tr>
          ))}
        </tbody></table>
        <div className="stamps"><Jde tables={['F4801', 'F42119']} /></div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------- Procedure */

function ProcedureTab(p: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const key = `rr-steps:${p.order.doco}`;

  // Steps are the governed Rich Text list; tapping a step ticks it (state kept per service order on the device).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll('li'));
    const saved: number[] = JSON.parse(localStorage.getItem(key) || '[]');
    items.forEach((li, i) => li.classList.toggle('done', saved.includes(i)));
    setTotal(items.length); setDone(saved.length);
    const onClick = (ev: Event) => {
      const li = (ev.target as HTMLElement).closest('li');
      if (!li) return;
      li.classList.toggle('done');
      const now = items.map((x, i) => (x.classList.contains('done') ? i : -1)).filter((i) => i >= 0);
      localStorage.setItem(key, JSON.stringify(now));
      setDone(now.length);
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [key, p.procedure?.steps]);

  if (!p.procedure) return <div className="card empty">No approved procedure for this service type yet.</div>;
  const pr = p.procedure;
  const stockOf = (code: string) => p.stock.find((s) => s.item === code);
  return (
    <div className="stack">
      <div className="card">
        {pr.image && <img src={pr.image.src} alt={pr.image.alt} style={{ borderRadius: 10, height: 140, width: '100%', objectFit: 'cover', marginBottom: 12 }} />}
        <h3>{pr.headline}</h3>
        <p className="small muted" style={{ marginTop: 4, lineHeight: 1.45 }}>{pr.summary}</p>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          {pr.minutes && <span className="chip">~{pr.minutes} min</span>}
          <span className="chip outline">{done}/{total} steps</span>
        </div>
        <div className="progress" style={{ marginTop: 10 }}><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
        <div className="stamps"><Governed template="Technician Procedure" updated={pr.updated} mode={p.mode} />{pr.image && <ContentHub />}</div>
      </div>
      {pr.safety && <div className="safety"><b>Safety</b><div className="rich" dangerouslySetInnerHTML={{ __html: pr.safety }} /></div>}
      <div className="steps" ref={ref} dangerouslySetInnerHTML={{ __html: pr.steps }} />

      {pr.parts.length > 0 && (
        <>
          <div className="section-title">Parts for this job · on your truck</div>
          <div className="card">
            <table className="lines"><tbody>
              {pr.parts.map((part) => {
                const s = stockOf(part.code);
                return (
                  <tr key={part.code}>
                    <td><div className="strong">{part.name}</div><div className="tiny muted">{part.code}</div></td>
                    <td>{s ? (s.onHand > 0 ? <span className="chip green">{s.onHand} on truck</span> : <span className="chip red">Out · order</span>) : <span className="chip outline">Not stocked</span>}</td>
                  </tr>
                );
              })}
            </tbody></table>
            <div className="stamps"><Governed template="Technician Procedure" updated={pr.updated} mode={p.mode} /><Jde tables={p.stockTables} /></div>
          </div>
        </>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------------------------------------------- Offers */

function OfferCard({ o, recommended, mode }: { o: Offer; recommended?: boolean; mode: 'live' | 'preview' }) {
  const until = o.expires ? new Date(o.expires).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
  return (
    <div className={`card offer ${recommended ? 'recommended' : ''}`}>
      {o.image && <div className="img" style={{ backgroundImage: `url("${o.image.src}")` }}><span className="code">{o.code}</span></div>}
      <div className="body">
        {recommended && <span className="chip red">Recommended for {o.serviceTypes.length ? 'this customer' : 'this job'}</span>}
        <h3 style={{ marginTop: recommended ? 8 : 0 }}>{o.headline}</h3>
        <div className="value">{o.value}</div>
        <div className="rich" style={{ marginTop: 6 }} dangerouslySetInnerHTML={{ __html: o.description }} />
        {o.eligibility && <p className="small" style={{ marginTop: 8 }}><b>Eligibility:</b> {o.eligibility}</p>}
        {o.webPromo && (
          <div className="webpromo">
            {o.webPromo.image ? <img src={o.webPromo.image.src} alt="" /> : <span />}
            <div><b>Same offer as rotorooter.com</b><br />Promo “{o.webPromo.title}” · one item, two channels</div>
          </div>
        )}
        <p className="legal">{o.disclaimer}{until ? ` Expires ${until}.` : ''}</p>
        <div className="stamps"><Governed template="Service Offer" updated={o.updated} mode={mode} />{o.image && <ContentHub />}</div>
      </div>
    </div>
  );
}

function Offers(p: Props & { interests: ClientInterest[] }) {
  const [sel, setSel] = useState<string[]>([]);
  const total = useMemo(() => p.prices.filter((x) => sel.includes(x.item)).reduce((s, x) => s + x.price, 0), [sel, p.prices]);
  const all = [...p.offers.recommended, ...p.offers.forService];
  return (
    <div className="stack">
      {all.length === 0 && <div className="card empty">No approved offers for this job.</div>}
      {p.offers.recommended.map((o) => <OfferCard key={o.itemId} o={o} recommended mode={p.mode} />)}
      {p.offers.forService.map((o) => <OfferCard key={o.itemId} o={o} mode={p.mode} />)}

      <div className="section-title">Quote · today's prices</div>
      <div className="card">
        <table className="lines"><tbody>
          {p.prices.map((x) => (
            <tr key={x.item} className={sel.includes(x.item) ? 'sel' : ''} onClick={() => setSel((s) => (s.includes(x.item) ? s.filter((i) => i !== x.item) : [...s, x.item]))} style={{ cursor: 'pointer' }}>
              <td><span style={{ marginRight: 8 }}>{sel.includes(x.item) ? '☑' : '☐'}</span>{x.description}<div className="tiny muted">{x.item}</div></td>
              <td>{money(x.price)}</td>
            </tr>
          ))}
        </tbody></table>
        <div className="total"><span>Estimate</span><span>{money(total)}</span></div>
        {all[0] && sel.length > 0 && <p className="small muted" style={{ marginTop: 6 }}>Offer {all[0].code} ({all[0].value}) is applied at invoicing if eligible.</p>}
        <div className="stamps"><Jde tables={['F4106', 'F4102']} /></div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------------- Wrap-up */

const STEPS = [
  { status: '50', label: 'En route' },
  { status: '60', label: 'On site' },
  { status: '90', label: 'Completed' },
];

function WrapUp(p: Props & { flash: (m: string) => void }) {
  const [status, setStatus] = useState(p.order.status);
  const [busy, setBusy] = useState(false);
  const set = async (s: string, label: string) => {
    setBusy(true);
    try {
      const r = await fetch('/api/jde/RR_UpdateServiceOrder', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ DOCO: p.order.doco, Status: s }) });
      const j = await r.json();
      if (!r.ok || j.error) throw new Error(j.error || r.status);
      setStatus(s);
      p.flash(`JD Edwards updated: ${label}`);
    } catch (e) {
      p.flash(`Could not update JD Edwards (${(e as Error).message})`);
    } finally {
      setBusy(false);
    }
  };
  const links = [
    p.procedure?.customerArticle ? { label: p.procedure.customerArticle.text, href: p.procedure.customerArticle.href, why: 'Aftercare guide for this job' } : null,
    ...[...p.offers.recommended, ...p.offers.forService].filter((o) => o.customerLink).map((o) => ({ label: o.customerLink!.text, href: o.customerLink!.href, why: `About offer ${o.code}` })),
  ].filter((x): x is { label: string; href: string; why: string } => !!x);
  const sms = (l: { label: string; href: string }) =>
    `sms:${p.customer.phone.replace(/[^0-9+]/g, '')}?&body=${encodeURIComponent(`Hi ${p.customer.first}, thanks for choosing Roto-Rooter today. Here's the guide we talked about: ${l.label} ${l.href}`)}`;

  return (
    <div className="stack">
      <div className="section-title">Job status</div>
      <div className="statusbar">
        {STEPS.map((s) => (
          <button key={s.status} className={Number(status) >= Number(s.status) ? 'on' : ''} disabled={busy} onClick={() => set(s.status, s.label)}>
            {Number(status) >= Number(s.status) && <IconCheck size={14} />} {s.label}
          </button>
        ))}
      </div>
      <div className="stamps" style={{ borderTop: 0, marginTop: 0 }}><Jde tables={['F4801', 'F00165']} /></div>

      <div className="section-title">Send to customer · approved content only</div>
      <div className="card">
        {links.length === 0 && <div className="empty" style={{ padding: 10 }}>No customer content linked to this job.</div>}
        {links.map((l) => (
          <div key={l.href} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <div style={{ minWidth: 0 }}><div className="strong">{l.label}</div><div className="tiny muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.why} · {l.href.replace(/^https?:\/\//, '')}</div></div>
            <a className="btn sm" href={sms(l)}><IconSend size={15} /> Text</a>
          </div>
        ))}
        <div className="stamps"><Governed template="Customer links" updated={null} mode={p.mode} /></div>
      </div>
    </div>
  );
}
