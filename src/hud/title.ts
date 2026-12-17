/**
 * Title overlay over the live world, and the victory card after the final boss.
 *
 *   const t = showTitle(hudRoot, { hasSave, level, chapter, onTug, onContinue, onNew });
 *   showEnding(hudRoot, { stats: endingStats(rpg, director.discovered.size), onClose });
 *
 * Both append to `#hud` (call after the Hud is built) and remove themselves.
 */
import './menus.css';
import './windTitle.css';
import { windMark } from './windMark';
import type { Rpg } from '../game/rpg';
import { ICON } from './icons';

export interface TitleOptions {
  hasSave: boolean;
  level: number;
  chapter: string;
  onTug(x: number, y: number, held: boolean): void;
  onContinue(): void;
  /** A fresh journey was chosen (after a confirm when a save exists): reset, then play. */
  onNew(): void;
}

export interface OverlayHandle {
  /** Fade out and remove (no callback). */
  close(): void;
}

export interface EndingStat {
  label: string;
  value: string | number;
}

export interface EndingOptions {
  stats: readonly EndingStat[];
  onClose(): void;
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESC[c]);

function el(tag: string, cls: string, html = ''): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

function button(cls: string, html: string, fn: () => void): HTMLElement {
  const b = el('button', `tt-btn ${cls}`, html);
  b.setAttribute('type', 'button');
  b.addEventListener('click', fn);
  return b;
}

/** The gold swash under the name: two curls meeting at a diamond. */
const FLOURISH = `<svg class="tt-flourish" viewBox="0 0 360 44" fill="none" aria-hidden="true">
  <defs><linearGradient id="ttg" x1="0" x2="1"><stop offset="0" stop-color="#cf9a44" stop-opacity="0"/><stop offset=".25" stop-color="#f8d27e"/><stop offset=".5" stop-color="#fff2c8"/><stop offset=".75" stop-color="#f8d27e"/><stop offset="1" stop-color="#cf9a44" stop-opacity="0"/></linearGradient></defs>
  <path class="fl" d="M180 22C150 22 134 8 108 12S70 32 44 26 12 14 4 20" stroke="url(#ttg)" stroke-width="2.2" stroke-linecap="round"/>
  <path class="fl" d="M180 22C210 22 226 8 252 12S290 32 316 26 348 14 356 20" stroke="url(#ttg)" stroke-width="2.2" stroke-linecap="round"/>
  <path class="fl" d="M150 26c-8 6-20 6-26 0M210 26c8 6 20 6 26 0" stroke="#f8d27e" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M180 13 188 22 180 31 172 22Z" fill="#f8d27e" stroke="#fff4e2" stroke-width="1.2"/>
  <circle cx="160" cy="22" r="1.8" fill="#f8d27e"/><circle cx="200" cy="22" r="1.8" fill="#f8d27e"/>
</svg>`;

function fadeOut(root: HTMLElement, node: HTMLElement, ms = 620): void {
  node.classList.add('out');
  node.style.pointerEvents = 'none';
  setTimeout(() => {
    node.remove();
    if (!root.querySelector('.tt')) root.classList.remove('tt-covered');
  }, ms);
}

/** The title screen: name, tagline, Continue / New Journey. */
export function showTitle(root: HTMLElement, opts: TitleOptions): OverlayHandle {
  const t = el('div', 'tt wind-title');
  t.setAttribute('data-ui', '');
  const top = el('div', 'tt-top', `
    <div class="tt-kick"><i></i>Wildshard<i></i></div>
    <h1 class="tt-name"><span>Sky Reach</span>${windMark}</h1>
    <p class="tt-tag">The wind has been stolen. Ride out and bring it home.</p>`);
  const bottom = el('div', 'tt-bottom');
  const btns = el('div', 'tt-btns');
  const confirm = el('div', 'tt-confirm hidden', '<p><b>Begin a new journey?</b><span>Your current journey will be lost.</span></p>');
  const row = el('div', 'tt-btns');
  confirm.append(row);
  const foot = el('div', 'tt-foot', '<kbd>Enter</kbd> to '+(opts.hasSave?'continue':'begin'));
  if (opts.hasSave) bottom.append(el('div', 'tt-post', `<b>Level ${opts.level}</b> ${esc(opts.chapter)}`));
  bottom.append(btns, confirm, foot);
  t.append(top, bottom, el('div','tt-kite','Drag to fly the kite'));

  let done = false;
  let pointer: number | undefined;
  const tug = (e:PointerEvent, held:boolean) => opts.onTug(e.clientX/innerWidth,e.clientY/innerHeight,held);
  t.addEventListener('pointerdown', e => {
    if(done || pointer !== undefined || e.button !== 0 || (e.target as Element).closest('.tt-bottom'))return;
    t.classList.add('tugged');
    t.setPointerCapture(pointer=e.pointerId);
    tug(e,true);
  });
  t.addEventListener('pointermove', e => { if(pointer===e.pointerId)tug(e,true); });
  t.addEventListener('lostpointercapture', e => {
    if(pointer===e.pointerId){pointer=undefined;tug(e,false)}
  });
  const finish = (fn: () => void) => {
    if (done) return;
    done = true;
    removeEventListener('keydown', onKey);
    fadeOut(root, t);
    fn();
  };
  const askNew = () => {
    if (!opts.hasSave) return finish(opts.onNew);
    btns.classList.add('hidden');
    confirm.classList.remove('hidden');
    t.classList.add('confirming');
    row.querySelector('button')?.focus();
  };
  const keep = () => {
    confirm.classList.add('hidden');
    btns.classList.remove('hidden');
    t.classList.remove('confirming');
    btns.querySelector<HTMLButtonElement>('.ghost')?.focus();
  };
  if (opts.hasSave) {
    btns.append(
      button('gold', `<span>Continue</span>`, () => finish(opts.onContinue)),
      button('ghost', `<span>New Journey</span>`, askNew),
    );
  } else {
    btns.append(button('gold', '<span>Begin your journey</span>', () => finish(opts.onNew)));
  }
  row.append(
    button('ghost', '<span>Keep my journey</span>', keep),
    button('danger', '<span>Start anew</span>', () => finish(opts.onNew)),
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.code==='Escape' && t.classList.contains('confirming')) return keep();
    if (e.target instanceof HTMLButtonElement && t.contains(e.target)) return;
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    e.preventDefault();
    if (!confirm.classList.contains('hidden')) return;
    if (opts.hasSave) finish(opts.onContinue);
    else finish(opts.onNew);
  };
  addEventListener('keydown', onKey);
  root.classList.add('tt-covered');
  root.append(t);
  document.getElementById('arrival')?.addEventListener('passkite', event => {
    if (done || pointer !== undefined) return;
    const last = (event as CustomEvent<PointerEvent>).detail;
    if (!last || !(event.currentTarget as HTMLElement).hasPointerCapture(last.pointerId)) return;
    t.classList.add('tugged');
    t.setPointerCapture(pointer=last.pointerId);
    tug(last,true);
  }, { once:true });
  return {
    close: () => {
      if (done) return;
      done = true;
      removeEventListener('keydown', onKey);
      fadeOut(root, t);
    },
  };
}

/** The victory card after the return to Westgate and Oda's first ride. */
export function showEnding(root: HTMLElement, opts: EndingOptions): OverlayHandle {
  const t = el('div', 'tt end');
  t.setAttribute('data-ui', '');
  const card = el('div', 'end-card', `
    <div class="tt-kick">Sky Reach</div>
    <h2 class="end-name">The winds return</h2>
    ${FLOURISH}
    <p class="end-txt">Below the bridges, Old Mossback sings. Above them, Zephra flies free. You look back at the turn by the apple trees. Oda’s already lining up for another go.</p>`);
  if (opts.stats.length) {
    const grid = el('div', 'end-stats');
    for (const s of opts.stats) grid.append(el('div', 'end-stat', `<b>${esc(String(s.value))}</b><span>${esc(s.label)}</span>`));
    card.append(grid);
  }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    fadeOut(root, t);
    opts.onClose();
  };
  const explore = button('gold', `${ICON.gust}<span>Keep exploring</span>`, finish);
  card.append(explore);
  t.append(card);
  root.classList.add('tt-covered');
  root.append(t);
  explore.focus({ preventScroll: true });
  return {
    close: () => {
      if (done) return;
      done = true;
      fadeOut(root, t);
    },
  };
}

/** A handful of real numbers from the run for the victory card. */
export function endingStats(rpg: Rpg, placesDiscovered?: number): EndingStat[] {
  const st = rpg.core.state;
  const col = rpg.collectibles;
  const out: EndingStat[] = [
    { label: 'Level reached', value: rpg.level },
    { label: 'Quests completed', value: st.quests.completed.length },
  ];
  if (st.bounties.turnedIn) out.push({ label: 'Bounties collected', value: st.bounties.turnedIn });
  if (placesDiscovered) out.push({ label: 'Places discovered', value: placesDiscovered });
  out.push({ label: col.chime.name, value: `${col.chime.have}/${col.chime.total}` });
  if (col.vista.have) out.push({ label: col.vista.name, value: `${col.vista.have}/${col.vista.total}` });
  if (out.length < 6 && col.cache.have) out.push({ label: col.cache.name, value: `${col.cache.have}/${col.cache.total}` });
  if (out.length < 6) out.push({ label: 'Marks', value: rpg.marks.toLocaleString('en-US') });
  return out.slice(0, 6);
}
