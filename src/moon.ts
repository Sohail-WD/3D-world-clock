// The Moon's position, phase, and rise/set times.
// Position uses the largest terms of the ELP-2000 series as given in Meeus,
// "Astronomical Algorithms" ch. 47: about 0.1° in longitude, far below one pixel on the
// globe, and rise/set times within a few minutes.

import { daysSinceJ2000, gmst, obliquity, RAD, sunPosition, type Equatorial } from './sun';

const sin = (deg: number) => Math.sin(deg * RAD);
const cos = (deg: number) => Math.cos(deg * RAD);

export function moonPosition(date: Date): Equatorial & { eclLon: number; eclLat: number } {
  const d = daysSinceJ2000(date);
  const T = d / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T; // mean longitude
  const D = 297.8501921 + 445267.1114034 * T;   // mean elongation from the Sun
  const M = 357.5291092 + 35999.0502909 * T;    // Sun's mean anomaly
  const Mp = 134.9633964 + 477198.8675055 * T;  // Moon's mean anomaly
  const F = 93.272095 + 483202.0175233 * T;     // argument of latitude

  const lon = Lp + 6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D)
    + 0.213618 * sin(2 * Mp) - 0.185116 * sin(M) - 0.114332 * sin(2 * F)
    + 0.058793 * sin(2 * D - 2 * Mp) + 0.057066 * sin(2 * D - M - Mp) + 0.053322 * sin(2 * D + Mp)
    + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - Mp) - 0.03472 * sin(D) - 0.030383 * sin(M + Mp);
  const lat = 5.128122 * sin(F) + 0.280602 * sin(Mp + F) + 0.277693 * sin(Mp - F)
    + 0.173237 * sin(2 * D - F) + 0.055413 * sin(2 * D - Mp + F) + 0.046271 * sin(2 * D - Mp - F);
  const dist = 385000.56 - 20905.355 * cos(Mp) - 3699.111 * cos(2 * D - Mp) - 2955.968 * cos(2 * D)
    - 569.925 * cos(2 * Mp) + 246.158 * cos(2 * D - 2 * Mp) - 204.586 * cos(2 * D - M)
    - 170.733 * cos(2 * D + Mp) - 152.138 * cos(2 * D - M - Mp) - 129.62 * cos(M - Mp)
    + 108.743 * cos(D) + 104.755 * cos(M + Mp);

  // Ecliptic → equatorial
  const e = obliquity(d), l = lon * RAD, b = lat * RAD;
  return {
    eclLon: ((lon % 360) + 360) % 360,
    eclLat: lat,
    ra: Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / RAD,
    dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / RAD,
    dist,
  };
}

/** Angle between two bodies on the sky, in degrees. */
export function separation(a: Equatorial, b: Equatorial): number {
  const c = sin(a.dec) * sin(b.dec) + cos(a.dec) * cos(b.dec) * cos(a.ra - b.ra);
  return Math.acos(Math.min(1, Math.max(-1, c))) / RAD;
}

export interface MoonPhase { fraction: number; waxing: boolean; name: string }

export function moonPhase(date: Date): MoonPhase {
  const s = sunPosition(date), m = moonPosition(date);
  const psi = separation(s, m) * RAD;                                   // geocentric elongation
  const i = Math.atan2(s.dist * Math.sin(psi), m.dist - s.dist * Math.cos(psi)); // Sun–Moon–Earth angle
  const fraction = (1 + Math.cos(i)) / 2;
  const waxing = ((((m.eclLon - s.eclLon) % 360) + 360) % 360) < 180; // Moon east of the Sun
  const name = fraction < 0.03 ? 'New moon'
    : fraction > 0.97 ? 'Full moon'
    : Math.abs(fraction - 0.5) < 0.05 ? (waxing ? 'First quarter' : 'Last quarter')
    : `${waxing ? 'Waxing' : 'Waning'} ${fraction < 0.5 ? 'crescent' : 'gibbous'}`;
  return { fraction, waxing, name };
}

/** Geocentric altitude (deg) of the Moon seen from lat/lon. */
export function moonAltitude(date: Date, lat: number, lon: number): number {
  const m = moonPosition(date);
  const H = gmst(date) + lon - m.ra;
  return Math.asin(sin(lat) * sin(m.dec) + cos(lat) * cos(m.dec) * cos(H)) / RAD;
}

// Altitude of the Moon's centre at rise/set: refraction and semi-diameter lower it,
// parallax (the Moon is close) raises it. Meeus 15: h0 = 0.7275π − 0°34′.
const riseAltitude = (date: Date) => 0.7275 * Math.asin(6378.14 / moonPosition(date).dist) / RAD - 0.5667;

/** Moonrise and moonset within the 24 hours after `start` (either may be missing). */
export function moonRiseSet(start: Date, lat: number, lon: number): { rise?: Date; set?: Date } {
  const STEP = 10 * 60_000;
  const f = (t: number) => moonAltitude(new Date(t), lat, lon) - riseAltitude(new Date(t));
  const out: { rise?: Date; set?: Date } = {};
  let t0 = start.getTime(), f0 = f(t0);
  for (let t1 = t0 + STEP; t1 <= start.getTime() + 86_400_000; t1 += STEP) {
    const f1 = f(t1);
    if (Math.sign(f0) !== Math.sign(f1)) {
      // Linear interpolation inside a 10-minute step is accurate to well under a minute.
      const at = new Date(t0 + (t1 - t0) * (f0 / (f0 - f1)));
      if (f1 > 0) out.rise ??= at; else out.set ??= at;
    }
    t0 = t1; f0 = f1;
  }
  return out;
}
