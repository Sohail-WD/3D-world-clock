// Time-zone formatting built on Intl, which carries the IANA tz database,
// so daylight-saving changes and :30/:45 offsets come out right without a library.

export interface ZonedTime { hh: string; mm: string; ss: string; period: string }

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, make: () => Intl.DateTimeFormat) {
  let f = cache.get(key);
  if (!f) cache.set(key, (f = make()));
  return f;
}

export function zonedTime(date: Date, timeZone: string, hour12: boolean): ZonedTime {
  const f = fmt(`t|${timeZone}|${hour12}`, () => new Intl.DateTimeFormat('en-US', {
    timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: hour12 ? 'h12' : 'h23',
  }));
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { hh: p.hour.padStart(2, '0'), mm: p.minute, ss: p.second, period: hour12 ? p.dayPeriod ?? '' : '' };
}

// "UTC+5:30", "UTC−4", "UTC"
export function utcOffset(date: Date, timeZone: string): string {
  const f = fmt(`o|${timeZone}`, () => new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }));
  const name = f.formatToParts(date).find(x => x.type === 'timeZoneName')?.value ?? 'GMT';
  return name.replace('GMT', 'UTC').replace('-', '−');
}

export function dateLabel(date: Date, timeZone: string): string {
  return fmt(`d|${timeZone}`, () => new Intl.DateTimeFormat(undefined, {
    timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })).format(date);
}

// "9:41 PM" or "21:41"
export function shortTime(date: Date, timeZone: string, hour12: boolean): string {
  return fmt(`s|${timeZone}|${hour12}`, () => new Intl.DateTimeFormat('en-US', {
    timeZone, hour: hour12 ? 'numeric' : '2-digit', minute: '2-digit', hourCycle: hour12 ? 'h12' : 'h23',
  })).format(date);
}

export const localZone =() => Intl.DateTimeFormat().resolvedOptions().timeZone;
