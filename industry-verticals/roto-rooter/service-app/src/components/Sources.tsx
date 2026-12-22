// "Where this came from" stamps: the point of the demo is that every block is traceable to its system of record.

export function Governed({ template, updated, mode }: { template: string; updated: string | null; mode?: 'live' | 'preview' }) {
  const when = updated
    ? new Date(updated).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })
    : null;
  return (
    <span className="source sc" title="Governed content: authored, approved and published in SitecoreAI, delivered by Experience Edge">
      <span className="logo">SC</span>
      SitecoreAI · {template}{when ? ` · updated ${when}` : ''}{mode === 'preview' ? ' · PREVIEW' : ' · published'}
    </span>
  );
}

export function Jde({ tables }: { tables: string[] }) {
  return (
    <span className="source jde" title="JD Edwards EnterpriseOne via AIS Orchestrator">
      <span className="logo">JD</span>
      JD Edwards · {tables.join(' · ')}
    </span>
  );
}

export function ContentHub() {
  return (
    <span className="source ch" title="Media delivered from Content Hub public links">
      <span className="logo">CH</span>
      Content Hub
    </span>
  );
}

export function Activity() {
  return (
    <span className="source cx" title="Customer activity with SitecoreAI experiences: website pages, FLO assistant, offers">
      <span className="logo">CX</span>
      Digital activity · rotorooter.com + FLO
    </span>
  );
}
