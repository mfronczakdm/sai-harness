import Link from 'next/link';
import { getSchedule, getTruckStock } from '@/lib/jde';
import { governedContent, alertsFor } from '@/lib/edge';
import { activityFor } from '@/lib/events';
import TabBar from '@/components/TabBar';
import { AckBanner, AlertCard } from '@/components/Alerts';
import { Jde, Governed } from '@/components/Sources';
import { IconTruck } from '@/components/Icons';

export const dynamic = 'force-dynamic';

const SERVICE_LABEL: Record<string, string> = {
  'water-heater': 'Water heater', 'drain-cleaning': 'Drain cleaning', commercial: 'Grease trap', 'sump-pump': 'Sump pump', 'frozen-pipes': 'Frozen pipes',
};

function RouteMap({ stops }: { stops: { lat: number; lng: number; seq: number }[] }) {
  const lats = stops.map((s) => s.lat), lngs = stops.map((s) => s.lng);
  const [minLa, maxLa, minLo, maxLo] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const pt = (s: { lat: number; lng: number }) => ({
    x: 30 + ((s.lng - minLo) / (maxLo - minLo || 1)) * 340,
    y: 20 + (1 - (s.lat - minLa) / (maxLa - minLa || 1)) * 88,
  });
  const pts = stops.map((s) => ({ ...pt(s), seq: s.seq }));
  return (
    <div className="map" aria-label="Route map">
      <svg viewBox="0 0 400 128" preserveAspectRatio="none">
        <path d="M0 96 C80 80 120 110 200 92 S330 70 400 84" stroke="#b9cbe0" strokeWidth="14" fill="none" />
        <path d="M60 0 L90 128 M250 0 L230 128 M0 40 L400 52" stroke="#fff" strokeWidth="5" opacity=".8" />
        <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#2a1768" strokeWidth="3" strokeDasharray="6 5" />
        {pts.map((p) => (
          <g key={p.seq}>
            <circle cx={p.x} cy={p.y} r="11" fill={p.seq === 1 ? '#da291c' : '#2a1768'} stroke="#fff" strokeWidth="2.5" />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{p.seq}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default async function Today() {
  const [schedule, content, stock] = await Promise.all([getSchedule(), governedContent(), getTruckStock()]);
  const branchAlerts = alertsFor(content.alerts, { city: 'Cincinnati' }).filter((a) => a.equipmentModels.length === 0);
  const inForce = alertsFor(content.alerts);
  const orders = [...schedule.orders].sort((a, b) => a.sequence - b.sequence);
  const activityCounts = await Promise.all(orders.map(async (o) => (await activityFor(o.customer?.digitalId ?? null)).length));
  const current = orders.find((o) => o.status !== '90') ?? orders[0];
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });
  const lowStock = stock.items.filter((i) => i.onHand === 0).length;

  return (
    <>
      <main className="screen">
        <header className="topbar">
          <div className="topbar-row">
            <div>
              <div className="brandmark"><span className="dot" /> Roto-Rooter Field</div>
              <h1 style={{ marginTop: 6 }}>Good morning, {schedule.technician.first}</h1>
              <div className="sub">{date} · {orders.length} jobs · {schedule.technician.truck}</div>
            </div>
            <div className="avatar">MR</div>
          </div>
        </header>

        <AckBanner alerts={inForce} />

        <div className="pad">
          {content.error && <div className="err">Governed content is unavailable ({content.error}). Jobs still load from JD Edwards.</div>}

          <RouteMap stops={orders.map((o) => ({ lat: o.site.lat, lng: o.site.lng, seq: o.sequence }))} />

          <div className="section-title">Your route</div>
          <div className="stack">
            {orders.map((o, i) => (
              <Link key={o.doco} href={`/jobs/${o.doco}`} className={`card job ${o.doco === current.doco ? 'current' : ''}`}>
                <div className="seq">{o.sequence}</div>
                <div>
                  <div className="row between">
                    <span className="small strong" style={{ color: 'var(--navy)' }}>{o.window}</span>
                    <span className={`chip ${o.status === '60' ? 'green' : o.status === '50' ? 'blue' : 'outline'}`}>{o.statusText}</span>
                  </div>
                  <h3 style={{ marginTop: 4 }}>{o.customer?.name}</h3>
                  <div className="addr">{o.site.line1}, {o.site.city} {o.site.zip}</div>
                  <div className="row wrap" style={{ marginTop: 8, gap: 6 }}>
                    <span className="chip">{SERVICE_LABEL[o.serviceType] ?? o.serviceType}</span>
                    {o.customer?.kind === 'Commercial' && <span className="chip dark">Commercial</span>}
                    {o.customer?.membership && <span className="chip green">{o.customer.membership}</span>}
                    {activityCounts[i] > 0 && <span className="chip red">Brief ready · {activityCounts[i]} signals</span>}
                  </div>
                  <p className="problem">{o.problem}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="stamps" style={{ borderTop: 0 }}><Jde tables={schedule.tables} /></div>

          <div className="section-title">Branch alerts · Cincinnati</div>
          <div className="stack">
            {branchAlerts.length === 0 && <div className="card empty">No alerts in force.</div>}
            {branchAlerts.map((a) => <AlertCard key={a.itemId} alert={a} mode={content.mode} compact />)}
          </div>

          <div className="section-title">Truck</div>
          <Link href="/library#stock" className="card row between">
            <span className="row"><IconTruck /> <span><span className="strong">{stock.branchPlant}</span><br /><span className="small muted">{stock.items.length} stocked parts</span></span></span>
            {lowStock > 0 ? <span className="chip red">{lowStock} out of stock</span> : <span className="chip green">Stocked</span>}
          </Link>
          <div className="stamps" style={{ borderTop: 0, paddingBottom: 12 }}>
            <Governed template="Field Alerts" updated={null} mode={content.mode} />
          </div>
        </div>
      </main>
      <TabBar alertCount={inForce.length} />
    </>
  );
}
