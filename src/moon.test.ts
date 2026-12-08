import { describe, expect, it } from 'vitest';
import { moonAltitude, moonPhase, moonPosition, moonRiseSet, separation } from './moon';
import { sunPosition } from './sun';

describe('moonPosition', () => {
  it('lines up with the Sun during the 8 April 2024 total solar eclipse', () => {
    const t = new Date('2024-04-08T18:17:00Z'); // greatest eclipse, gamma 0.34
    // Geocentric separation at greatest eclipse is about gamma × lunar parallax ≈ 0.33°.
    expect(separation(sunPosition(t), moonPosition(t))).toBeLessThan(0.6);
  });

  it('stays between perigee and apogee distances over a month', () => {
    for (let day = 0; day < 30; day++) {
      const km = moonPosition(new Date(Date.UTC(2026, 0, 1 + day))).dist;
      expect(km).toBeGreaterThan(356_000);
      expect(km).toBeLessThan(407_000);
    }
  });
});

describe('moonPhase', () => {
  it('is new at the eclipse', () => {
    const p = moonPhase(new Date('2024-04-08T18:21:00Z'));
    expect(p.fraction).toBeLessThan(0.01);
    expect(p.name).toBe('New moon');
  });

  it('is half lit and waxing at first quarter', () => {
    const p = moonPhase(new Date('2024-04-15T19:13:00Z'));
    expect(p.fraction).toBeCloseTo(0.5, 1);
    expect(p).toMatchObject({ waxing: true, name: 'First quarter' });
  });

  it('is full on 23 April 2024', () => {
    const p = moonPhase(new Date('2024-04-23T23:49:00Z'));
    expect(p.fraction).toBeGreaterThan(0.995);
    expect(p.name).toBe('Full moon');
  });

  it('wanes after full', () => {
    expect(moonPhase(new Date('2024-04-27T00:00:00Z'))).toMatchObject({ waxing: false, name: 'Waning gibbous' });
  });
});

describe('moonRiseSet', () => {
  it('rises around sunset on the day of a full moon (London)', () => {
    const { rise } = moonRiseSet(new Date('2024-04-23T00:00:00Z'), 51.51, -0.13);
    expect(rise).toBeDefined();
    const h = rise!.getUTCHours() + rise!.getUTCMinutes() / 60;
    expect(h).toBeGreaterThan(17.5); // sunset that evening was ~19:10 UTC
    expect(h).toBeLessThan(20.5);
  });

  it('returns times where the Moon is actually on the horizon', () => {
    const { rise, set } = moonRiseSet(new Date('2026-12-08T00:00:00Z'), 12.97, 77.59);
    for (const t of [rise, set]) {
      expect(t).toBeDefined();
      expect(Math.abs(moonAltitude(t!, 12.97, 77.59))).toBeLessThan(1);
    }
  });
});
