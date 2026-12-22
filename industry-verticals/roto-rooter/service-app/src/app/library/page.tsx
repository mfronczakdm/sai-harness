import Link from 'next/link';
import { alertsFor, governedContent, offersInForce } from '@/lib/edge';
import { getTruckStock } from '@/lib/jde';
import TabBar from '@/components/TabBar';
import { Governed, Jde } from '@/components/Sources';

export const dynamic = 'force-dynamic';

export default async function Library() {
  const [content, stock] = await Promise.all([governedContent(), getTruckStock()]);
  const offers = offersInForce(content.offers);
  return (
    <>
      <main className="screen">
        <header className="topbar">
          <h1>Library</h1>
          <div className="sub">Approved procedures, offers and your truck stock</div>
        </header>
        <div className="pad">
          {content.error && <div className="err">Governed content is unavailable ({content.error}).</div>}

          <div className="section-title">Procedures</div>
          <div className="stack">
            {content.procedures.map((p) => (
              <Link key={p.itemId} href={`/library/${p.itemId}`} className="card row" style={{ gap: 12 }}>
                {p.image ? <img src={p.image.src} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10, flex: 'none' }} /> : <div className="seq" style={{ width: 64, height: 64, borderRadius: 10, background: 'var(--info-bg)', flex: 'none' }} />}
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 15 }}>{p.headline}</h3>
                  <div className="small muted" style={{ marginTop: 2 }}>{p.summary}</div>
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>{p.minutes && <span className="chip">~{p.minutes} min</span>}<span className="chip outline">{p.serviceType}</span></div>
                </div>
              </Link>
            ))}
          </div>

          <div className="section-title">Offers in force · {offers.length}</div>
          <div className="card">
            {offers.map((o) => (
              <div key={o.itemId} className="row between" style={{ padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
                <div><div className="strong">{o.headline}</div><div className="tiny muted">{o.code} · {o.value}{o.expires ? ` · until ${o.expires.slice(0, 10)}` : ''}</div></div>
                {o.webPromo && <span className="chip">Also on web</span>}
              </div>
            ))}
            <div className="stamps"><Governed template="Service Offers" updated={null} mode={content.mode} /></div>
          </div>

          <div className="section-title" id="stock">Truck stock · {stock.branchPlant}</div>
          <div className="card" style={{ marginBottom: 14 }}>
            <table className="lines"><tbody>
              {stock.items.map((s) => (
                <tr key={s.item}><td><div className="strong">{s.description}</div><div className="tiny muted">{s.item}</div></td><td>{s.onHand > 0 ? s.onHand : <span className="chip red">0</span>}</td></tr>
              ))}
            </tbody></table>
            <div className="stamps"><Jde tables={stock.tables} /></div>
          </div>
        </div>
      </main>
      <TabBar alertCount={alertsFor(content.alerts).length} />
    </>
  );
}
