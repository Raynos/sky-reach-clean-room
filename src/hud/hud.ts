/**
 * The HUD: touch controls, vitals, quest tracker, minimap, nameplates,
 * damage numbers, prompts, banners and dialog. Three layouts from one DOM:
 * phone portrait, phone landscape and desktop.
 */
import { Vector3 } from 'three';
import './hud.css';
import './story.css';
import { DangerWings } from './danger';
import { bus } from '../core/events';
import type { Input } from '../core/input';
import type { Action } from '../core/input/actions';
import type { Physics } from '../core/physics';
import type { Enemy } from '../game/contracts';
import type { Combat } from '../game/combat';
import type { Rpg } from '../game/rpg';
import type { DialogView } from '../game/rpg/events';
import { ITEMS } from '../game/data/items';
import type { CameraRig } from '../player/camera';
import type { Player } from '../player/player';
import type { World } from '../world/world';
import type { Way } from '../world/ways';
import type { Interactable, Sites } from '../world/sites';
import { PLACE_NAMES } from '../world/names';
import { ICON } from './icons';
import { HAPPENINGS } from '../game/data/quests';
import { clock, HAP_URGENT, isHapOverToast, resultLine, tierPips, urgentFirst } from './hapView';
import type { HappeningView } from '../game/rpg';

/** One happening card; remembers what it shows so a frame touches the DOM only on change. */
interface HapCard {
  root: HTMLElement;
  title: HTMLElement;
  time: HTMLElement;
  bar: HTMLElement;
  obj: HTMLElement;
  objText: HTMLElement;
  count: HTMLElement;
  tiers: HTMLElement;
  pips: HTMLElement[];
  id: string;
  timeLeft: number;
  have: number;
  need: number;
  tier: number;
}

export interface HudDirector {
  readonly ferryWatch?: { readonly nextTie: 'bow' | 'stern' | null; readonly bowTied: boolean; readonly sternTied: boolean };
  prompt: Interactable | null;
  boss: Enemy | null;
  /** With `kind` set, `pos` is the way to take next (a bridge, a wind) and `label` names it. */
  waypoint: { pos: Vector3; label: string; near?: number; kind?: string | null; wayId?: string | null; onWay?: boolean; hold?: string } | null;
  use(it: Interactable): void;
  questMarkers(): readonly { pos: Vector3; npcId: string; kind: string }[];
}

export interface HudDeps {
  root: HTMLElement;
  input: Input;
  rpg: Rpg;
  player: Player;
  rig: CameraRig;
  combat: Combat;
  physics: Pick<Physics, 'occludesCamera'>;
  world: World;
  ways?: readonly Way[];
  sites: Sites;
}

type Layout = 'portrait' | 'landscape' | 'desk';

const el = (tag: string, cls = '', html = ''): HTMLElement => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

interface Slot {
  id: string;
  action: Action;
  touch: HTMLElement;
  desk: HTMLElement;
  icon: string;
  cd: number;
}

const RARITY_VAR: Record<string, string> = { common: 'var(--common)', uncommon: 'var(--uncommon)', rare: 'var(--rare)', epic: 'var(--epic)', legendary: 'var(--legendary)' };
const KEYS: Record<string, string> = { attack: 'LMB', skill: 'Q', dodge: 'Shift', jump: 'Space', board: 'R', swap: 'X', use: '1' };
const _v = new Vector3();

export class Hud {
  readonly root: HTMLElement;
  layout: Layout = 'portrait';
  director: HudDirector | null = null;
  /** A just-unlocked action button that glows until first used. */
  private fresh: '' | 'board' | 'skill' = '';
  /** Menu buttons / dialog choices that open full screens. */
  onMenu: (name: 'bag' | 'quests' | 'map' | 'menu' | 'char') => void = () => {};
  onShop: (shopId: string) => void = () => {};
  onBounty: () => void = () => {};
  /** A menu screen is covering the game. */
  menuOpen = false;

  private d: HudDeps;
  private danger: DangerWings;
  private slots: Slot[] = [];
  private joy: HTMLElement;
  private joyKnob: HTMLElement;
  private actions: HTMLElement;
  private hotbar: HTMLElement;
  private hpI: HTMLElement;
  private hpU: HTMLElement;
  private hpT: HTMLElement;
  private stI: HTMLElement;
  private lvl: HTMLElement;
  private xpRing: SVGCircleElement;
  private vitals: HTMLElement;
  private tracker: HTMLElement;
  private haps: HapCard[] = [];
  private hapMore: HTMLElement;
  private hapV = -1;
  private nextTie: 'bow' | 'stern' | null = null;
  private mapCanvas: HTMLCanvasElement;
  private mapCtx: CanvasRenderingContext2D;
  private marks: HTMLElement;
  private banner: HTMLElement;
  private note: HTMLElement;
  private boss: HTMLElement;
  private bossName: HTMLElement;
  private bossI: HTMLElement;
  private bossPoise: HTMLElement;
  private cross: HTMLElement;
  private crossRing: SVGCircleElement;
  private prompt: HTMLElement;
  private promptText: HTMLElement;
  private promptIcon: HTMLElement;
  private wp: HTMLElement;
  private wpText: HTMLElement;
  private feed: HTMLElement;
  private plates: { root: HTMLElement; name: HTMLElement; bar: HTMLElement; e: Enemy | null; cls: string }[] = [];
  private dmgPool: HTMLElement[] = [];
  private dmgI = 0;
  private dialog: HTMLElement;
  private dlgName: HTMLElement;
  private dlgText: HTMLElement;
  private dlgMore: HTMLElement;
  private dlgChoices: HTMLElement;
  private veil: HTMLElement;
  private hurt: HTMLElement;
  private hint: HTMLElement;
  private pips: HTMLElement;
  private tonicN: HTMLElement;

  private view: DialogView | null = null;
  private line = 0;
  private typed = 0;
  private hpShown = -1;
  private maxHpShown = -1;
  private stShown = -1;
  private lvlShown = -1;
  private xpShown = -1;
  private marksShown = -1;
  private trackKey = '';
  private mapT = 0;
  private slowT = 0;
  private hurtA = 0;
  private hitT = 0;
  private promptKey = '';
  private hintT = 0;
  private w = 1;
  private h = 1;
  private xpAcc = 0;
  private xpAccT = 0;
  private forceTouch = new URLSearchParams(location.search).has('touch');

  constructor(deps: HudDeps) {
    const d = (this.d = deps);
    const root = (this.root = deps.root);
    root.innerHTML = '';
    this.danger = new DangerWings(d);

    // ── touch zones ──
    const look = el('div', 'zone look-zone');
    const joyZone = el('div', 'zone joy-zone');
    this.joy = el('div', 'joy', '<i></i>');
    this.joyKnob = this.joy.firstElementChild as HTMLElement;
    root.append(look, joyZone, this.joy);
    d.input.setLookZone(look);
    d.input.setJoystickZone(joyZone, (v) => {
      this.joy.classList.toggle('on', v.active);
      if (v.active) {
        this.joy.style.transform = `translate(${v.originX}px,${v.originY}px)`;
        this.joyKnob.style.transform = `translate(${v.dx}px,${v.dy}px)`;
      } else {
        this.joyKnob.style.transform = '';
        this.restJoy();
      }
    });

    // ── vitals ──
    this.vitals = el('div', 'vitals');
    this.lvl = el('div', 'lvl', '<span>1</span><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="23"/></svg>');
    this.xpRing = this.lvl.querySelector('circle')!;
    const bars = el('div', 'bars');
    const hp = el('div', 'bar hp', '<u></u><i></i><span></span>');
    const st = el('div', 'bar st', '<i></i>');
    this.hpU = hp.children[0] as HTMLElement;
    this.hpI = hp.children[1] as HTMLElement;
    this.hpT = hp.children[2] as HTMLElement;
    this.stI = st.children[0] as HTMLElement;
    bars.append(hp, st);
    this.vitals.append(this.lvl, bars);
    this.tracker = el('div', 'tracker hidden');
    this.tracker.setAttribute('data-ui', '');
    this.tracker.addEventListener('click', () => this.onMenu('quests'));
    // the quest tracker and up to two happening cards stack in one column
    const side = el('div', 'side');
    for (let i = 0; i < 2; i++) this.haps.push(this.hapCard());
    this.hapMore = el('div', 'hapmore hidden');
    const haps = el('div', 'haps');
    haps.append(...this.haps.map((c) => c.root), this.hapMore);
    side.append(this.tracker, haps);

    // ── minimap + menus ──
    const map = el('div', 'map');
    map.setAttribute('data-ui', '');
    map.addEventListener('click', () => this.onMenu('map'));
    this.mapCanvas = document.createElement('canvas');
    map.append(this.mapCanvas);
    this.mapCtx = this.mapCanvas.getContext('2d')!;
    const menus = el('div', 'menus');
    this.marks = el('div', 'marks', '◈ 0');
    for (const [name, icon] of [['bag', 'bag'], ['quests', 'scroll'], ['char', 'char'], ['menu', 'gear']] as const) {
      const b = el('div', 'mbtn', ICON[icon]);
      b.setAttribute('data-ui', '');
      b.addEventListener('click', () => this.onMenu(name));
      menus.append(b);
    }
    menus.append(this.marks);

    // ── centre ──
    this.banner = el('div', 'banner', '<small></small><b></b><i></i>');
    this.note = el('div', 'note', '<small></small><b></b><p></p>');
    this.boss = el('div', 'boss hidden', '<b></b><div class="bar"><i></i></div><div class="poise"><i></i></div>');
    this.bossName = this.boss.children[0] as HTMLElement;
    this.bossI = this.boss.querySelector('.bar i')!;
    this.bossPoise = this.boss.querySelector('.poise i')!;
    this.cross = el('div', 'cross', '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/></svg><i class="d"></i><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i>');
    this.crossRing = this.cross.querySelector('circle')!;
    this.prompt = el('div', 'prompt hidden', '<div class="k"></div><div><b></b> <span></span></div>');
    this.promptIcon = this.prompt.children[0] as HTMLElement;
    this.promptText = this.prompt.children[1] as HTMLElement;
    d.input.bindButton(this.prompt, 'interact');
    this.wp = el('div', 'wp hidden', '<i></i><span></span>');
    this.wpText = this.wp.children[1] as HTMLElement;
    this.feed = el('div', 'feed');
    this.hint = el('div', 'hint');
    this.hurt = el('div', 'hurt');
    this.veil = el('div', 'veil', '<div><b></b><span></span></div>');

    // ── nameplates & numbers ──
    const plates = el('div');
    for (let i = 0; i < 8; i++) {
      const p = el('div', 'plate hidden', '<div><b></b><s><i></i></s></div>');
      plates.append(p);
      this.plates.push({ root: p, name: p.querySelector('b')!, bar: p.querySelector('i')!, e: null, cls: '' });
    }
    const nums = el('div');
    for (let i = 0; i < 26; i++) {
      const n = el('div', 'dmg');
      n.style.opacity = '0';
      nums.append(n);
      this.dmgPool.push(n);
    }

    // ── action buttons (touch cluster + desktop hotbar share one description) ──
    this.actions = el('div', 'actions');
    this.hotbar = el('div', 'hotbar');
    const order: [string, Action, string, string][] = [
      ['attack', 'attack', 'fan', 'big'],
      ['skill', 'skill', 'gust', 'cool'],
      ['dodge', 'dodge', 'dodge', ''],
      ['jump', 'jump', 'jump', ''],
      ['board', 'board', 'board', 'cool'],
      ['swap', 'swap', 'swap', ''],
      ['use', 'use', 'tonic', ''],
    ];
    for (const [id, action, icon, cls] of order) {
      const mk = () => el('div', `btn b-${id} ${cls}`, `${ICON[icon]}<span class="cd"></span><span class="key">${KEYS[id] ?? ''}</span>`);
      const touch = mk();
      const desk = mk();
      d.input.bindButton(touch, action, { lookDrag: id === 'attack' || id === 'skill', onState: (down) => touch.classList.toggle('down', down) });
      this.actions.append(touch);
      this.hotbar.append(desk);
      if (id === 'skill' || id === 'jump') this.hotbar.append(el('div', 'sep'));
      this.slots.push({ id, action, touch, desk, icon, cd: -1 });
    }
    this.pips = el('span', 'pips');
    this.slot('dodge').touch.append(this.pips);
    this.tonicN = el('span', 'n', '0');
    this.slot('use').touch.append(this.tonicN);

    // ── dialog ──
    this.dialog = el('div', 'dialog hidden', '<h3></h3><p></p><div class="more">▼</div><div class="choices"></div>');
    this.dialog.setAttribute('data-ui', '');
    this.dlgName = this.dialog.children[0] as HTMLElement;
    this.dlgText = this.dialog.children[1] as HTMLElement;
    this.dlgMore = this.dialog.children[2] as HTMLElement;
    this.dlgChoices = this.dialog.children[3] as HTMLElement;
    this.dialog.addEventListener('click', (ev) => {
      if ((ev.target as HTMLElement).closest('.choice')) return;
      this.advance();
    });

    root.append(this.hurt, plates, nums, this.wp, this.vitals, side, map, menus, this.feed, this.boss, this.cross, this.banner, this.note, this.hint, this.prompt, this.actions, this.hotbar, this.dialog, this.veil);

    d.input.onSchemeChange = () => this.relayout();
    addEventListener('resize', () => this.relayout());
    addEventListener('orientationchange', () => this.relayout());
    addEventListener('keydown', (ev) => this.onKey(ev));
    this.relayout();
    this.bind();
  }

  private slot(id: string): Slot {
    return this.slots.find((s) => s.id === id)!;
  }

  private restJoy(): void {
    // the idle joystick rests where the thumb expects it
    const x = this.layout === 'landscape' ? 120 : 92;
    const y = this.h - (this.layout === 'landscape' ? 104 : 128);
    this.joy.style.transform = `translate(${x}px,${y}px)`;
  }

  relayout(): void {
    this.w = innerWidth;
    this.h = innerHeight;
    const touch = this.d.input.scheme === 'touch' || this.forceTouch || this.w < 640 || this.h < 440;
    this.layout = !touch ? 'desk' : this.h >= this.w ? 'portrait' : 'landscape';
    const c = this.root.classList;
    c.toggle('touch', touch);
    c.toggle('desk', this.layout === 'desk');
    c.toggle('portrait', this.layout === 'portrait');
    c.toggle('landscape', this.layout === 'landscape');
    const size = this.layout === 'desk' ? 204 : this.layout === 'landscape' ? 96 : 92;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.mapCanvas.width = this.mapCanvas.height = Math.round(size * dpr);
    this.restJoy();
    this.promptKey = '';
  }

  // ───────────────────────── events ─────────────────────────

  private bind(): void {
    const d = this.d;
    bus.on('enemyHit', (e) => {
      if (!e.fromPlayer || e.amount <= 0) return;
      this.number(e.pos, Math.round(e.amount).toString(), e.crit ? 'crit' : '');
      if (e.tag === 'bolt' || e.tag === 'spark' || e.tag === 'hawk') this.hitT = 0.14;
    });
    bus.on('playerDamaged', (e) => {
      _v.copy(d.player.pos).setY(d.player.pos.y + 1.7);
      this.number(_v, `-${Math.round(e.amount)}`, 'me');
      this.hurtA = Math.min(1, this.hurtA + 0.35 + (e.amount / e.maxHp) * 2);
    });
    bus.on('playerHealed', (e) => {
      if (e.amount < 3) return;
      _v.copy(d.player.pos).setY(d.player.pos.y + 1.7);
      this.number(_v, `+${Math.round(e.amount)}`, 'heal');
    });
    bus.on('xpGained', (e) => {
      this.xpAcc += e.amount;
      this.xpAccT = 0.5;
    });
    bus.on('itemAdded', (e) => {
      const it = ITEMS[e.itemId];
      if (!it) return;
      this.toast(`${e.count > 1 ? e.count + '× ' : ''}${it.name}`, RARITY_VAR[it.rarity] ?? '');
    });
    bus.on('marksChanged', (e) => {
      if (e.delta > 0) this.toast(`◈ ${e.delta} marks`, 'var(--gold)');
    });
    bus.on('toast', (e) => {
      if (e.kind === 'loot') return;
      // These exact titles are already announced by the lifecycle
      // events below. Keep the feed for characters, hints and rewards.
      if (e.kind === 'quest' && /^(?:Quest complete|(?:Main q|Q)uest started): /.test(e.text)) return;
      if (isHapOverToast(e.text)) return; // the happeningEnded result line says it once
      this.toast(e.text, e.kind === 'warn' ? 'var(--danger)' : e.kind === 'quest' || e.kind === 'reward' ? 'var(--gold)' : e.kind === 'discovery' ? 'var(--cyan)' : '',e.kind==='warn');
    });
    bus.on('levelUp', (e) => this.announce('Level up', `Level ${e.level}`, 'level'));
    bus.on('questStarted', (e) => {
      if (e.questId !== 'mq04' && e.questId !== 'mq07') this.announce('Quest begun', e.title);
    });
    bus.on('questCompleted', (e) => {
      if (e.questId !== 'mq03' && e.questId !== 'mq06') this.announce('Quest complete', e.title);
    });
    bus.on('questStepChanged', () => {
      this.tracker.classList.remove('flash');
      void this.tracker.offsetWidth;
      this.tracker.classList.add('flash');
    });
    bus.on('unlocked', (e) => {
      const what: Record<string, string> = { board: 'Hoverboard', gust: 'Gust', great_updraft: 'The Great Updraft', cinder_gull: 'The Cinder Gull is revealed' };
      if (what[e.id]) this.announce('Unlocked', what[e.id]);
      // the new button glows until you try it
      if (e.id === 'board' || e.id === 'gust') this.fresh = e.id === 'board' ? 'board' : 'skill';
    });
    // Starter inventory and restored quests are already in the hotbar
    // and the tracker. A new journey should be quiet enough to see Brisa.
    bus.on('rpgRestored', () => {
      this.centre.length=0;
      this.centreT=this.subT=this.xpAccT=this.xpAcc=0;
      this.root.classList.remove('hapnote');
      this.banner.classList.remove('show');
      this.note.classList.remove('show');
      this.feed.replaceChildren();
    });
    bus.on('dialogChanged', (e) => this.setDialog(e.view));
    bus.on('zoneEntered', (e) => {
      const n = PLACE_NAMES[e.id];
      if (!n) return;
      if (e.first) this.place(n.name, n.sub ?? '', true);
      else this.toast(n.name, 'var(--ink-dim)');
    });
    bus.on('respawnBegin', (e) => {
      this.veil.querySelector('b')!.textContent = e.reason === 'fell' ? 'The clouds caught you' : 'You fell in battle';
      this.veil.querySelector('span')!.textContent = e.reason === 'fell' ? 'The wind carries you back to the last shrine…' : 'Waking at the last wind shrine…';
      this.veil.classList.add('show');
    });
    bus.on('playerRespawned', () => this.veil.classList.remove('show'));
    bus.on('bossEngaged', () => this.boss.classList.remove('hidden'));
    bus.on('happeningStarted', (e) => {
      this.centre.push({ place: false, small: 'Happening', big: e.title, cls: 'hap', sub: e.description });
    });
    bus.on('happeningEnded', (e) => {
      const def = HAPPENINGS[e.id];
      if (!def) return;
      const tier = e.success ? (def.tiers[e.tier]?.name ?? null) : null;
      if (tier) this.centre.push({ place: false, small: 'Happening complete', big: resultLine(def.title, tier), cls: 'hapend' });
      else this.toast(resultLine(def.title, null), 'var(--ink-dim)');
    });
  }

  private onKey(ev: KeyboardEvent): void {
    if (!this.view) return;
    if (ev.code === 'KeyF' || ev.code === 'Enter' || ev.code === 'Space') {
      ev.preventDefault();
      this.advance();
    } else if (ev.code === 'Escape') {
      this.d.rpg.dialog.close();
    } else if (/^Digit[1-9]$/.test(ev.code) && this.choicesShown()) {
      const i = Number(ev.code.slice(5)) - 1;
      const c = this.view.choices[i];
      if (c) this.choose(c.id, c.kind);
    }
  }

  // ───────────────────────── small pieces ─────────────────────────

  /** A line in the feed (loot, small news). */
  toast(text: string, color = '', warning = false): void {
    const t = el('div');
    if (warning) t.className = 'warning';
    t.textContent = text;
    if (color) t.style.setProperty('--c', color);
    t.addEventListener('animationend', () => t.remove());
    this.feed.prepend(t);
    while (this.feed.childElementCount > 4) this.feed.lastElementChild!.remove();
  }

  /** Centre-screen news: quest begun, level up. */
  announce(small: string, big: string, cls = ''): void {
    // several of the same kind in a row (three levels at once) show only the last
    const last = this.centre[this.centre.length - 1];
    if (last && !last.place && last.small === small && last.cls === cls) {
      last.big = big;
      return;
    }
    this.centre.push({ place: false, small, big, cls });
  }

  /** The big place-name banner. */
  place(name: string, sub: string, discovered = false): void {
    this.centre.push({ place: true, small: discovered ? `Discovered · ${sub}` : sub, big: name, cls: '' });
  }

  /**
   * Centre announcements wait their turn so two never overlap. `sub` is a wrapped
   * line under the title (a happening's description); it stays up long enough to read.
   */
  private centre: { place: boolean; small: string; big: string; cls: string; sub?: string }[] = [];
  private centreT = 0;
  /** While a description card is up the portrait feed steps down out of its way. */
  private subT = 0;

  private updateCentre(dt: number): void {
    // Keep the boss's silhouette clear. Let rewards wait until the
    // fight ends, including the gap between two queued announcements.
    if (this.bossShown) return;
    this.centreT -= dt;
    if (this.subT > 0) {
      this.subT -= dt;
      if (this.subT <= 0) this.root.classList.remove('hapnote');
    }
    if (this.centreT > 0 || !this.centre.length || this.view) return;
    // The simulation and the compositor can run at different rates.
    // End the old animation explicitly before displaying the next line.
    this.banner.classList.remove('show');
    this.note.classList.remove('show');
    const c = this.centre.shift()!;
    const n = c.place ? this.banner : this.note;
    n.className = (c.place ? 'banner ' : 'note ') + c.cls;
    (n.children[0] as HTMLElement).textContent = c.small;
    (n.children[1] as HTMLElement).textContent = c.big;
    if (!c.place) (n.children[2] as HTMLElement).textContent = c.sub ?? '';
    const quick = this.centre.length > 0;
    n.style.animationDuration = c.sub ? (quick ? '5s' : '') : quick ? '2.2s' : '';
    void n.offsetWidth;
    n.classList.add('show');
    this.centreT = c.sub ? (quick ? 4.6 : 6.2) : quick ? 1.9 : c.place ? 3.6 : 2.9;
    if (c.sub) {
      this.subT = quick ? 5 : 6.6;
      this.root.classList.add('hapnote');
    }
  }

  /** A coaching line above the controls; pass '' to clear. */
  tip(html: string, seconds = 6): void {
    this.hint.innerHTML = html;
    this.hint.classList.toggle('show', !!html);
    this.hintT = seconds;
  }

  private project(p: Vector3, out: { x: number; y: number; ok: boolean }): void {
    _v.copy(p).project(this.d.rig.camera);
    out.ok = _v.z < 1 && _v.z > -1;
    out.x = (_v.x * 0.5 + 0.5) * this.w;
    out.y = (-_v.y * 0.5 + 0.5) * this.h;
  }
  private scr = { x: 0, y: 0, ok: false };

  private number(pos: Vector3, text: string, cls: string): void {
    this.project(pos, this.scr);
    if (!this.scr.ok) return;
    const n = this.dmgPool[this.dmgI++ % this.dmgPool.length];
    n.className = 'dmg ' + cls;
    n.textContent = text;
    const x = this.scr.x + (Math.random() - 0.5) * 46 - 12;
    const y = this.scr.y - 18 + (Math.random() - 0.5) * 26;
    const dx = (Math.random() - 0.5) * 36;
    const big = cls === 'crit' ? 1.5 : 1.25;
    n.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${x}px,${y - 16}px) scale(${big})`, opacity: 1, offset: 0.14 },
        { transform: `translate(${x}px,${y - 24}px) scale(1)`, opacity: 1, offset: 0.32 },
        { transform: `translate(${x + dx}px,${y - 62}px) scale(0.9)`, opacity: 0 },
      ],
      { duration: cls === 'crit' ? 950 : 760, easing: 'cubic-bezier(0.2,0.9,0.3,1)', fill: 'both' },
    );
  }

  // ───────────────────────── dialog ─────────────────────────

  private setDialog(v: DialogView | null): void {
    this.view = v;
    this.root.classList.toggle('talking', !!v);
    this.dialog.classList.toggle('hidden', !v);
    this.d.input.uiOpen = !!v || this.menuOpen;
    if (!v) return;
    this.line = 0;
    this.typed = 0;
    this.dialog.setAttribute('aria-label',v.speaker);
    this.dlgName.innerHTML = `${v.speaker}${v.title ? `<small>${v.title}</small>` : ''}`;
    this.dlgChoices.innerHTML = '';
    this.renderLine();
  }

  private choicesShown(): boolean {
    const v = this.view;
    return !!v && this.line >= v.lines.length - 1 && this.typed >= (v.lines[this.line]?.length ?? 0);
  }

  private renderLine(): void {
    const v = this.view;
    if (!v) return;
    const text = v.lines[this.line] ?? '';
    const count=Math.floor(this.typed);
    this.dlgText.textContent = text.slice(0, count);
    this.dlgText.dataset.silent = text.slice(count);
    const done = this.typed >= text.length;
    const last = this.line >= v.lines.length - 1;
    this.dlgMore.classList.toggle('hidden', !(done && !last));
    this.dialog.dataset.ready=done?'yes':'no';
    if (done && last && !this.dlgChoices.childElementCount) {
      const choices = v.choices.length ? v.choices : [{ id: '__bye', label: 'Farewell.', kind: 'bye' as const }];
      choices.forEach((c, i) => {
        const b = el('div', `choice k-${c.kind}`, `<i></i><span>${c.label}</span>${this.layout === 'desk' ? `<kbd>${i + 1}</kbd>` : ''}`);
        b.addEventListener('click', () => this.choose(c.id, c.kind));
        this.dlgChoices.append(b);
      });
    }
  }

  private advance(): void {
    const v = this.view;
    if (!v) return;
    const text = v.lines[this.line] ?? '';
    if (this.typed < text.length) {
      this.typed = text.length;
    } else if (this.line < v.lines.length - 1) {
      this.line++;
      this.typed = 0;
    } else if (!v.choices.length) {
      this.d.rpg.dialog.close();
      return;
    }
    this.renderLine();
  }

  private choose(id: string, kind: string): void {
    const rpg = this.d.rpg;
    if (id === '__bye') {
      rpg.dialog.close();
      return;
    }
    if (kind === 'shop') {
      rpg.dialog.close();
      this.onShop(id.slice(5));
      return;
    }
    if (kind === 'bounty') {
      rpg.dialog.close();
      this.onBounty();
      return;
    }
    rpg.dialog.choose(id);
  }

  // ───────────────────────── frame ─────────────────────────

  update(dt: number): void {
    const d = this.d;
    const rpg = d.rpg;
    const p = d.player;
    const dir = this.director;

    // vitals
    this.danger.update(this.w, this.h, !this.view && !this.menuOpen && !d.input.uiOpen && p.alive);
    const hp = rpg.hp / rpg.maxHp;
    // the fraction alone is not enough: a level-up at full health raises the numbers and leaves the bar where it was
    if (Math.abs(hp - this.hpShown) > 0.001 || rpg.maxHp !== this.maxHpShown) {
      this.hpShown = hp;
      this.maxHpShown = rpg.maxHp;
      this.hpI.style.transform = `scaleX(${Math.max(0, hp)})`;
      this.hpU.style.transform = `scaleX(${Math.max(0, hp)})`;
      this.hpT.textContent = `${Math.ceil(rpg.hp)} / ${rpg.maxHp}`;
      this.vitals.classList.toggle('low', hp < 0.28 && hp > 0);
    }
    const st = p.stamina / p.maxStamina;
    if (Math.abs(st - this.stShown) > 0.004) {
      this.stShown = st;
      this.stI.style.transform = `scaleX(${st})`;
    }
    if (rpg.level !== this.lvlShown) {
      this.lvlShown = rpg.level;
      (this.lvl.firstElementChild as HTMLElement).textContent = String(rpg.level);
    }
    const xp = rpg.xpToNext > 0 ? rpg.xpIntoLevel / rpg.xpToNext : 1;
    if (Math.abs(xp - this.xpShown) > 0.002) {
      this.xpShown = xp;
      this.xpRing.style.strokeDashoffset = String(144.5 * (1 - Math.min(1, xp)));
    }
    if (rpg.marks !== this.marksShown) {
      this.marksShown = rpg.marks;
      this.marks.textContent = `◈ ${rpg.marks}`;
    }
    if (this.xpAccT > 0 && !this.view) {
      this.xpAccT -= dt;
      if (this.xpAccT <= 0 && this.xpAcc > 0) {
        _v.copy(p.pos).setY(p.pos.y + 2.1);
        this.number(_v, `+${Math.round(this.xpAcc)} xp`, 'xp');
        this.xpAcc = 0;
      }
    }
    this.hurtA = Math.max(0, this.hurtA - dt * 1.6);
    this.hurt.style.opacity = this.hurtA > 0.01 ? String(Math.min(1, this.hurtA)) : '0';

    this.updateBoss();
    this.updateCentre(dt);
    this.updateButtons();
    this.updateCross(dt);
    this.updatePlates();

    // The prompt is also the touch button. Make it tappable on the first
    // eligible frame, even when an interaction only lasts a few strides.
    this.updatePrompt();
    this.slowT -= dt;
    if (this.slowT <= 0) {
      this.slowT = 0.2;
      this.updateTracker();
    }
    this.updateHaps();
    this.updateWaypoint();
    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.11;
      this.drawMap();
    }
    if (this.hintT > 0) {
      this.hintT -= dt;
      if (this.hintT <= 0) this.hint.classList.remove('show');
    }
    // dialog typing
    if (this.view) {
      const text = this.view.lines[this.line] ?? '';
      if (this.typed < text.length) {
        this.typed = Math.min(text.length, this.typed + dt * 70);
        this.renderLine();
      }
    }
    void dir;
  }

  private setIcon(s: Slot, icon: string): void {
    if (s.icon === icon) return;
    s.icon = icon;
    for (const b of [s.touch, s.desk]) b.querySelector('svg')!.outerHTML = ICON[icon];
  }
  private setCd(s: Slot, frac: number): void {
    const q = Math.round(frac * 50);
    if (q === s.cd) return;
    s.cd = q;
    for (const b of [s.touch, s.desk]) (b.children[1] as HTMLElement).style.setProperty('--cd', `${q * 2}%`);
  }
  private cls(s: Slot, name: string, on: boolean): void {
    s.touch.classList.toggle(name, on);
    s.desk.classList.toggle(name, on);
  }

  private pipCount = -1;
  private pipOn = -1;
  private tonicShown = -2;

  private updateButtons(): void {
    const d = this.d;
    const p = d.player;
    const fp = p.firstPerson;
    const atk = this.slot('attack');
    const skill = this.slot('skill');
    const dodge = this.slot('dodge');
    const board = this.slot('board');
    const swap = this.slot('swap');
    const use = this.slot('use');
    const ranged = p.rangedClass;
    this.setIcon(atk, fp ? (ranged === 'hawk' ? 'hawk' : ranged === 'flintlock' ? 'pistol' : 'bolt') : (p.meleeClass ?? 'fan'));
    if (fp) {
      this.setIcon(skill, 'aim');
      this.setCd(skill, 0);
      this.cls(skill, 'off', false);
      this.cls(skill, 'gone', false);
    } else {
      const name = p.skillName;
      this.setIcon(skill, name === 'whirl' ? 'whirl' : name === 'slam' ? 'slam' : 'gust');
      this.setCd(skill, 1 - p.skillReady);
      this.cls(skill, 'gone', !name);
    }
    const onBoard = p.mode === 'board';
    // at the tiller of a skiff: jump lifts, dodge sinks, board steps off; no weapons
    const pilot = p.mode === 'vehicle';
    this.cls(atk, 'gone', pilot);
    if (pilot) this.cls(skill, 'gone', true);
    this.setIcon(dodge, pilot ? 'sink' : onBoard ? 'boost' : 'dodge');
    this.cls(dodge, 'cool', onBoard || pilot);
    this.cls(dodge, 'off', pilot ? false : onBoard ? p.boosts <= 0 : p.stamina < 22);
    const pc = onBoard ? p.maxBoosts : 0;
    if (pc !== this.pipCount || p.boosts !== this.pipOn) {
      this.pipCount = pc;
      this.pipOn = p.boosts;
      let h = '';
      for (let i = 0; i < pc; i++) h += `<b class="${i < p.boosts ? 'on' : ''}"></b>`;
      this.pips.innerHTML = h;
    }
    this.cls(board, 'gone', !p.canBoard);
    if (this.fresh === 'board' && onBoard) this.fresh = '';
    if (this.fresh === 'skill' && p.skillReady < 1) this.fresh = '';
    this.cls(board, 'fresh', this.fresh === 'board');
    this.cls(skill, 'fresh', this.fresh === 'skill' && !fp);
    this.setIcon(board, pilot ? 'stepoff' : p.mode === 'dive' ? 'catch' : 'board');
    this.cls(board, 'down', onBoard && false);
    board.touch.style.animation = p.mode === 'dive' ? 'hud-pulse 0.5s infinite' : '';
    this.cls(swap, 'gone', !ranged || pilot);
    const tonic = d.rpg.inventory.nextTonic();
    const n = tonic ? d.rpg.inventory.count(tonic) : 0;
    const any = this.anyTonic();
    if (any !== this.tonicShown) {
      this.tonicShown = any;
      this.tonicN.textContent = String(any);
      this.cls(use, 'off', any <= 0);
    }
    void n;
    this.setCd(use, Math.min(1, d.rpg.inventory.tonicCooldown() / 12));
  }

  private anyTonic(): number {
    const inv = this.d.rpg.inventory;
    return inv.count('tonic_minor') + inv.count('tonic') + inv.count('tonic_major');
  }

  private crossOn = false;
  private pumpShown = -1;

  private updateCross(dt: number): void {
    const p = this.d.player;
    const rig = this.d.rig;
    const on = rig.fp > 0.6 && p.firstPerson;
    if (on !== this.crossOn) {
      this.crossOn = on;
      this.cross.classList.toggle('on', on);
    }
    if (!on) return;
    const hs = Math.hypot(p.vel.x, p.vel.z);
    const gap = 5 + hs * 1.1 + (1 - rig.ads) * 4 + (p.grounded ? 0 : 6);
    this.cross.style.setProperty('--gap', `${gap.toFixed(1)}px`);
    const max = p.maxPumps;
    const f = p.rangedClass === 'crossbow' ? p.pumps / max : 0;
    if (f !== this.pumpShown) {
      this.pumpShown = f;
      this.crossRing.style.strokeDashoffset = String(163.4 * (1 - f));
      this.cross.classList.toggle('full', f >= 1);
    }
    this.hitT = Math.max(0, this.hitT - dt);
    this.cross.classList.toggle('hit', this.hitT > 0);
  }

  private updatePlates(): void {
    const d = this.d;
    const cam = d.rig.camera.position;
    const list = d.combat.enemies;
    let used = 0;
    for (let i = 0; i < list.length && used < this.plates.length; i++) {
      const e = list[i];
      if (!e.alive || e.rank === 'boss' || e.state === 'dying' || e.state === 'dead') continue;
      const dist = e.pos.distanceTo(cam);
      if (dist > 42 || (!e.engaged && e.hp >= e.maxHp && dist > 16)) continue;
      _v.copy(e.pos).setY(e.pos.y + e.height + 0.25);
      this.project(_v, this.scr);
      if (!this.scr.ok || this.scr.x < -40 || this.scr.x > this.w + 40 || this.scr.y < 0 || this.scr.y > this.h) continue;
      const pl = this.plates[used++];
      if (pl.e !== e) {
        pl.e = e;
        pl.name.innerHTML = `<em>${e.level}</em>${e.name}`;
        const cls = e.rank === 'rare' ? 'plate rare' : e.rank === 'elite' ? 'plate elite' : 'plate';
        pl.cls = cls;
        pl.root.className = cls;
      } else if (pl.root.className !== pl.cls) pl.root.className = pl.cls;
      pl.root.style.transform = `translate(${this.scr.x.toFixed(1)}px,${this.scr.y.toFixed(1)}px)`;
      pl.bar.style.transform = `scaleX(${Math.max(0, e.hp / e.maxHp).toFixed(3)})`;
    }
    for (let i = used; i < this.plates.length; i++) {
      const pl = this.plates[i];
      if (pl.e) {
        pl.e = null;
        pl.root.className = 'plate hidden';
      }
    }
  }

  private updateTracker(): void {
    const q = this.d.rpg.trackedActivity;
    if (!q) {
      if (this.trackKey !== '') {
        this.trackKey = '';
        this.tracker.classList.add('hidden');
      }
      return;
    }
    let key = q.id + q.stepIndex;
    if (this.bossShown?.kind === 'grask' && q.id === 'mq09') {
      const caught = this.bossShown.fx.anchorCaught;
      const cue = caught ? 'Anchor caught. Strike now!' :
        !this.d.rpg.flag('gull_louvers') ? 'Lure his anchor over the brass ring' : '';
      if (cue) {
        if (this.trackKey !== cue) {
          this.trackKey = cue;
          this.tracker.innerHTML = `<p class="${caught ? 'way' : ''}">${cue}</p>`;
          this.tracker.classList.remove('hidden');
        }
        return;
      }
    }
    for (const o of q.objectives) key += `|${o.have}/${o.need}${o.done ? 'x' : ''}`;
    if (q.timeLeft !== null) key += q.timeLeft;
    // the objective is across the sky: the tracker says which way leads there
    const wp = this.director?.waypoint;
    const way = wp && wp.kind && !wp.onWay ? wp.label : '';
    // at the place and something holds it (a shrine's warden): say so
    const hold = wp && !wp.kind && wp.hold ? `Defeat the ${wp.hold} that holds it` : '';
    key += '>' + way + hold;
    if (key === this.trackKey) return;
    this.trackKey = key;
    let h = `<h4>${q.title}${q.timeLeft !== null ? `<small>${q.timeLeft}s</small>` : ''}</h4>`;
    for (const o of q.objectives) {
      if (o.optional && o.done) continue;
      h += `<p class="${o.done ? 'done' : ''}">${o.text}${o.need > 1 ? ` <b>${o.have}/${o.need}</b>` : ''}</p>`;
    }
    if (way) h += '<p class="way">' + way + '</p>';
    if (hold) h += '<p class="way hold">' + hold + '</p>';
    this.tracker.innerHTML = h;
    this.tracker.classList.remove('hidden');
  }

  // ───────────────────────── happenings ─────────────────────────

  private hapCard(): HapCard {
    const root = el('div', 'hapcard hidden', '<h5><span></span><time></time></h5><div class="clock"><i></i></div><p><span></span> <b></b></p><div class="tiers"></div>');
    const h5 = root.children[0];
    const obj = root.children[2] as HTMLElement;
    return {
      root,
      title: h5.children[0] as HTMLElement,
      time: h5.children[1] as HTMLElement,
      bar: root.querySelector('.clock i')!,
      obj,
      objText: obj.children[0] as HTMLElement,
      count: obj.children[1] as HTMLElement,
      tiers: root.children[3] as HTMLElement,
      pips: [],
      id: '',
      timeLeft: -1,
      have: -1,
      need: -1,
      tier: -2,
    };
  }

  /** Cards follow rpg.happenings.version, which ticks once a second while any runs. */
  private updateHaps(): void {
    const h = this.d.rpg.happenings;
    const nextTie = this.director?.ferryWatch?.nextTie ?? null;
    if (h.version === this.hapV && nextTie === this.nextTie) return;
    this.nextTie = nextTie;
    this.hapV = h.version;
    const list = h.active.length > 1 ? urgentFirst(h.active) : h.active;
    for (let i = 0; i < this.haps.length; i++) this.fillHap(this.haps[i], list[i] ?? null);
    const more = list.length - this.haps.length;
    this.hapMore.classList.toggle('hidden', more <= 0);
    if (more > 0) this.hapMore.textContent = `+${more} more happening${more > 1 ? 's' : ''}`;
  }

  private fillHap(c: HapCard, v: HappeningView | null): void {
    if (!v) {
      if (c.id) {
        c.id = '';
        c.root.classList.add('hidden');
      }
      return;
    }
    const fresh = c.id !== v.id;
    if (fresh) {
      c.id = v.id;
      c.title.textContent = v.title;
      c.objText.textContent = v.objectiveText;
      const graded = v.tiers.length > 1;
      c.tiers.classList.toggle('hidden', !graded);
      c.tiers.innerHTML = graded ? v.tiers.map((t) => `<span>${t.name}<em>${t.at}</em></span>`).join('') : '';
      c.pips = [...c.tiers.children] as HTMLElement[];
      c.timeLeft = c.have = c.need = -1;
      c.tier = -2;
      c.root.classList.remove('hidden');
    }
    if (v.id === 'ferry_watch' && this.nextTie) {
      const ties = this.director!.ferryWatch!;
      const secured = ties.bowTied || ties.sternTied ? 1 : 0;
      const label = `Lash the ${this.nextTie} tie (${secured}/2) or drive off raiders`;
      if (c.objText.textContent !== label) c.objText.textContent = label;
    }
    if (v.timeLeft !== c.timeLeft) {
      c.timeLeft = v.timeLeft;
      c.time.textContent = clock(v.timeLeft);
      c.root.classList.toggle('urgent', v.timeLeft <= HAP_URGENT);
      // the shown whole second runs from timeLeft down to timeLeft − 1: glide there over that second
      const to = `scaleX(${(Math.max(0, v.timeLeft - 1) / v.duration).toFixed(4)})`;
      if (fresh) {
        c.bar.style.transition = 'none';
        c.bar.style.transform = `scaleX(${(v.timeLeft / v.duration).toFixed(4)})`;
        void c.bar.offsetWidth;
        c.bar.style.transition = '';
      }
      c.bar.style.transform = to;
    }
    if (v.have !== c.have || v.need !== c.need) {
      const up = !fresh && v.have > c.have;
      c.have = v.have;
      c.need = v.need;
      c.count.textContent = `${v.have}/${v.need}`;
      c.obj.classList.toggle('done', v.have >= v.need);
      if (up) c.count.animate([{ transform: 'scale(1.45)', color: '#fff8ea' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(0.2,0.9,0.3,1)' });
    }
    if (v.tier !== c.tier) {
      const was = c.tier;
      c.tier = v.tier;
      tierPips(v.tiers, v.tier).forEach((p, i) => {
        const s = c.pips[i];
        if (!s) return;
        s.className = p.on ? 'on' : p.next ? 'next' : '';
        if (p.on && i > was && !fresh) s.animate([{ transform: 'scale(1.5)', filter: 'brightness(1.8)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(0.2,0.9,0.3,1)' });
      });
    }
  }

  private updatePrompt(): void {
    const it = this.director?.prompt ?? null;
    // A string can change pitch and a lift can change direction while
    // the rider is still in reach of the very same control.
    const key = it ? `${it.kind}:${it.id}:${this.layout}:${it.verb}:${it.name}` : '';
    if (key === this.promptKey) return;
    this.promptKey = key;
    this.prompt.classList.toggle('hidden', !it);
    if (!it) return;
    const icon = it.kind === 'npc' ? 'talk' : it.kind === 'shrine' ? 'shrine' : it.kind === 'chest' ? 'chest' : it.kind === 'bell' ? 'bell' : 'hand';
    this.promptIcon.innerHTML = this.layout === 'desk' ? 'F' : ICON[icon];
    this.promptText.innerHTML = `<b>${it.verb}</b> <span>${it.name}</span>`;
  }

  private bossShown: Enemy | null = null;

  private updateBoss(): void {
    const b = this.director?.boss ?? null;
    if (b !== this.bossShown) {
      this.bossShown = b;
      this.slowT = 0;
      this.root.classList.toggle('duel', !!b);
      this.boss.classList.toggle('hidden', !b);
      if (b) this.bossName.textContent = b.name;
    }
    if (!b) return;
    this.bossI.style.transform = `scaleX(${Math.max(0, b.hp / b.maxHp).toFixed(3)})`;
    this.bossPoise.style.transform = `scaleX(${(b.fx.poise ?? 1).toFixed(2)})`;
  }

  private updateWaypoint(): void {
    const wp = this.director?.waypoint ?? null;
    if (!wp || this.view) {
      this.wp.classList.add('hidden');
      return;
    }
    const p = this.d.player.pos;
    const dist = wp.pos.distanceTo(p);
    // A room's navigation target can sit right on the opponent's
    // face. Keep other objectives, e.g. a collar on the dragon.
    const fightingHere = this.bossShown?.kind === 'grask' && !wp.kind &&
      this.d.rpg.trackedActivity?.id === 'mq09' && dist < 24;
    if (dist < (wp.near ?? 5) || fightingHere) {
      this.wp.classList.add('hidden');
      return;
    }
    _v.copy(wp.pos).setY(wp.pos.y + 2.4);
    const cam = this.d.rig.camera;
    _v.project(cam);
    let x = _v.x;
    let y = _v.y;
    const behind = _v.z > 1;
    if (behind) {
      x = -x;
      y = -y;
    }
    // keep it on screen: clamp to an inset frame, pushing it to the edge when behind
    const mx = 1 - 44 / this.w;
    const my = 1 - 120 / this.h;
    const over = Math.max(Math.abs(x) / mx, Math.abs(y) / my);
    if (behind || over > 1) {
      const k = behind ? 1 / Math.max(over, 1e-3) : 1 / over;
      x *= k;
      y *= k;
    }
    this.wp.classList.remove('hidden');
    this.wp.classList.toggle('way', !!wp.kind);
    this.wp.style.transform = `translate(${((x * 0.5 + 0.5) * this.w).toFixed(1)}px,${((-y * 0.5 + 0.5) * this.h).toFixed(1)}px)`;
    const txt = `${Math.round(dist)}m`;
    if (this.wpText.textContent !== txt) this.wpText.textContent = txt;
  }

  private drawMap(): void {
    const c = this.mapCtx;
    const S = this.mapCanvas.width;
    const d = this.d;
    const p = d.player.pos;
    const yaw = d.rig.yaw;
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const range = this.layout === 'desk' ? 150 : 110;
    const k = S / 2 / range;
    const tx = (wx: number, wz: number): [number, number] => {
      const dx = wx - p.x;
      const dz = wz - p.z;
      return [S / 2 + (-dx * cy + dz * sy) * k, S / 2 - (dx * sy + dz * cy) * k];
    };
    c.clearRect(0, 0, S, S);
    const g = c.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,214,170,0.5)');
    g.addColorStop(1, 'rgba(120,72,120,0.55)');
    c.fillStyle = g;
    c.fillRect(0, 0, S, S);
    // islands: below first (dim), then level, then above (outlined)
    const isl = d.world.islands;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < isl.length; i++) {
        const def = isl[i].def;
        const dy = def.y - p.y;
        const band = dy < -30 ? 0 : dy > 30 ? 2 : 1;
        if (band !== pass) continue;
        const ddx = def.x - p.x;
        const ddz = def.z - p.z;
        if (ddx * ddx + ddz * ddz > (range + def.r) * (range + def.r)) continue;
        const [x, y] = tx(def.x, def.z);
        c.beginPath();
        c.arc(x, y, def.r * k * 0.96, 0, 6.283);
        if (band === 0) {
          c.fillStyle = 'rgba(96,60,104,0.5)';
          c.fill();
        } else if (band === 1) {
          c.fillStyle = 'rgba(214,232,150,0.92)';
          c.fill();
          c.lineWidth = Math.max(1, S * 0.012);
          c.strokeStyle = 'rgba(120,92,96,0.8)';
          c.stroke();
        } else {
          c.lineWidth = Math.max(1, S * 0.014);
          c.strokeStyle = 'rgba(255,244,222,0.75)';
          c.setLineDash([S * 0.03, S * 0.03]);
          c.stroke();
          c.setLineDash([]);
        }
      }
    }
    const dot = (wx: number, wz: number, r: number, fill: string, clamp = false): void => {
      let [x, y] = tx(wx, wz);
      const ox = x - S / 2;
      const oy = y - S / 2;
      const dd = Math.hypot(ox, oy);
      const lim = S / 2 - r - 2;
      if (dd > lim) {
        if (!clamp) return;
        x = S / 2 + (ox / dd) * lim;
        y = S / 2 + (oy / dd) * lim;
      }
      c.beginPath();
      c.arc(x, y, r, 0, 6.283);
      c.fillStyle = fill;
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = 'rgba(58,30,62,0.9)';
      c.stroke();
    };
    const en = d.combat.enemies;
    for (let i = 0; i < en.length; i++) if (en[i].alive && en[i].engaged) dot(en[i].pos.x, en[i].pos.z, S * 0.022, '#ff6a4a');
    const marks = this.director?.questMarkers();
    if (marks) for (const m of marks) dot(m.pos.x, m.pos.z, S * 0.032, m.kind === 'questTurnIn' ? '#86f2ff' : '#f8d27e');
    const wp = this.director?.waypoint;
    if (wp) {
      const [x0, y0] = tx(wp.pos.x, wp.pos.z);
      const ox = x0 - S / 2;
      const oy = y0 - S / 2;
      const dd = Math.hypot(ox, oy);
      const lim = S / 2 - S * 0.07;
      const x = dd > lim ? S / 2 + (ox / dd) * lim : x0;
      const y = dd > lim ? S / 2 + (oy / dd) * lim : y0;
      const r = S * 0.05;
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillStyle = '#f8d27e';
      c.strokeStyle = '#fff8ea';
      c.lineWidth = 2;
      c.fillRect(-r / 2, -r / 2, r, r);
      c.strokeRect(-r / 2, -r / 2, r, r);
      c.restore();
    }
    // the player: an arrow pointing the way they face
    const a = d.player.yaw - yaw;
    c.save();
    c.translate(S / 2, S / 2);
    c.rotate(-a);
    const r = S * 0.07;
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.72, r * 0.8);
    c.lineTo(0, r * 0.4);
    c.lineTo(-r * 0.72, r * 0.8);
    c.closePath();
    c.fillStyle = '#fff8ea';
    c.strokeStyle = '#3b2340';
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    c.restore();
  }
}
