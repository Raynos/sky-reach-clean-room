/**
 * The HUD: touch controls, vitals, quest tracker, minimap, nameplates,
 * damage numbers, prompts, banners and dialog. Three layouts from one DOM:
 * phone portrait, phone landscape and desktop.
 */
import { Vector3 } from 'three';
import './hud.css';
import './story.css';
import './exploration.css';
import { dial, wish } from './chart/dial';
import { returnCrest, returnNote } from './recovery';
import { DangerWings } from './danger';
import { FieldSigns, jobPin } from './field';
import { waypointFrame } from './waypoint';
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

function hasInvitation(id: string): boolean {
  return id === 'merchant_balloon' || id === 'mossback_song' || id === 'starfall';
}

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
  readonly respawnSite?: string;
  readonly ferryWatch?: { readonly nextTie: 'bow' | 'stern' | null; readonly bowTied: boolean; readonly sternTied: boolean };
  prompt: Interactable | null;
  boss: Enemy | null;
  /** With `kind` set, `pos` is the way to take next (a bridge, a wind) and `label` names it. */
  waypoint: { pos: Vector3; label: string; near?: number; kind?: string | null; wayId?: string | null; onWay?: boolean; hold?: string; instruction?: string; collar?: number } | null;
  use(it: Interactable): void;
  questMarkers(): readonly { pos: Vector3; npcId: string; kind: string; markerY?: number; availableAt?: number|null }[];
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
  onMenu: (name: 'bag' | 'quests' | 'map' | 'menu' | 'char' | 'reach', callId?: string) => void = () => {};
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
  private vitalsT = 5;
  private restingT = 0;
  private newsT = 0;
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
  private signs: FieldSigns;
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
  private tonicDesk: HTMLElement;
  private flight: HTMLElement;
  private pace: HTMLElement;
  private jets: HTMLElement;
  private nextSpeed = 0;
  private speedValue = -1;
  private catchSeen = false;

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
    this.tracker.addEventListener('click', () => this.onMenu(this.d.rpg.reach.following ? 'reach' : 'quests'));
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
      b.title = { bag: 'Bag', quests: 'Quests', char: 'Equipment', menu: 'Settings' }[name];
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', () => this.onMenu(name));
      menus.append(b);
    }
    const inbox = el('button','mbtn reach-post',ICON.talk+'<kbd>Y</kbd><i class="dot"></i>') as HTMLButtonElement;
    inbox.type = 'button';
    inbox.setAttribute('data-ui','');
    inbox.addEventListener('click',()=>this.onMenu('reach'));
    const badge = (unread:number) => {
      inbox.title = unread ? 'New call on the Reach' : 'Calls and log';
      inbox.setAttribute('aria-label', inbox.title);
      inbox.classList.toggle('waiting', unread > 0);
    };
    d.rpg.core.bus.on('reachChanged',e=>badge(e.unread));
    badge(d.rpg.reach.unread);
    menus.append(inbox, this.marks);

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
    this.wp = el('div','wp hidden',`<i></i><span></span><svg viewBox="0 0 28 28" aria-hidden="true">
      <path d="M1 12L14 2L27 12L14 8Z"/>
      <path d="M19 25V12A6 6 0 0 0 7 12V15M2 11L7 16L12 11" fill="none" stroke-width="3"/>
    </svg>`);
    this.wpText = this.wp.children[1] as HTMLElement;
    this.feed = el('div', 'feed');
    this.hint = el('div', 'hint');
    this.hurt = el('div', 'hurt');
    this.veil = el('div', 'veil', returnCrest);
    this.veil.setAttribute('role', 'status');

    // ── nameplates & numbers ──
    this.signs = new FieldSigns(d);
    const plates = this.signs.node;
    const nums = el('div','nums');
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
    this.tonicDesk = el('span', 'n', '0');
    this.slot('use').touch.append(this.tonicN);
    this.slot('use').desk.append(this.tonicDesk);
    this.flight = el('div','flight-pace hidden',`<svg viewBox="0 0 28 18" fill="currentColor">
      <path d="M0 5Q9 2 22 2L17 5Q10 4 0 5M3 11L27 6 20 11Z M3 14L19 13 14 16Z"/>
    </svg><strong>0</strong><small>m/s</small><i></i>`);
    this.pace = this.flight.querySelector('strong')!;
    this.jets = this.flight.querySelector('i')!;
    bars.append(this.flight);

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
      this.signs.hit(e.enemy);
      this.number(e.pos, Math.round(e.amount).toString(), e.crit ? 'crit' : '');
      if (e.tag === 'bolt' || e.tag === 'spark' || e.tag === 'hawk') this.hitT = 0.14;
    });
    let lastBlow: unknown, lost = 0, caught = false;
    bus.on('playerDamaged', (e) => {
      if(e.hp <= 0)lastBlow=e.source;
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
      if (e.kind === 'loot' || e.kind==='level') return;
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
      this.root.classList.remove('hapnote', 'headline', 'resting', 'exploring');
      this.vitalsT=5;
      this.restingT=this.newsT=0;
      lastBlow=undefined; lost=0; caught=false;
      this.veil.classList.remove('show');
      this.root.classList.remove('returning');
      this.catchSeen=false;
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
    const recovery = () => {
      const site = this.director?.respawnSite ?? d.rpg.lastShrine;
      const note = returnNote(lastBlow, lost, site, caught);
      this.veil.querySelector('small')!.textContent = note.heading;
      this.veil.querySelector('b')!.textContent = note.cause;
      this.veil.querySelector('span')!.textContent = note.tip;
    };
    // HUD and Director can subscribe in either order. A lethal hit and its
    // return are nested bus emissions. Both stick to the one clock.
    const cost = (e: { marksLost: number }) => {
      lost = e.marksLost;
      if (this.veil.classList.contains('show')) recovery();
    };
    bus.on('cloudCaught', cost);
    bus.on('playerDied', cost);
    bus.on('respawnBegin', (e) => {
      caught = e.reason === 'fell';
      recovery();
      this.veil.style.setProperty('--awake', e.seconds + 's');
      this.veil.classList.toggle('cloud', caught);
      this.veil.classList.add('show');
      this.root.classList.add('returning');
    });
    bus.on('playerRespawned', () => {
      this.veil.classList.remove('show');
      this.root.classList.remove('returning');
      // At 700 ms the cloud ride is too quick to read the loss reliably.
      if (caught && lost) this.toast(`Cloud catch  ·  −${lost} ${lost === 1 ? 'mark' : 'marks'}`, 'var(--gold)');
      lastBlow = undefined;
      lost = 0;
      caught = false;
    });
    bus.on('bossEngaged', () => this.boss.classList.remove('hidden'));
    bus.on('happeningStarted', (e) => {
      // Personal invitations already have a portrait, story and a reply
      // in Calls. The field needs only the name, clock and a way in.
      if (hasInvitation(e.id)) return;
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
    if (!warning && this.feed.firstElementChild?.classList.contains('warning')) return;
    const t = el('div');
    if (warning) t.className = 'warning';
    t.textContent = text;
    if (color) t.style.setProperty('--c', color);
    t.addEventListener('animationend', () => t.remove());
    this.feed.prepend(t);
    while (this.feed.childElementCount > 1) this.feed.lastElementChild!.remove();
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
    if (this.bossShown || this.root.classList.contains('fighting')) return;
    if (this.newsT > 0) {
      this.newsT -= dt;
      if (this.newsT <= 0) {
        this.root.classList.remove('headline');
        this.banner.classList.remove('show');
        this.note.classList.remove('show');
      }
    }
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
    this.newsT = c.sub ? (quick ? 5 : 6.6) : quick ? 2.2 : c.place ? 4.2 : 3.5;
    this.root.classList.add('headline');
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
    // Damage to the Warden leaves by the left shoulder, a hit on
    // a foe leaves by the right. Keep both clear of the level ribbon.
    const side=cls==='me'||cls==='heal'?-1:1;
    const gap=side<0?69:56;
    const x=Math.min(this.w-58,Math.max(14,
      this.scr.x + gap*side + (Math.random()-.5)*21 - 8));
    const y = this.scr.y - 18 + (Math.random() - 0.5) * 26;
    const dx = side * (11+Math.random()*13);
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

  /** The actor reads at her own pace, even if the page is revealed
   * instantly. Advancing the conversation changes both at once. */
  get spokenLine(): string { return this.view?.lines[this.line] ?? ''; }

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
    if (this.layout === 'desk' && !d.input.uiOpen && d.input.pressed('quiet')) {
      const on = this.root.classList.toggle('quiet');
      if (on) this.toast('Quiet exploration  ·  U to restore the HUD');
    }
    const fighting = !!dir?.boss || d.player.firstPerson ||
      d.combat.enemies.some(e=>e.engaged && e.alive && e.pos.distanceToSquared(p.pos)<40**2);
    this.root.classList.toggle('fighting',fighting);
    this.root.classList.toggle('threat',fighting || hp < .4 || rpg.inCombat);
    this.updateExploration(dt, hp, fighting);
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
    this.updateSpeed(dt);
    this.updateCross(dt);
    this.signs.update(dt,this.w,this.h,dir,this.layout==='desk',fighting,this.danger.tells);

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

  /** Clear the skyline on a quiet walk. Keep flight speed, an injured
   * rider's reserves and every hit target available without a mode switch. */
  private updateExploration(dt: number, hp: number, fighting: boolean): void {
    const {player, rpg, input} = this.d;
    const changed = rpg.level !== this.lvlShown || rpg.maxHp !== this.maxHpShown ||
      (rpg.xpToNext > 0 && Math.abs(rpg.xpIntoLevel / rpg.xpToNext - this.xpShown) > .002);
    if (changed || this.view || this.menuOpen) this.vitalsT = 4.5;
    else if (fighting || rpg.inCombat || player.mode !== 'foot' || player.launched || !player.grounded ||
        hp < .999 || player.stamina < player.maxStamina - .1 || player.isSwinging) {
      this.vitalsT = Math.max(this.vitalsT, 2.65);
    } else this.vitalsT -= dt;
    const exploring = this.vitalsT <= 0;
    this.root.classList.toggle('exploring', exploring);
    this.restingT = !exploring || Math.hypot(input.move.x, input.move.y) > .08 ? 0 : this.restingT + dt;
    this.root.classList.toggle('resting', this.restingT > 1.15);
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

  /** Same read for both hands. Use the resulting velocity, including
   * lift and fall, so a dive into a catch never reads as a stop. */
  private updateSpeed(dt:number):void {
    const p=this.d.player;
    const catching=p.mode==='dive' && p.canBoard;
    const active=catching || p.mode==='board' || p.mode==='vehicle';
    this.flight.classList.toggle('hidden', !active);
    if(!active){
      this.nextSpeed=0;
      return;
    }
    if(catching && !this.catchSeen){
      this.catchSeen=true;
      this.flight.classList.add('catch');
      this.jets.textContent=this.layout==='desk'?'R · Catch':'Catch';
    }else if(!catching){
      this.flight.classList.remove('catch');
    }
    this.flight.classList.toggle('boost',p.boostT>0);
    this.nextSpeed-=dt;
    if(this.nextSpeed>0)return;
    this.nextSpeed=.117;
    const speed=Math.round(p.vel.length());
    if(speed!==this.speedValue){
      this.speedValue=speed;
      this.pace.textContent=String(speed);
      this.flight.style.setProperty('--speed',Math.min(1,speed/38).toFixed(3));
    }
  }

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
      this.jets.innerHTML = h;
    }
    this.cls(board, 'gone', !p.canBoard);
    if (this.fresh === 'board' && onBoard) this.fresh = '';
    if (this.fresh === 'skill' && p.skillReady < 1) this.fresh = '';
    this.cls(board, 'fresh', this.fresh === 'board');
    this.cls(skill, 'fresh', this.fresh === 'skill' && !fp);
    this.setIcon(board, pilot ? 'stepoff' : p.mode === 'dive' ? 'catch' : 'board');
    this.cls(board, 'riding', onBoard);
    board.touch.style.animation = p.mode === 'dive' ? 'hud-pulse 0.5s infinite' : '';
    this.cls(swap, 'gone', !ranged || pilot);
    this.cls(swap, 'fresh', !!this.director?.waypoint?.collar && !fp);
    const tonic = d.rpg.inventory.nextTonic();
    const n = tonic ? d.rpg.inventory.count(tonic) : 0;
    const any = this.anyTonic();
    if (any !== this.tonicShown) {
      this.tonicShown = any;
      this.tonicN.textContent = this.tonicDesk.textContent = String(any);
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
    const collar = this.director?.waypoint?.collar;
    if (collar && q.id === 'mq10') {
      const swap = this.d.input.scheme === 'gamepad' ? 'D-pad up' : this.layout === 'desk' ? 'X' : 'Swap';
      const cue = this.d.player.firstPerson ? 'Shoot the bright collar' : swap + ' · Draw the crossbow';
      key = `${cue} ${collar}`;
      if (this.trackKey !== key) {
        this.trackKey = key;
        this.tracker.innerHTML = `<p class="way">${cue} <b>${collar}/3</b></p>`;
        this.tracker.classList.remove('hidden');
      }
      return;
    }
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
    const way = wp?.kind ? (wp.onWay ? '' : wp.label) : wp?.instruction ?? '';
    // at the place and something holds it (a shrine's warden): say so
    const hold = wp && !wp.kind && wp.hold ? `Defeat ${wp.hold}` : '';
    key += '>' + way + hold;
    if (key === this.trackKey) return;
    this.trackKey = key;
    let h = `<h4>${q.title}${q.timeLeft !== null ? `<small>${q.timeLeft}s</small>` : ''}</h4>`;
    // Only one unfinished line fits the narrow tracker. A bonus crossing
    // must not replace the destination the compass actually points to.
    const ordered = [...q.objectives].sort((a,b) => Number(a.optional) - Number(b.optional));
    for (const o of ordered) {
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
    root.addEventListener('click', () => {
      const id = root.dataset.call;
      if (!id) return;
      if (this.d.rpg.reach.calls.some(c => c.active && c.id === id)) this.onMenu('map', id);
      else this.onMenu('reach');
    });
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
      const hasCall = hasInvitation(v.id);
      c.root.classList.toggle('call', hasCall);
      c.root.toggleAttribute('data-ui', hasCall);
      if (hasCall) c.root.dataset.call = v.id;
      else delete c.root.dataset.call;
      c.root.title = hasCall ? 'Show on map' : v.title;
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
      c.root.classList.toggle('participating', v.have > 0);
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
    const focus = this.director?.prompt;
    const it = focus?.kind === 'npc' && this.d.player.firstPerson ? null : focus ?? null;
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
    const active = this.d.rpg.trackedActivity?.id;
    const fightingHere = !wp.kind && !wp.collar && (
      (this.bossShown?.kind === 'grask' && active === 'mq09' && dist < 24) ||
      (this.bossShown?.kind === 'vane' && active === 'mq10' && dist < 44));
    if (dist < (wp.near ?? 5) || fightingHere) {
      this.wp.classList.add('hidden');
      return;
    }
    _v.copy(wp.pos);
    if (!wp.collar) _v.y += 2.4;
    const cam = this.d.rig.camera;
    _v.project(cam);
    const behind = _v.z > 1;
    // At the plane of the lens the perspective divide is singular.
    const sx=Number.isFinite(_v.x)?Math.max(-1e4,Math.min(1e4,_v.x)):0;
    const sy=Number.isFinite(_v.y)?Math.max(-1e4,Math.min(1e4,_v.y)):0;
    const {x,y,away,turn,angle} = waypointFrame(this.w,this.h,this.layout,behind?-sx:sx,sy,behind);
    this.wp.classList.remove('hidden');
    this.wp.classList.toggle('way', !!wp.kind);
    this.wp.classList.toggle('collar', !!wp.collar);
    this.wp.classList.toggle('turn',turn);
    this.wp.classList.toggle('edge',away);
    this.wp.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if(away) this.wp.style.setProperty('--aim',turn?(angle>0?'scaleX(-1)':'none'):'rotate('+angle.toFixed(3)+'rad)');
    const txt = wp.collar ? 'Collar' : `${Math.round(dist)} m`;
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
    const soaring=d.player.mode!=='foot';
    const range=this.layout==='desk'?(soaring?117:75):(soaring?86:58);
    const k = S / 2 / range;
    const tx = (wx: number, wz: number): [number, number] => {
      const dx = wx - p.x;
      const dz = wz - p.z;
      return [S / 2 + (-dx * cy + dz * sy) * k, S / 2 - (dx * sy + dz * cy) * k];
    };
    const wp = this.director?.waypoint;
    dial(c,S,p,yaw,range,d.world.islands,d.ways??[],wp?.wayId);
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
    for(const call of d.rpg.reach.calls){
      if (!call.active || call.reply !== 'meet') continue;
      const loc = d.sites.get(call.site)?.pos;
      if (loc) dot(loc.x,loc.z,S*.035,'#ffadd9',true);
    }
    const marks = this.director?.questMarkers();
    if (marks) for (const m of marks) {
      const [x,y]=tx(m.pos.x,m.pos.z);
      const size=S*(this.layout==='desk'?.041:.074);
      const r=S*.5-size-2;
      if((x-S*.5)**2+(y-S*.5)**2<r*r)jobPin(c,m.kind,x,y,size);
    }
    if(wp){
      const [x,y]=tx(wp.pos.x,wp.pos.z);
      wish(c,S,x,y,wp.pos.y-p.y);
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
