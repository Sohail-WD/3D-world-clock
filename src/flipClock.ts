// Six split-flap cards (HH:MM:SS). Each card is four half-panels:
// static top = next digit, static bottom = current digit, and a hinged flap whose
// front shows the current top half and whose back shows the next bottom half.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const CARD = `<div class="card"><div class="half t"><span></span></div><div class="half b"><span></span></div>
<div class="flap"><div class="half f"><span></span></div><div class="half k"><span></span></div></div></div>`;
const COLON = '<div class="colon" aria-hidden="true"><i></i><i></i></div>';

interface Card { v: string | null; t: HTMLElement; b: HTMLElement; f: HTMLElement; k: HTMLElement; flap: HTMLElement }

export class FlipClock {
  private cards: Card[];
  private period: HTMLElement;

  constructor(root: HTMLElement) {
    root.innerHTML = ['Hours', 'Minutes', 'Seconds'].map((label, i) =>
      `<div class="grp"><div class="pair">${CARD}${CARD}${i ? '' : '<span class="period"></span>'}</div>` +
      `<span class="lab">${label}</span></div>`).join(COLON);
    this.period = root.querySelector('.period')!;
    this.cards = [...root.querySelectorAll<HTMLElement>('.card')].map(el => {
      const q = (s: string) => el.querySelector<HTMLElement>(`${s} span`)!;
      const c: Card = { v: null, t: q('.t'), b: q('.b'), f: q('.f'), k: q('.k'), flap: el.querySelector('.flap')! };
      c.flap.addEventListener('animationend', e => {
        if (e.target !== c.flap) return;
        c.b.textContent = c.f.textContent = c.v;
        c.flap.classList.remove('go');
      });
      return c;
    });
  }

  /** digits: "HHMMSS"; animate=false snaps (used when switching city). */
  set(digits: string, period: string, animate = true) {
    [...digits].forEach((d, i) => this.flip(this.cards[i], d, animate));
    this.period.textContent = period;
  }

  private flip(c: Card, v: string, animate: boolean) {
    if (c.v === v) return;
    const old = c.v ?? v;
    c.v = v;
    c.t.textContent = c.k.textContent = v;
    c.f.textContent = c.b.textContent = old;
    if (!animate || reduceMotion || old === v || document.hidden) {
      c.f.textContent = c.b.textContent = v;
      c.flap.classList.remove('go');
      return;
    }
    c.flap.classList.remove('go');
    void c.flap.offsetWidth; // restart the animation if the previous flip is still running
    c.flap.classList.add('go');
  }
}
