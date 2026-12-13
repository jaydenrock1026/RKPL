export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD (not UTC). */
export function isoDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(s: string, n: number) {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export const today = () => isoDate();
export const todayDay = () => DAYS[new Date().getDay()];

export function prettyDate(s: string | null | undefined) {
  if (!s) return '';
  return parseDate(s.slice(0, 10)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function prettyDateTime(s: string | null | undefined) {
  if (!s) return '';
  return new Date(s).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function daysUntil(s: string) {
  const ms = parseDate(s).getTime() - parseDate(today()).getTime();
  return Math.round(ms / 86400000);
}

export function relative(s: string) {
  const diff = (Date.now() - new Date(s).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/** Sections that apply today: tagged with today's day, else (if none are day-tagged) all of them. */
export function sectionsForToday<T extends { day: string }>(sections: T[]) {
  const day = todayDay();
  const tagged = sections.some((s) => s.day && s.day !== 'Any');
  return sections
    .map((s, index) => ({ s, index }))
    .filter(({ s }) => (tagged ? s.day === day || s.day === 'Any' || !s.day : true));
}
