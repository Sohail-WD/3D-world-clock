import { describe, expect, it } from 'vitest';
import { utcOffset, zonedTime } from './time';
import { latLonToXYZ, subsolarPoint } from './sun';

describe('zonedTime', () => {
  it('formats 24-hour and 12-hour clocks', () => {
    const midnightUtc = new Date('2026-01-15T00:05:09Z');
    expect(zonedTime(midnightUtc, 'UTC', false)).toEqual({ hh: '00', mm: '05', ss: '09', period: '' });
    expect(zonedTime(midnightUtc, 'UTC', true)).toEqual({ hh: '12', mm: '05', ss: '09', period: 'AM' });
  });

  it('follows the daylight-saving jump in New York', () => {
    // 2026-03-08 02:00 local does not exist: clocks jump from 01:59:59 EST to 03:00:00 EDT.
    expect(zonedTime(new Date('2026-03-08T06:59:59Z'), 'America/New_York', false).hh).toBe('01');
    expect(zonedTime(new Date('2026-03-08T07:00:00Z'), 'America/New_York', false).hh).toBe('03');
  });

  it('handles half- and quarter-hour offsets', () => {
    const t = new Date('2026-06-01T12:00:00Z');
    expect(zonedTime(t, 'Asia/Kolkata', false)).toMatchObject({ hh: '17', mm: '30' });
    expect(zonedTime(t, 'Asia/Kathmandu', false)).toMatchObject({ hh: '17', mm: '45' });
  });
});

describe('utcOffset', () => {
  it('reports summer and winter offsets', () => {
    expect(utcOffset(new Date('2026-07-01T12:00:00Z'), 'America/New_York')).toBe('UTC−4');
    expect(utcOffset(new Date('2026-01-01T12:00:00Z'), 'America/New_York')).toBe('UTC−5');
    expect(utcOffset(new Date('2026-01-01T12:00:00Z'), 'Asia/Kolkata')).toBe('UTC+5:30');
  });
});

describe('subsolarPoint', () => {
  it('sits on the tropics at the solstices', () => {
    expect(subsolarPoint(new Date('2026-06-21T08:24:00Z')).lat).toBeCloseTo(23.44, 1);
    expect(subsolarPoint(new Date('2026-12-21T20:50:00Z')).lat).toBeCloseTo(-23.44, 1);
  });

  it('is near the equator and Greenwich at noon UTC on the March equinox', () => {
    const p = subsolarPoint(new Date('2026-03-20T12:00:00Z'));
    expect(Math.abs(p.lat)).toBeLessThan(0.5);
    expect(Math.abs(p.lon)).toBeLessThan(3); // equation of time shifts it ~1.8° west
  });

  it('moves west 15° per hour', () => {
    const a = subsolarPoint(new Date('2026-05-01T10:00:00Z')).lon;
    const b = subsolarPoint(new Date('2026-05-01T11:00:00Z')).lon;
    expect(a - b).toBeCloseTo(15, 0);
  });
});

describe('latLonToXYZ', () => {
  it('maps lat/lon to unit vectors', () => {
    const [x, y, z] = latLonToXYZ({ lat: 0, lon: 0 });
    expect([x, y, z].map(v => +v.toFixed(6))).toEqual([1, 0, 0]);
    expect(latLonToXYZ({ lat: 90, lon: 0 })[1]).toBeCloseTo(1);
  });
});
