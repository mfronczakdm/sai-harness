import TabBar from '@/components/TabBar';
import AskFlo from '@/components/AskFlo';
import { alertsFor, governedContent } from '@/lib/edge';

export const dynamic = 'force-dynamic';

export default async function FloPage() {
  const content = await governedContent();
  return (
    <>
      <main className="screen">
        <header className="topbar">
          <h1>Ask FLO</h1>
          <div className="sub">Answers only from approved, published Roto-Rooter content</div>
        </header>
        <div className="pad"><AskFlo /></div>
      </main>
      <TabBar alertCount={alertsFor(content.alerts).length} />
    </>
  );
}
