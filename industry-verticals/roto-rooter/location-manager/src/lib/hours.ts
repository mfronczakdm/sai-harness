/**
 * The Hours field is plain text, one line per day or day range, which the website reads to show "Open now":
 *   Mon-Fri 7:00-17:00
 *   Sat 8:00-12:00
 *   Sun Closed
 * A day with no line is closed. The editor shows a week grid and writes the text back in the same format.
 */
export const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export type DayHours = { open: boolean; from: string; to: string }; // from/to as "HH:MM" (input type=time)
export type Week = DayHours[]; // Monday first

const pad = (h: string, m?: string) => `${h.padStart(2, '0')}:${(m || '00').padStart(2, '0')}`;
const closed = (): DayHours => ({ open: false, from: '08:00', to: '17:00' });

/** The week, or null when a line cannot be read (the editor then falls back to plain text). */
export function parseHours(text: string): Week | null {
  const week: Week = DAY_KEYS.map(closed);
  const lines = String(text || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines) {
    const m = line.toLowerCase().match(/^([a-z]{3})[a-z]*\.?\s*(?:-\s*([a-z]{3})[a-z]*\.?)?\s+(.+)$/);
    if (!m) return null;
    const from = DAY_KEYS.indexOf(m[1]);
    const to = m[2] ? DAY_KEYS.indexOf(m[2]) : from;
    if (from < 0 || to < 0) return null;
    const days: number[] = [];
    for (let d = from; ; d = (d + 1) % 7) {
      days.push(d);
      if (d === to) break;
    }
    const rest = m[3].trim();
    if (/^closed$/.test(rest)) {
      for (const d of days) week[d] = closed();
      continue;
    }
    const t = rest.match(/^(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?$/);
    if (!t) return null;
    for (const d of days) week[d] = { open: true, from: pad(t[1], t[2]), to: pad(t[3], t[4]) };
  }
  return week;
}

const short = (hhmm: string) => {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}:${m}`;
};

const same = (a: DayHours, b: DayHours) => a.open === b.open && (!a.open || (a.from === b.from && a.to === b.to));

export function formatHours(week: Week): string {
  const out: string[] = [];
  let start = 0;
  for (let d = 1; d <= 7; d++) {
    if (d < 7 && same(week[d], week[start])) continue;
    const label = start === d - 1 ? SHORT[start] : `${SHORT[start]}-${SHORT[d - 1]}`;
    const day = week[start];
    out.push(`${label} ${day.open ? `${short(day.from)}-${short(day.to)}` : 'Closed'}`);
    start = d;
  }
  return out.join('\n');
}

/** "7:00 AM" from "07:00". */
export function displayTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}
