import './style.css';
import { CITIES, type City } from './cities';
import { FlipClock } from './flipClock';
import { createGlobe } from './globe';
import { moonPhase, moonPosition, moonRiseSet } from './moon';
import { formatLatLon, subPoint, subsolarPoint } from './sun';
import { dateLabel, localZone, shortTime, utcOffset, zonedTime } from './time';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// City chips (keyboard-friendly list) and on-globe labels share one click handler.
$('cities').innerHTML = `<button type="button" data-id="local">Your time</button>` +
  CITIES.map(c => `<button type="button" data-id="${c.id}">${c.name}</button>`).join('');
$('labels').innerHTML = CITIES.map(c => `<button type="button" class="pin" data-id="${c.id}" tabindex="-1">${c.name}</button>`).join('');

const pins = [...$('labels').children] as HTMLElement[];
const moonPin = Object.assign(document.createElement('span'), { className: 'pin moonpin', textContent: 'Moon overhead' });
$('labels').append(moonPin);
const globe = createGlobe($<HTMLCanvasElement>('globe'), CITIES.map((c, i) => ({ ...c, el: pins[i] })), moonPin);
const clock = new FlipClock($('clock'));

let city: City | null = null;
let hour12 = false;
try { hour12 = localStorage.getItem('wc-hour12') === '1'; } catch { /* storage blocked: default to 24h */ }

function render(now: Date, animate = true) {
  const zone = city?.zone ?? localZone();
  const t = zonedTime(now, zone, hour12);
  clock.set(t.hh + t.mm + t.ss, t.period, animate);
  $('place').textContent = city?.name ?? 'Your time';
  $('meta').textContent = `${utcOffset(now, zone)} · ${dateLabel(now, zone)}`;
  const sun = subsolarPoint(now);
  globe.setSun(sun);
  globe.setMoon(now);
  $('sun').textContent = `Sun overhead ${formatLatLon(sun)} · Moon overhead ${formatLatLon(subPoint(now, moonPosition(now)))}`;
  renderMoon(now, zone);
  $('stage').setAttribute('aria-label', `${city?.name ?? 'Local time'} ${t.hh}:${t.mm}:${t.ss} ${t.period}`);
}

// Lit part of the Moon as seen from the northern hemisphere: a right half-disc plus or
// minus the terminator half-ellipse (rx shrinks to 0 at quarter), mirrored when waning.
function phaseIcon(fraction: number, waxing: boolean): string {
  const rx = Math.abs(1 - 2 * fraction).toFixed(3);
  return `<circle r="1" fill="#1b2a2f" stroke="rgba(244,236,223,.35)" stroke-width=".06"/><path d="M0,-1A1,1 0 0 1 0,1A${rx},1 0 0 ${fraction < 0.5 ? 0 : 1} 0,-1Z" fill="#f4ecdf"${waxing ? '' : ' transform="scale(-1,1)"'}/>`;
}

let riseKey = '';
function renderMoon(now: Date, zone: string) {
  const p = moonPhase(now);
  $('phase').innerHTML = phaseIcon(p.fraction, p.waxing);
  $('moonInfo').textContent = `${p.name} · ${Math.round(p.fraction * 100)}% lit`;

  if (!city) { $('rise').textContent = 'Pick a city for moonrise and moonset'; return; }
  // Rise/set for the city's current calendar day; recomputed when the minute or settings change.
  const key = `${city.id}|${hour12}|${Math.floor(now.getTime() / 60_000)}`;
  if (key === riseKey) return;
  riseKey = key;
  const t = zonedTime(now, zone, false);
  // shortcut: on a daylight-saving change day this "midnight" is an hour off; fine for a display.
  const midnight = new Date(now.getTime() - ((+t.hh * 60 + +t.mm) * 60 + +t.ss) * 1000 - now.getMilliseconds());
  const { rise, set } = moonRiseSet(midnight, city.lat, city.lon);
  const at = (d?: Date) => d ? shortTime(d, zone, hour12) : 'none today';
  $('rise').textContent = `Moonrise ${at(rise)} · Moonset ${at(set)}`;
}

function select(id: string) {
  city = CITIES.find(c => c.id === id) ?? null;
  globe.focus(city);
  for (const b of document.querySelectorAll<HTMLElement>('[data-id]')) b.setAttribute('aria-pressed', String(b.dataset.id === (city?.id ?? 'local')));
  document.querySelector(`#cities [data-id="${city?.id ?? 'local'}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  if (location.hash.slice(1) !== (city?.id ?? '')) history.replaceState(null, '', city ? `#${city.id}` : location.pathname);
  render(new Date(), false);
}

document.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]');
  if (b) select(b.dataset.id!);
});
addEventListener('hashchange', () => select(location.hash.slice(1)));

const syncFmt = () => { $('fmt').textContent = hour12 ? '24-hour' : '12-hour'; };
$('fmt').addEventListener('click', () => {
  hour12 = !hour12;
  try { localStorage.setItem('wc-hour12', hour12 ? '1' : '0'); } catch { /* ignore */ }
  syncFmt();
  render(new Date(), false);
});
$('fs').addEventListener('click', () => {
  const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  Promise.resolve(p).catch(() => { $('fs').textContent = 'Not available'; });
});
document.addEventListener('fullscreenchange', () => { $('fs').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });

syncFmt();
select(location.hash.slice(1));

let lastSec = -1;
function loop() {
  const now = new Date();
  if (now.getSeconds() !== lastSec) { lastSec = now.getSeconds(); render(now); }
  globe.frame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
