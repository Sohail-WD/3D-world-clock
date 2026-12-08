# World Clock

A 3D world clock: a split-flap clock floats above a globe whose day and night sides follow the **real position of the Sun**, while the **Moon orbits in its true direction and phase**, all computed live in the browser. Pick a city and the camera flies there while the clock flips to its local time and shows that day's moonrise and moonset.

**Live demo: https://sohail-wd.github.io/3D-world-clock/**

<!-- Add a screen recording here: docs/demo.gif -->

## Features

- **Live day/night terminator.** The point on Earth where the Sun is directly overhead is calculated from the current time with a solar ephemeris, then fed to a GLSL shader that lights the globe, adds a twilight glow along the terminator and a sun glint on the oceans.
- **The real Moon.** Its position comes from the main terms of the ELP-2000 lunar theory (Meeus, *Astronomical Algorithms* ch. 47). It is lit by the Sun, so its phase on screen is the true phase; it stays tidally locked with its near side to Earth; its orbit is drawn from a month of computed positions; and a marker shows where on Earth it is directly overhead. Its night side glows with earthshine that is strongest near new moon, when Earth seen from the Moon is nearly full.
- **Moon phase, moonrise and moonset.** Phase name and percentage lit, a phase icon, and rise/set times for the selected city, found by scanning the Moon's altitude through the day against the standard horizon altitude (refraction, semi-diameter and lunar parallax).
- **Correct time zones.** Times come from the IANA time-zone database built into `Intl`, so daylight-saving changes and offsets like UTC+5:30 (India) and UTC+5:45 (Nepal) are right with no time library.
- **Split-flap clock** written in plain CSS 3D transforms: each digit is four half-panels and one hinged flap.
- **Interactive globe.** Drag to rotate, scroll to zoom, click a city label or pick one from the list. The selection is kept in the URL (`#tokyo`), so links are shareable.
- **No image assets.** The Earth texture is drawn at start-up from Natural Earth coastline data onto a 4096×2048 canvas.
- Keyboard-accessible city list, 12/24-hour switch (remembered), full-screen mode, respects `prefers-reduced-motion`, works on phones.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run build    # type-check + production build in dist/
```

## How it works

| File | What it does |
| --- | --- |
| `src/sun.ts` | Subsolar point from the Astronomical Almanac's low-precision formulas (mean anomaly → ecliptic longitude → right ascension/declination, minus Greenwich sidereal time), and lat/lon → 3D vector. |
| `src/moon.ts` | Moon position (ELP-2000 main terms), phase and illuminated fraction, altitude, and moonrise/moonset search. |
| `src/time.ts` | Formats a time in any IANA zone with cached `Intl.DateTimeFormat`s; UTC offset labels. |
| `src/globe.ts` | Three.js scene: shader-lit Earth, atmosphere rim, procedural Moon with sunlight and earthshine, its orbit, starfield, city markers, camera fly-to, HTML labels projected from 3D each frame. |
| `src/flipClock.ts` | The split-flap digit component. |
| `src/main.ts` | Wires state (selected city, 12/24h, URL hash) to the clock and globe; one `requestAnimationFrame` loop. |

### Problems worth knowing about

- **The antimeridian.** Natural Earth coastlines for eastern Russia and Fiji jump from +180° to −180°. Converting lon/lat straight to x/y and filling smeared them into a band around the North Pole. The texture is now drawn through `d3-geo`'s equirectangular projection, which cuts shapes at the 180° line and closes polar rings correctly.
- **Daylight saving.** On 8 March 2026, 02:00 does not exist in New York. Doing the offset arithmetic by hand gets this wrong; `Intl` does not, and a test pins it.
- **Drawing the Moon's orbit.** The scene is fixed to the rotating Earth, so plotting a month of Moon positions directly gives a spiral, not an orbit. Every point is placed using *today's* sidereal time instead, which shows the orbit as it sits in space right now.
- **Waxing or waning.** An unwrapped solar longitude made the Moon-minus-Sun angle negative, so a waning Moon was reported as waxing. A test three days after full moon caught it.
- **Matching texture and geometry.** `latLonToXYZ` follows three.js `SphereGeometry`'s UV layout exactly (u = 0 at −180°), so the Sun direction, city markers and the drawn coastlines line up.

## Tests

`src/moon.test.ts` checks the Moon against real events: it lines up with the Sun within 0.6° at the 8 April 2024 total solar eclipse, is new then, half lit at the 15 April first quarter, full on 23 April and waning after; its distance stays between perigee and apogee; it rises around sunset on a full-moon day in London; and computed rise/set times really sit on the horizon.

`src/time.test.ts` checks 12/24-hour formatting, the New York DST jump, +5:30 and +5:45 offsets, summer/winter UTC offsets, the subsolar latitude at both solstices (±23.44°), the subsolar point near 0°/0° at the March equinox, and the Sun's 15°-per-hour westward motion.

## Accuracy

The Moon's position is good to about 0.1°; its distance from Earth is drawn about 30× closer than reality (and its size a little larger) so both fit on one screen, but its direction and phase are true. The phase icon is drawn as seen from the northern hemisphere.

The solar position is good to about 0.01° in latitude and well under 1° in longitude between 1950 and 2050, far finer than one pixel of the globe. The terminator is drawn with a soft edge rather than modelling atmospheric refraction.

## Credits

Coastlines: [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas). Built with [Three.js](https://threejs.org/), [d3-geo](https://github.com/d3/d3-geo) and [Vite](https://vite.dev/).
