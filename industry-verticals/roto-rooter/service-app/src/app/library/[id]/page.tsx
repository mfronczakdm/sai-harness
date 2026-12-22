import Link from 'next/link';
import { notFound } from 'next/navigation';
import { alertsFor, governedContent, normId } from '@/lib/edge';
import TabBar from '@/components/TabBar';
import { ContentHub, Governed } from '@/components/Sources';
import { IconBack } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function ProcedurePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = await governedContent();
  const p = content.procedures.find((x) => normId(x.itemId) === normId(id));
  if (!p) notFound();
  return (
    <>
      <main className="screen">
        <header className="topbar">
          <Link href="/library" className="back"><IconBack /> Library</Link>
          <h1>{p.headline}</h1>
          <div className="sub">{p.minutes ? `About ${p.minutes} min · ` : ''}{p.serviceType}</div>
        </header>
        <div className="pad stack" style={{ paddingBottom: 16 }}>
          {p.image && <img src={p.image.src} alt={p.image.alt} style={{ borderRadius: 14, height: 170, width: '100%', objectFit: 'cover' }} />}
          <p className="rich">{p.summary}</p>
          {p.safety && <div className="safety"><b>Safety</b><div className="rich" dangerouslySetInnerHTML={{ __html: p.safety }} /></div>}
          <div className="card"><div className="rich" dangerouslySetInnerHTML={{ __html: p.steps }} /></div>
          {p.parts.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>Parts</h3>
              <table className="lines"><tbody>{p.parts.map((x) => <tr key={x.code}><td>{x.name}</td><td className="muted">{x.code}</td></tr>)}</tbody></table>
            </div>
          )}
          {p.customerArticle && <a className="btn ghost block" href={p.customerArticle.href} target="_blank" rel="noreferrer">Customer guide: {p.customerArticle.text}</a>}
          <div className="stamps"><Governed template="Technician Procedure" updated={p.updated} mode={content.mode} />{p.image && <ContentHub />}</div>
        </div>
      </main>
      <TabBar alertCount={alertsFor(content.alerts).length} />
    </>
  );
}
