import './style.css';
import { CITIES, type City } from './cities';
import { FlipClock } from './flipClock';
import { createGlobe } from './globe';
import { formatLatLon, subsolarPoint } from './sun';
import { dateLabel, localZone, utcOffset, zonedTime } from './time';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// City chips (keyboard-friendly list) and on-globe labels share one click handler.
$('cities').innerHTML = `<button type="button" data-id="local">Your time</button>` +
  CITIES.map(c => `<button type="button" data-id="${c.id}">${c.name}</button>`).join('');
$('labels').innerHTML = CITIES.map(c => `<button type="button" class="pin" data-id="${c.id}" tabindex="-1">${c.name}</button>`).join('');

const pins = [...$('labels').children] as HTMLElement[];
const globe = createGlobe($<HTMLCanvasElement>('globe'), CITIES.map((c, i) => ({ ...c, el: pins[i] })));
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
  $('sun').textContent = `Sun overhead: ${formatLatLon(sun)}`;
  $('stage').setAttribute('aria-label', `${city?.name ?? 'Local time'} ${t.hh}:${t.mm}:${t.ss} ${t.period}`);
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
