// Where on Earth the Sun is directly overhead (the subsolar point) at a given instant.
// Low-precision solar ephemeris from the Astronomical Almanac: good to ~0.01° for
// declination and well under 1° for longitude between 1950 and 2050.

const RAD = Math.PI / 180;

export interface LatLon { lat: number; lon: number }

const wrap180 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export function subsolarPoint(date: Date): LatLon {
  const d = date.getTime() / 86_400_000 + 2440587.5 - 2451545.0; // days since J2000.0
  const g = (357.529 + 0.98560028 * d) * RAD;        // mean anomaly
  const q = 280.459 + 0.98564736 * d;                 // mean longitude (deg)
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; // ecliptic longitude
  const e = (23.439 - 0.00000036 * d) * RAD;          // obliquity of the ecliptic

  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD; // right ascension (deg)
  const dec = Math.asin(Math.sin(e) * Math.sin(L)) / RAD;              // declination (deg)
  const gmst = (18.697374558 + 24.06570982441908 * d) * 15;           // sidereal time (deg)

  return { lat: dec, lon: wrap180(ra - gmst) };
}

// Unit vector for a lat/lon, matching three.js SphereGeometry's equirectangular UVs
// (texture u=0 at lon -180°, so lon 0° faces +X and the north pole is +Y).
export function latLonToXYZ({ lat, lon }: LatLon): [number, number, number] {
  const phi = (lon + 180) * RAD;
  const theta = (90 - lat) * RAD;
  return [-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)];
}

export function formatLatLon({ lat, lon }: LatLon): string {
  const f = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(1)}°${v >= 0 ? pos : neg}`;
  return `${f(lat, 'N', 'S')}, ${f(lon, 'E', 'W')}`;
}
