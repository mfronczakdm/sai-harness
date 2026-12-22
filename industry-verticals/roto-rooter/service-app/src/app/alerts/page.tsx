import { alertsFor, governedContent } from '@/lib/edge';
import TabBar from '@/components/TabBar';
import { AlertCard } from '@/components/Alerts';

export const dynamic = 'force-dynamic';

export default async function AlertsPage() {
  const content = await governedContent();
  const alerts = alertsFor(content.alerts);
  const at = new Date(content.fetchedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  return (
    <>
      <main className="screen">
        <header className="topbar">
          <h1>Field alerts</h1>
          <div className="sub">{alerts.length} in force · approved and published in SitecoreAI · checked {at}</div>
        </header>
        <div className="pad stack">
          {content.error && <div className="err">Alerts are unavailable ({content.error}).</div>}
          {!content.error && alerts.length === 0 && <div className="card empty">No alerts in force. You're good to go.</div>}
          {alerts.map((a) => <AlertCard key={a.itemId} alert={a} mode={content.mode} />)}
          <p className="tiny muted" style={{ textAlign: 'center', padding: '6px 10px 16px' }}>
            Only published alerts reach this app. An alert that is edited and republished must be acknowledged again.
          </p>
        </div>
      </main>
      <TabBar alertCount={alerts.length} />
    </>
  );
}
