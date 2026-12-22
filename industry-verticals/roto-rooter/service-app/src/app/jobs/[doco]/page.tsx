import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getServiceOrder, getTruckStock } from '@/lib/jde';
import { alertsFor, governedContent, offerById, offersInForce, type Offer } from '@/lib/edge';
import { activityFor } from '@/lib/events';
import { interestsFrom, relTime } from '@/lib/insights';
import TabBar from '@/components/TabBar';
import JobView from '@/components/JobView';
import { IconBack } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function Job({ params }: { params: Promise<{ doco: string }> }) {
  const { doco } = await params;
  const [detail, content, stock] = await Promise.all([getServiceOrder(Number(doco)), governedContent(), getTruckStock()]);
  if (!detail || detail.error || !detail.order) notFound();
  const { order, customer, assets } = detail;

  const events = await activityFor(customer.digitalId);
  const interests = interestsFrom(events, content.talkTracks);
  const jobAlerts = alertsFor(content.alerts, { city: order.site.city, serviceType: order.serviceType, equipmentModels: assets.map((a) => a.model) });
  const procedure = content.procedures.find((p) => p.serviceType === order.serviceType) ?? null;

  // Offers: the ones the customer's interests point to first (governed Talk Track → Recommended Offer), then the ones
  // approved for this service type. Expired offers never show.
  const live = offersInForce(content.offers);
  const recommended: Offer[] = [];
  for (const i of interests) {
    const o = offerById(live, i.track.offerId);
    if (o && !recommended.some((r) => r.itemId === o.itemId)) recommended.push(o);
  }
  const forService = live.filter((o) => o.serviceTypes.includes(order.serviceType) && !recommended.some((r) => r.itemId === o.itemId));

  // The one-paragraph brief, composed from the three sources.
  const now = Date.now();
  const booking = events.find((e) => e.type === 'booking');
  const ageOf = (installed: string) => Math.floor((now - Date.parse(`${installed}-01`)) / (365.25 * 24 * 3600_000));
  const mainAsset = assets[0];
  const equipAlert = jobAlerts.find((a) => a.equipmentModels.length > 0);
  const parts: string[] = [];
  parts.push(`${customer.first} ${booking ? `booked online ${relTime(booking.at, now)}` : `booked via ${order.bookedVia.toLowerCase()}`}: ${order.problem.toLowerCase().replace(/\.$/, '')}.`);
  if (mainAsset) parts.push(`The ${mainAsset.model} on file is ${ageOf(mainAsset.installed)} years old${equipAlert ? ' and under an open safety notice' : ''}.`);
  if (interests.length) parts.push(`Online, ${customer.first} has been looking into ${interests.slice(0, 2).map((i) => i.track.topic.toLowerCase()).join(' and ')}.`);
  else if (customer.kind === 'Commercial') parts.push(`${customer.membership ?? 'Commercial account'}, ${customer.creditStatus.toLowerCase()}.`);
  const lead = parts.join(' ');

  return (
    <>
      <main className="screen">
        <header className="topbar" style={{ paddingBottom: 4 }}>
          <Link href="/today" className="back"><IconBack /> Today</Link>
        </header>
        <JobView
          order={order}
          customer={customer}
          assets={assets.map((a) => ({ ...a, age: ageOf(a.installed) }))}
          history={detail.history}
          prices={detail.prices}
          jdeTables={detail.tables}
          stock={stock.items}
          stockTables={stock.tables}
          lead={lead}
          alerts={jobAlerts}
          interests={interests.map((i) => ({
            topic: i.track.topic, insight: i.track.insight, opening: i.track.opening, points: i.track.points, avoid: i.track.avoid,
            strength: i.strength, score: i.score, evidenceIds: i.evidence.map((e) => e.id), updated: i.track.updated, offerId: i.track.offerId,
          }))}
          events={events}
          procedure={procedure}
          offers={{ recommended, forService }}
          mode={content.mode}
          contentError={content.error ?? null}
        />
      </main>
      <TabBar alertCount={alertsFor(content.alerts).length} />
    </>
  );
}
