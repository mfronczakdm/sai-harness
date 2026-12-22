import type { ActivityEvent } from './events';
import type { TalkTrack } from './edge';

/**
 * Likely interests: which governed Talk Tracks the customer's activity points to. The matching rules (Signal Paths,
 * Signal Keywords) are CONTENT in SitecoreAI, so marketing changes what the technician hears without a code release.
 */
export type Interest = { track: TalkTrack; score: number; evidence: ActivityEvent[]; strength: 'Strong' | 'Moderate' | 'Light' };

const WEIGHT: Record<ActivityEvent['type'], number> = {
  booking: 3, flo_question: 3, offer_click: 2, link_click: 2, search: 2, page_view: 1,
};

export function interestsFrom(events: ActivityEvent[], tracks: TalkTrack[]): Interest[] {
  const out: Interest[] = [];
  for (const track of tracks) {
    const evidence: ActivityEvent[] = [];
    let score = 0;
    for (const ev of events) {
      const path = (ev.path || '').toLowerCase();
      const text = `${ev.title || ''} ${ev.text || ''}`.toLowerCase();
      const byPath = track.signalPaths.some((p) => p && path.includes(p));
      const byWord = track.signalKeywords.some((k) => k && text.includes(k));
      if (byPath || byWord) {
        evidence.push(ev);
        score += WEIGHT[ev.type] * (byPath && byWord ? 1.5 : 1);
      }
    }
    if (score > 0) out.push({ track, score, evidence, strength: score >= 6 ? 'Strong' : score >= 3 ? 'Moderate' : 'Light' });
  }
  return out.sort((a, b) => b.score - a.score);
}

export function describe(ev: ActivityEvent): string {
  switch (ev.type) {
    case 'page_view': return `Viewed ${ev.title || ev.path}`;
    case 'flo_question': return `Asked FLO: “${ev.text}”`;
    case 'offer_click': return `Clicked offer: ${ev.title || ev.text}`;
    case 'link_click': return `Opened ${ev.title || ev.path}`;
    case 'booking': return ev.title || 'Booked online';
    case 'search': return `Searched “${ev.text}”`;
  }
}

export function relTime(iso: string, now = Date.now()): string {
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
