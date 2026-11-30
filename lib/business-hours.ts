export type BusinessHours = { days: string; open: string; close: string };
export const DEFAULT_HOURS: BusinessHours = { days: 'Mon–Sat', open: '07:00', close: '19:00' };
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ABBR = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export async function getBusinessHours(): Promise<BusinessHours> { return DEFAULT_HOURS; }
export const hoursRange = (h: BusinessHours) => `${h.open}–${h.close}`;
export const hoursLabel = (h: BusinessHours) => `${h.days} ${hoursRange(h)}`;
export function hoursDayNames(days: string): string[] {
  const s = days.toLowerCase();
  if (/every|daily|7/.test(s)) return DAY_NAMES;
  const range = s.match(/(mon|tue|wed|thu|fri|sat|sun)\w*\s*[-–—]\s*(mon|tue|wed|thu|fri|sat|sun)/);
  if (range) { const a = ABBR.indexOf(range[1]); const b = ABBR.indexOf(range[2]); return a <= b ? DAY_NAMES.slice(a, b + 1) : [...DAY_NAMES.slice(a), ...DAY_NAMES.slice(0, b + 1)]; }
  const list = DAY_NAMES.filter((_, i) => s.includes(ABBR[i]));
  return list.length ? list : DAY_NAMES.slice(0, 6);
}
