/**
 * Full-screen menus: bag + equipment, character, quest journal, world map,
 * shop, bounty board and settings. One overlay appended to `#hud`, one screen
 * at a time. Screens rebuild on open and on the rpg events that matter to
 * them, never per frame.
 *
 *   const menus = createMenus({ root: hudRoot, rpg, director, world, sites, player, input, audio, ... });
 *   menus.onChange = (open) => { game.paused = open; ... };
 *   // each frame (real dt, also while paused): menus.update(real)
 *   hud.onMenu = (n) => menus.toggle(n); hud.onShop = (id) => menus.open('shop', id); hud.onBounty = () => menus.open('bounty');
 */
import './menus.css';
import './chart/chart.css';
import { ChartPaint, rim, skyChart } from './chart/terrain';
import { jobPin } from './field';
import { vessel, windRose } from './chart/miniatures';
import { bearingText, bridges, itinerary, legText, routeState, section } from './chart/course';
import type { Way } from '../world/ways';
import type { IslandDef } from '../world/island';
import type { ChartRoute } from '../game/director/chart';
import { KITEWICK_HOME } from '../world/kitewickRoutes';
import { Inspection } from './inspection';
import { Impressions, Sitting } from './sittings';
import { ReachHistory, reachTabs, type ReachTab } from './reach';
import type { ReachCall } from '../game/rpg/reach';
import { Vector3, type WebGLRenderer } from 'three';
import type { Rpg, InvSlotView, QuestLogEntry, BountyView, ShopItemView } from '../game/rpg';
import { ITEMS, type EquipSlot, type ItemDef, type ItemStats } from '../game/data/items';
import { SIGHTINGS } from '../game/data/sightings';
import { QUESTS } from '../game/data/quests';
import { CHIME_QUEST } from '../game/rpg/ora';
import { NPCS } from '../game/data/npcs';
import { wieldedPower } from '../game/rpg/progression';
import { PLACE_NAMES } from '../world/names';
import type { AimMode, InputSettings, Scheme } from '../core/input';
import type { AudioSettings, SfxName } from '../core/audio';
import { ICON, itemIcon } from './icons';

// ───────────────────────── public types ─────────────────────────

export type MenuName = 'bag' | 'char' | 'quests' | 'map' | 'settings' | 'shop' | 'bounty' | 'reach';
/** `'menu'` (the Esc / gear button) is an alias for settings. */
export type MenuRequest = MenuName | 'menu';
export type MenuLayout = 'portrait' | 'landscape' | 'desk';
export type QualityName = 'low' | 'mid' | 'high';

/** What the map needs from an island (the real world Island satisfies it). */
export interface MenuIsland {
  readonly def: Partial<Pick<IslandDef,'hole' | 'paths' | 'biome' | 'ponds'>> & {
    readonly id: string;
    readonly name?: string;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly r: number;
    readonly tier: string;
  };
  /** Rim point at angle `th` (rr = 1: the coastline). */
  pointAt(th: number, rr: number): { x: number; z: number };
}

export interface MenuDirector {
  chartRoute?(): ChartRoute | null;
  reachDestination(call: Readonly<ReachCall>, out: Vector3): string | null;
  readonly discovered: ReadonlySet<string>;
  readonly waypoint: { readonly pos: Vector3; label: string } | null;
  readonly respawning?: boolean;
  questMarkers(): readonly { pos: Vector3; npcId: string; kind: string }[];
  shrinePoint(out: Vector3, shrine?: string): number;
  save(): boolean;
  reset(): void;
}

export interface MenuSites {
  get(id: string): { pos: Vector3 } | undefined;
  readonly interactables: readonly { id: string; kind: string; pos: Vector3; name: string }[];
}

export interface MenuPlayer {
  readonly pos: Vector3;
  readonly yaw: number;
  teleport(p: Vector3, yaw?: number): void;
}

export interface MenuInput {
  scheme: Scheme;
  settings: InputSettings;
  readonly gyroAvailable: boolean;
  enableGyro(): Promise<boolean>;
  pressed(a: 'menu' | 'bag' | 'quests' | 'map' | 'char' | 'reach'): boolean;
}

export interface MenuAudio {
  settings: AudioSettings;
  applySettings(): void;
  play(name: SfxName): void;
}

export interface MenuDeps {
  renderer?: WebGLRenderer;
  /** The `#hud` element (create menus after the Hud: Hud clears its root). */
  root: HTMLElement;
  rpg: Rpg;
  director: MenuDirector;
  world: { readonly islands: readonly MenuIsland[] };
  ways?: readonly Way[];
  sites: MenuSites;
  player: MenuPlayer;
  input: MenuInput;
  audio: MenuAudio;
  quality(): QualityName;
  setQuality(name: QualityName): void;
  layout(): MenuLayout;
  /** After a fast travel teleport (snap the camera behind `yaw`). */
  onTeleport?(yaw: number): void;
  /** After "Reset progress" wiped the save. */
  onReset?(): void;
  /**
   * The Unstuck button (docs/SAVES.md): put her on the nearest open ground (pressed again soon,
   * at her shrine). Returns the line to show, or null when it cannot help right now.
   */
  onUnstuck?(): string | null;
}

export interface Menus {
  inspect(slot: EquipSlot): void;
  open(name: MenuRequest, arg?: string): void;
  /** Open, or close if that screen is already showing (menu keys / HUD buttons). */
  toggle(name: MenuRequest, arg?: string): void;
  close(): void;
  readonly isOpen: boolean;
  readonly screen: MenuName | null;
  /** Polls the menu keys/buttons (B/I, L/J, M, C, Esc, Start/Select). Call every frame with real dt. */
  update(dt: number): void;
  /** Rebuild the current screen. */
  refresh(): void;
  /** Called when the overlay opens (true) or closes (false). */
  onChange: (open: boolean) => void;
  dispose(): void;
}

// ───────────────────────── pure helpers (tested) ─────────────────────────

export interface StatRow {
  key: keyof ItemStats;
  label: string;
  value: string;
  /** Candidate minus current (0 when nothing to compare). Higher is always better. */
  delta: number;
  deltaText: string;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const sgn = (v: number, s: string) => (v > 0 ? `+${s}` : v < 0 ? `−${s.replace('-', '')}` : s);
const num1 = (v: number) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));

interface StatFmt {
  key: keyof ItemStats;
  label: (d: ItemDef) => string;
  value: (v: number, d: ItemDef, level: number) => string;
  delta: (dv: number, d: ItemDef) => string;
}

const STAT_FMT: StatFmt[] = [
  { key: 'power', label: () => 'Power', value: (_v, d, l) => num1(wieldedPower(d, l)), delta: (dv) => sgn(dv, num1(Math.abs(dv))) },
  {
    key: 'speed',
    label: (d) => (d.kind === 'charm' ? 'Move speed' : 'Attack speed'),
    value: (v, d) => (d.kind === 'charm' ? `+${pct(v)}` : `×${v.toFixed(2)}`),
    delta: (dv, d) => (d.kind === 'charm' ? sgn(dv, pct(Math.abs(dv))) : sgn(dv, Math.abs(dv).toFixed(2))),
  },
  { key: 'crit', label: () => 'Crit chance', value: (v) => `+${pct(v)}`, delta: (dv) => sgn(dv, pct(Math.abs(dv))) },
  { key: 'critMult', label: () => 'Crit damage', value: (v) => `+${v.toFixed(2)}×`, delta: (dv) => sgn(dv, Math.abs(dv).toFixed(2)) },
  { key: 'knock', label: () => 'Knockback', value: (v) => `+${pct(v)}`, delta: (dv) => sgn(dv, pct(Math.abs(dv))) },
  { key: 'defense', label: () => 'Defense', value: (v) => `+${v}`, delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'maxHp', label: () => 'Max health', value: (v) => `+${v}`, delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'maxPumps', label: () => 'Pumps', value: (v) => String(v), delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'hawkCount', label: () => 'Hawks aloft', value: (v) => String(v), delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'magazine', label: () => 'Shots per reload', value: (v) => String(v), delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'boardSpeed', label: () => 'Board speed', value: (v) => `×${v.toFixed(2)}`, delta: (dv) => sgn(dv, Math.abs(dv).toFixed(2)) },
  { key: 'boosts', label: () => 'Boost charges', value: (v) => String(v), delta: (dv) => sgn(dv, String(Math.abs(dv))) },
  { key: 'stamina', label: () => 'Stamina', value: (v) => `+${pct(v)}`, delta: (dv) => sgn(dv, pct(Math.abs(dv))) },
  { key: 'markFind', label: () => 'Mark find', value: (v) => `+${pct(v)}`, delta: (dv) => sgn(dv, pct(Math.abs(dv))) },
  { key: 'regen', label: () => 'Health regen', value: (v) => `+${pct(v)}`, delta: (dv) => sgn(dv, pct(Math.abs(dv))) },
];

/**
 * Stat rows for `cand`, compared with `cur` (the item equipped in that slot,
 * or null). Rows cover every stat either item has; deltas are cand − cur.
 */
export function compareStats(cand: ItemDef, cur: ItemDef | null, level: number): StatRow[] {
  const rows: StatRow[] = [];
  for (const f of STAT_FMT) {
    const a = cand.stats[f.key];
    const b = cur?.stats[f.key];
    if (a === undefined && b === undefined) continue;
    const av = a ?? 0;
    const delta = cur ? av - (b ?? 0) : 0;
    const clean = Math.abs(delta) < 1e-6 ? 0 : delta;
    rows.push({
      key: f.key,
      label: f.label(cand),
      value: a === undefined ? '—' : f.value(av, cand, level),
      delta: clean,
      deltaText: clean === 0 ? '' : f.delta(clean, cand),
    });
  }
  return rows;
}

export interface MapViewState {
  cx: number;
  cz: number;
  /** Pixels per metre. */
  s: number;
}

const MAP_SPAN = 530;
const MAP_MAX_ZOOM = 6;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Scale that fits the whole 500 m zone (plus a margin) into w×h. */
export function mapFit(w: number, h: number): number {
  return Math.max(1e-3, Math.min(w, h) / MAP_SPAN);
}

/** Keep the zoom in range and the view over the zone. */
export function clampMapView(v: MapViewState, w: number, h: number): MapViewState {
  const fit = mapFit(w, h);
  v.s = clamp(v.s, fit, fit * MAP_MAX_ZOOM);
  const half = MAP_SPAN / 2;
  const hw = w / (2 * v.s);
  const hh = h / (2 * v.s);
  v.cx = hw >= half ? 0 : clamp(v.cx, -half + hw, half - hw);
  v.cz = hh >= half ? 0 : clamp(v.cz, -half + hh, half - hh);
  return v;
}

/** Zoom by `k` keeping the world point under screen (px, py) fixed. */
export function zoomMapAt(v: MapViewState, w: number, h: number, px: number, py: number, k: number): MapViewState {
  const wx = v.cx + (px - w / 2) / v.s;
  const wz = v.cz + (py - h / 2) / v.s;
  const fit = mapFit(w, h);
  v.s = clamp(v.s * k, fit, fit * MAP_MAX_ZOOM);
  v.cx = wx - (px - w / 2) / v.s;
  v.cz = wz - (py - h / 2) / v.s;
  return clampMapView(v, w, h);
}

/** Map group of an island tier (the crown counts as the heights). */
export function tierGroup(tier: string): 'low' | 'road' | 'high' {
  return tier === 'low' ? 'low' : tier === 'road' ? 'road' : 'high';
}

// ───────────────────────── small DOM helpers ─────────────────────────

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESC[c]);

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

/** A div that behaves as a button (no focus ring stealing Space/Enter from the game). */
function btn(cls: string, html: string, onClick: (ev: MouseEvent) => void, disabled = false): HTMLElement {
  const b = h('div', `mbx ${cls}${disabled ? ' off' : ''}`, html);
  b.setAttribute('role', 'button');
  if (!disabled) b.addEventListener('click', onClick);
  return b;
}

const RARITY_LABEL: Record<string, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
const RCOL = (r: string) => `var(--${r})`;
const CLASS_LABEL: Record<string, string> = { fan: 'War fan', glaive: 'Glaive', maul: 'Maul', crossbow: 'Crossbow', hawk: 'Hawk-kite launcher', flintlock: 'Flintlock' };
const SLOT_ORDER: readonly EquipSlot[] = ['melee', 'ranged', 'board', 'charm'];
const SLOT_LABEL: Record<EquipSlot, string> = { melee: 'Melee', ranged: 'Ranged', board: 'Board', charm: 'Charm' };
const SLOT_GLYPH: Record<EquipSlot, string> = { melee: 'fan', ranged: 'crossbow', board: 'board', charm: 'charm' };

function kindLabel(d: ItemDef): string {
  if (d.kind === 'weapon') return CLASS_LABEL[d.weaponClass ?? ''] ?? 'Weapon';
  if (d.kind === 'board') return 'Hoverboard';
  if (d.kind === 'charm') return 'Charm';
  if (d.kind === 'consumable') return d.heal ? 'Tonic' : 'Food';
  if (d.kind === 'material') return 'Material';
  return 'Quest item';
}

const EXTRA_PLACES: Record<string, string> = {
  kitewick_square: 'Kitewick Square',
  kitewick_boardwright: "Tam's workshop, Kitewick",
  kitewick_fanmaker: 'Fennick Fans, Kitewick',
  kitewick_bounty: "Wick's board, Kitewick",
  merchant_balloon: 'The merchant balloon',
  belfry_bell: 'The Sunken Belfry',
  windheart: 'The Storm Crown',
};

export function placeName(id: string | null | undefined): string {
  if (!id) return '';
  return PLACE_NAMES[id]?.name ?? EXTRA_PLACES[id] ?? id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function tile(d: ItemDef | null, opts: { count?: number; glyph?: string; big?: boolean; badge?: string } = {}): HTMLElement {
  const t = h('div', `it${d ? '' : ' empty'}${opts.big ? ' big' : ''}`);
  if (d) {
    t.style.setProperty('--r', RCOL(d.rarity));
    t.innerHTML = itemIcon(d.icon);
    if (d.weaponClass || d.slot === 'board' || d.kind === 'charm') t.dataset.tool = d.id;
    t.title = d.name;
    if (opts.count && opts.count > 1) t.append(h('b', 'n', String(opts.count)));
  } else if (opts.glyph) {
    t.innerHTML = ICON[opts.glyph] ?? '';
  }
  if (opts.badge) t.append(h('i', 'bd', opts.badge));
  return t;
}

const marksHtml = (n: number) => `<span class="mk">${ICON.mark}${n.toLocaleString('en-US')}</span>`;

// ───────────────────────── the menus ─────────────────────────

type MainScreen = 'bag' | 'char' | 'quests' | 'map' | 'settings';
const TABS: { id: MainScreen; label: string; title: string; icon: string; key: string }[] = [
  { id: 'bag', label: 'Bag', title: 'Your Pack', icon: 'bag', key: 'B' },
  { id: 'char', label: 'Character', title: 'Reachwarden', icon: 'char', key: 'C' },
  { id: 'quests', label: 'Quests', title: 'Quest Journal', icon: 'scroll', key: 'L' },
  { id: 'map', label: 'Map', title: 'Map of the Reach', icon: 'map', key: 'M' },
  { id: 'settings', label: 'Settings', title: 'Settings', icon: 'gear', key: '' },
];

type BagFilter = 'all' | 'gear' | 'use' | 'mat' | 'quest';
const BAG_FILTERS: { id: BagFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'gear', label: 'Gear' },
  { id: 'use', label: 'Tonics' },
  { id: 'mat', label: 'Materials' },
  { id: 'quest', label: 'Quest' },
];
const filterOk = (f: BagFilter, it: InvSlotView) =>
  f === 'all' || (f === 'gear' ? it.kind === 'weapon' || it.kind === 'board' || it.kind === 'charm' : f === 'use' ? it.kind === 'consumable' : f === 'mat' ? it.kind === 'material' : it.kind === 'quest');

type BagSel = { kind: 'eq'; slot: EquipSlot } | { kind: 'slot'; index: number; itemId: string };

interface Split {
  root: HTMLElement;
  list: HTMLElement;
  detail: HTMLElement;
  scroll: HTMLElement;
  acts: HTMLElement;
}

interface ShrineInfo {
  id: string;
  name: string;
  pos: Vector3;
  unlocked: boolean;
}

const INPUT_KEY = 'skyreach.input.v1';
const _tv = new Vector3();
const _reachPoint = new Vector3();

const tradeTabs = [['buy', 'Buy', 'mark'], ['sell', 'Sell', 'bag'], ['return', 'Buy back', 'mark']] as const;

class MenuSystem implements Menus {
  private impressions?: Impressions;
  private sitting?: Sitting;
  private readonly history: ReachHistory;
  private channel: ReachTab = 'Calls';
  onChange: (open: boolean) => void = () => {};

  private inspection: Inspection | null = null;
  private readonly d: MenuDeps;
  private readonly el: HTMLElement;
  private readonly win: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly tabsEl: HTMLElement;
  private readonly marksEl: HTMLElement;
  private readonly body: HTMLElement;
  private readonly toastEl: HTMLElement;

  private cur: MenuName | null = null;
  private shopId = '';
  private shopTab: typeof tradeTabs[number][0] = 'buy';
  private receipt = '';
  private bagFilter: BagFilter = 'all';
  private bagSel: BagSel | null = null;
  private questSel: string | null = null;
  private huntPage: 'posters' | 'book' | number = 'posters';
  private huntScroll = 0;
  private shopSel: string | null = null;
  private qty = 1;
  private refTab: Scheme | null = null;
  private detailShown = false;
  private split: Split | null = null;
  private selEls = new Map<string, HTMLElement>();
  private map: MapView | null = null;
  private pending = false;
  private toastT = 0;
  private closeTimer = 0;
  private dialogSeen = 0;
  private confirmEl: HTMLElement | null = null;
  private confirmDone: ((ok: boolean) => void) | null = null;
  private offs: (() => void)[] = [];

  constructor(deps: MenuDeps) {
    this.d = deps;
    this.history = new ReachHistory(deps.rpg, call => !!deps.director.reachDestination(call, _reachPoint));
    this.loadInputSettings();

    this.el = h('div', 'mn hidden');
    this.el.setAttribute('data-ui', '');
    this.win = h('div', 'mn-win');
    const head = h('div', 'mn-head');
    this.titleEl = h('h2', 'mn-title');
    this.tabsEl = h('div', 'mn-tabs');
    this.marksEl = h('div', 'mn-marks');
    const x = btn('mn-x', `${ICON.close}<kbd>Esc</kbd>`, () => this.close());
    x.setAttribute('aria-label', 'Close');
    head.append(this.titleEl, this.tabsEl, this.marksEl, x);
    this.body = h('div', 'mn-body');
    if (deps.renderer) this.impressions = new Impressions(deps.renderer, this.body, deps.rpg);
    this.toastEl = h('div', 'mn-toast');
    this.win.append(head, this.body, this.toastEl);
    this.el.append(this.win);
    // a tap on the backdrop around the desktop window closes
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });
    deps.root.append(this.el);

    const bus = deps.rpg.core.bus;
    const on = (k: Parameters<typeof bus.on>[0]) => this.offs.push(bus.on(k, () => this.onRpgEvent(k)));
    for (const k of [
      'itemAdded', 'itemRemoved', 'equipmentChanged', 'marksChanged', 'levelUp', 'questStarted', 'questUpdated',
      'questStepChanged', 'questCompleted', 'bountiesChanged', 'shrineUnlocked',
    ] as const) on(k);
    addEventListener('keydown', this.onKey);
  }

  get isOpen(): boolean {
    return this.cur !== null;
  }
  get screen(): MenuName | null {
    return this.cur;
  }

  private layout(): MenuLayout {
    try {
      return this.d.layout();
    } catch {
      return 'portrait';
    }
  }

  private sfx(name: SfxName): void {
    try {
      this.d.audio.play(name);
    } catch {
      /* audio is optional */
    }
  }

  // ───────────── open / close ─────────────

  open(name: MenuRequest, arg?: string): void {
    const screen: MenuName = name === 'menu' ? 'settings' : name;
    const was = this.cur !== null;
    if (screen === 'shop') {
      this.receipt = '';
      this.clearShopToast();
      this.shopId = arg ?? this.shopId;
      if (!was || this.cur !== 'shop') this.shopTab = 'buy';
    }
    if (this.cur !== screen) {
      this.closeConfirm(false);
      this.detailShown = false;
      this.qty = 1;
      if (screen === 'shop') this.shopSel = null;
      if (screen === 'bounty') {
        this.huntPage = arg === 'twelve' ? 'book' : 'posters';
        this.huntScroll = 0;
      }
      if (screen === 'reach') this.channel = 'Calls';
    }
    this.cur = screen;
    if (!this.el.isConnected) this.d.root.append(this.el);
    clearTimeout(this.closeTimer);
    this.el.classList.remove('hidden', 'out');
    this.d.root.classList.add('mn-covered');
    this.render();
    if (screen === 'map' && arg) {
      const call = this.d.rpg.reach.calls.find(c => c.active && c.id === arg);
      if (call && this.d.director.reachDestination(call, _reachPoint)) {
        this.map?.meeting(call);
        this.renderMapSide();
        this.showDetail();
      }
    }
    if (!was) {
      this.sfx('ui_open');
      this.onChange(true);
    } else this.sfx('ui_click');
  }

  inspect(slot: EquipSlot): void {
    this.bagSel = { kind: 'eq', slot };
    this.open('bag');
    this.showDetail();
    if (this.d.rpg.equipped[slot]) this.inspection?.open();
  }

  toggle(name: MenuRequest, arg?: string): void {
    const screen: MenuName = name === 'menu' ? 'settings' : name;
    if (this.cur === screen && (screen !== 'shop' || arg === undefined || arg === this.shopId)) this.close();
    else this.open(name, arg);
  }

  close(): void {
    if (!this.cur) return;
    this.closeConfirm(false);
    this.cur = null;
    this.sitting?.dispose();
    this.sitting = undefined;
    this.inspection?.dispose();
    this.inspection = null;
    this.map?.detach();
    this.el.classList.add('out');
    this.d.root.classList.remove('mn-covered');
    clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => {
      this.el.classList.add('hidden');
      this.body.innerHTML = '';
      this.split = null;
    }, 150);
    this.sfx('ui_close');
    this.onChange(false);
  }

  refresh(): void {
    if (this.cur) this.rebuild();
  }

  dispose(): void {
    for (const off of this.offs) off();
    this.sitting?.dispose();
    this.impressions?.dispose();
    this.history.dispose();
    this.offs.length = 0;
    removeEventListener('keydown', this.onKey);
    this.inspection?.dispose();
    this.map?.dispose();
    this.el.remove();
  }

  update(dt: number): void {
    const inp = this.d.input;
    // the title / ending card own the screen
    if (this.d.root.classList.contains('tt-covered')) return;
    // Esc that closed a conversation must not open the menu on the next frame
    const talking = this.d.rpg.dialog.current !== null;
    if (this.cur) this.impressions?.update();
    this.sitting?.update(dt);
    this.inspection?.update(dt);
    if (this.inspection?.expanded) {
      if (inp.pressed('menu') || inp.pressed('bag')) this.inspection.dismiss();
      return;
    }
    const quiet = talking || this.dialogSeen > 0;
    this.dialogSeen = talking ? 0.3 : Math.max(0, this.dialogSeen - dt);
    if (inp.pressed('menu')) {
      if (this.confirmEl) this.closeConfirm(false);
      else if (this.cur) this.close();
      else if (!quiet) this.open('settings');
    }
    for (const a of ['bag', 'quests', 'map', 'char', 'reach'] as const) {
      if (!inp.pressed(a)) continue;
      if (this.cur === a) this.close();
      else if (this.cur || !quiet) this.open(a);
    }
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.toastEl.classList.remove('show');
    }
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.cur || this.inspection?.expanded) return;
    const t = e.target as HTMLElement | null;
    if (this.confirmEl) {
      if (e.code === 'Enter') {
        e.preventDefault();
        this.closeConfirm(true);
      }
      return;
    }
    // Input ignores keys aimed at form controls (sliders): close from here
    if (e.code === 'Escape' && t && t.tagName === 'INPUT') {
      this.close();
      return;
    }
    if (e.repeat || (e.code !== 'KeyQ' && e.code !== 'KeyE')) return;
    const dir = e.code === 'KeyQ' ? -1 : 1;
    if (this.cur === 'shop') {
      const i = tradeTabs.findIndex(([id]) => this.shopTab === id);
      this.switchTrade(tradeTabs[(i + dir + tradeTabs.length) % tradeTabs.length][0]);
      return;
    }
    if (this.cur === 'reach') {
      this.channel = reachTabs[(reachTabs.indexOf(this.channel) + dir + reachTabs.length) % reachTabs.length];
      this.sfx('ui_click');
      this.render();
      return;
    }
    if (this.cur === 'bounty') return;
    const i = TABS.findIndex((x) => x.id === this.cur);
    this.open(TABS[(i + dir + TABS.length) % TABS.length].id);
  };

  private onRpgEvent(k: string): void {
    if (!this.cur) return;
    if (k === 'marksChanged') this.marksEl.innerHTML = marksHtml(this.d.rpg.marks);
    const s = this.cur;
    if (s === 'settings') return;
    if (s === 'map') {
      if (k === 'shrineUnlocked') this.map?.redraw();
      return;
    }
    if (k === 'marksChanged' && s !== 'shop' && s !== 'char') return;
    this.schedule();
  }

  private schedule(): void {
    if (this.pending) return;
    this.pending = true;
    queueMicrotask(() => {
      this.pending = false;
      if (this.cur) this.rebuild();
    });
  }

  // ───────────── frame of the window ─────────────

  private render(): void {
    const s = this.cur!;
    const ctx = s === 'shop' || s === 'bounty' || s === 'reach';
    this.el.classList.toggle('ctx', ctx);
    this.el.dataset.screen = s;
    this.renderHead();
    this.renderBody();
  }

  private rebuild(): void {
    const keep: [string, number][] = [];
    this.body.querySelectorAll<HTMLElement>('[data-scroll]').forEach((e) => keep.push([e.dataset.scroll!, e.scrollTop]));
    this.renderHead();
    this.renderBody();
    for (const [k, top] of keep) {
      const e = this.body.querySelector<HTMLElement>(`[data-scroll="${k}"]`);
      if (e) e.scrollTop = top;
    }
  }

  private renderHead(): void {
    const s = this.cur!;
    const rpg = this.d.rpg;
    this.marksEl.innerHTML = marksHtml(rpg.marks);
    this.tabsEl.innerHTML = '';
    if (s === 'reach') {
      this.titleEl.textContent = 'The Reach';
      const icons = { Calls: ICON.talk, Journey: ICON.scroll, Battle: ICON.fan };
      for (const tab of reachTabs) {
        const button = btn('mn-tab' + (this.channel === tab ? ' on' : ''), icons[tab] + '<span>' + tab + '</span>', () => {
          if (tab !== this.channel) {
            this.channel = tab;
            this.sfx('ui_click');
            this.render();
          }
        });
        button.dataset.channel = tab;
        this.tabsEl.append(button);
      }
      this.tabsEl.append(h('span', 'mn-cyc', '<kbd>Q</kbd><kbd>E</kbd>'));
      return;
    }
    if (s === 'shop') {
      const v = rpg.shop.view(this.shopId);
      const npc = v ? NPCS[v.npc] : undefined;
      this.titleEl.innerHTML = `${esc(v?.title ?? 'Shop')}${npc ? `<small>${esc(npc.name)}</small>` : ''}`;
      for (const [id, label, icon] of tradeTabs) {
        const t = btn(`mn-tab${this.shopTab === id ? ' on' : ''}`, `${ICON[icon]}<span>${label}</span>`, () => {
          if (this.shopTab !== id) this.switchTrade(id);
        });
        t.dataset.trade = id;
        this.tabsEl.append(t);
      }
      this.tabsEl.append(h('span', 'mn-cyc', '<kbd>Q</kbd><kbd>E</kbd>'));
      return;
    }
    if (s === 'bounty') {
      this.titleEl.innerHTML = this.huntPage === 'posters' ? `Bounty Board<small>${esc(NPCS.wick?.name ?? 'Wick')}</small>`
        : `Wick’s Twelve<small>${this.d.rpg.keepsakes.rareCount} / ${SIGHTINGS.length} found</small>`;
      return;
    }
    const tab = TABS.find((t) => t.id === s)!;
    this.titleEl.textContent = tab.title;
    this.tabsEl.append(h('span', 'mn-cyc', '<kbd>Q</kbd>'));
    for (const t of TABS) {
      const b = btn(`mn-tab${t.id === s ? ' on' : ''}`, `${ICON[t.icon]}<span>${t.label}</span>${t.key ? `<kbd>${t.key}</kbd>` : ''}`, () => {
        if (this.cur !== t.id) this.open(t.id);
      });
      this.tabsEl.append(b);
    }
    this.tabsEl.append(h('span', 'mn-cyc', '<kbd>E</kbd>'));
  }

  private renderBody(): void {
    this.inspection?.detach();
    this.sitting?.dispose();
    this.sitting = undefined;
    this.body.innerHTML = '';
    this.split = null;
    this.selEls.clear();
    switch (this.cur) {
      case 'bag': return this.renderBag();
      case 'char': return this.renderChar();
      case 'quests': return this.renderQuests();
      case 'map': return this.renderMap();
      case 'reach':
        this.body.append(this.history.pane(this.channel, () => this.rebuild(), call => {
          this.open('map', call.id);
        }, call => this.toggleReachFollow(call)));
        return;
      case 'settings': return this.renderSettings();
      case 'shop': return this.renderShop();
      case 'bounty': return this.renderBounty();
    }
  }

  private toggleReachFollow(call: Readonly<ReachCall>): void {
    const reach = this.d.rpg.reach;
    if (reach.following?.id === call.id) reach.stopFollowing();
    else if (!reach.follow(call.id)) return;
    this.close();
  }

  private makeSplit(cls: string): Split {
    const root = h('div', `mn-split ${cls}${this.detailShown ? ' show' : ''}`);
    const list = h('div', 'mn-pane mn-list');
    list.dataset.scroll = 'list';
    const scrim = h('div', 'mn-scrim');
    scrim.addEventListener('click', () => this.hideDetail());
    const detail = h('div', 'mn-detail');
    const grab = h('div', 'mn-grab', '<i></i>');
    grab.append(btn('mn-back', ICON.close, () => this.hideDetail()));
    const scroll = h('div', 'mn-pane dt-scroll');
    scroll.dataset.scroll = 'detail';
    const acts = h('div', 'mn-acts');
    detail.append(grab, scroll, acts);
    root.append(list, scrim, detail);
    this.body.append(root);
    const sp = { root, list, detail, scroll, acts };
    this.split = sp;
    return sp;
  }

  private showDetail(): void {
    this.detailShown = true;
    this.split?.root.classList.add('show');
  }

  private hideDetail(): void {
    this.detailShown = false;
    this.split?.root.classList.remove('show');
  }

  /** Mark `key` selected in the list (no rebuild). */
  private markSel(key: string): void {
    for (const [k, e] of this.selEls) e.classList.toggle('sel', k === key);
  }

  private placeholder(target: HTMLElement, icon: string, text: string): void {
    target.append(h('div', 'dt-empty', `${ICON[icon] ?? ''}<p>${esc(text)}</p>`));
  }

  private toast(text: string, bad = false): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.toggle('bad', bad);
    this.toastEl.classList.remove('show');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
    this.toastT = 2.4;
    if (bad) this.sfx('ui_error');
  }

  private confirm(title: string, text: string, ok: string, danger = false): Promise<boolean> {
    this.closeConfirm(false);
    return new Promise((resolve) => {
      const c = h('div', 'mn-confirm');
      const card = h('div', 'mn-confirm-card', `<h3>${esc(title)}</h3><p>${esc(text)}</p>`);
      const row = h('div', 'mn-confirm-row');
      row.append(
        btn('ghost', 'Cancel', () => this.closeConfirm(false)),
        btn(danger ? 'danger' : 'gold', esc(ok), () => this.closeConfirm(true)),
      );
      card.append(row);
      c.append(card);
      c.addEventListener('click', (e) => {
        if (e.target === c) this.closeConfirm(false);
      });
      this.win.append(c);
      this.confirmEl = c;
      this.confirmDone = resolve;
    });
  }

  private closeConfirm(ok: boolean): void {
    const done = this.confirmDone;
    this.confirmEl?.remove();
    this.confirmEl = null;
    this.confirmDone = null;
    done?.(ok);
  }

  private secHead(title: string, aside = ''): HTMLElement {
    return h('div', 'mn-sec', `<h3>${esc(title)}</h3>${aside ? `<span>${aside}</span>` : ''}`);
  }

  private result(r: { ok: boolean; reason?: string }, okSfx: SfxName, okText = ''): boolean {
    if (!r.ok) {
      this.toast(r.reason ?? 'That did not work.', true);
      return false;
    }
    this.sfx(okSfx);
    if (okText) this.toast(okText);
    return true;
  }

  // ───────────── item card (bag, shop) ─────────────

  private itemCard(target: HTMLElement, d: ItemDef, o: { count?: number; equipped?: boolean; upgrade?: boolean; price?: number; locked?: string | null; owned?: number; sellUnit?: number } = {}): void {
    const rpg = this.d.rpg;
    const head = h('div', 'dt-head');
    head.style.setProperty('--r', RCOL(d.rarity));
    head.append(tile(d, { big: true, count: o.count }));
    const badges: string[] = [];
    if (o.equipped) badges.push('<em class="b-eq">Equipped</em>');
    if (o.upgrade && !o.equipped) badges.push('<em class="b-up">▲ Upgrade</em>');
    if (rpg.inventory.quickSlot() === d.id) badges.push('<em class="b-q">Quick-slot</em>');
    head.append(h('div', 'dt-name', `<h3>${esc(d.name)}</h3><p>${RARITY_LABEL[d.rarity]} ${esc(kindLabel(d))}${d.kind !== 'quest' && d.kind !== 'material' ? ` · Level ${d.level}` : ''}</p>${badges.length ? `<div class="dt-badges">${badges.join('')}</div>` : ''}`));
    target.append(head);
    if (this.d.renderer && (d.kind === 'weapon' || d.kind === 'board' || d.kind === 'charm')) {
      this.inspection ??= new Inspection(this.d.renderer, this.el, this.win);
      this.inspection.show(target,d,rpg);
    }

    if (o.locked) target.append(h('div', 'dt-warn', `${ICON.lock}<span>${esc(o.locked)}</span>`));
    else if (d.slot && d.level > rpg.level) target.append(h('div', 'dt-warn', `${ICON.lock}<span>Requires level ${d.level} (you are ${rpg.level})</span>`));

    if (d.slot) {
      const curDef = o.equipped ? null : (rpg.equipped[d.slot]?.def ?? null);
      const same = curDef?.id === d.id;
      const rows = compareStats(d, same ? null : curDef, rpg.level);
      const box = h('div', 'dt-stats');
      const cap = o.equipped
        ? `In your ${SLOT_LABEL[d.slot].toLowerCase()} slot`
        : same
          ? 'Same as what you have equipped'
          : curDef
            ? `Compared with <b style="color:${RCOL(curDef.rarity)}">${esc(curDef.name)}</b>`
            : `Your ${SLOT_LABEL[d.slot].toLowerCase()} slot is empty`;
      box.append(h('div', 'dt-cap', cap));
      for (const r of rows) {
        const cls = r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : '';
        box.append(h('div', 'dt-row', `<span>${esc(r.label)}</span><b>${esc(r.value)}</b><i class="${cls}">${r.deltaText ? `${r.delta > 0 ? '▲' : '▼'} ${esc(r.deltaText)}` : ''}</i>`));
      }
      target.append(box);
    } else if (d.kind === 'consumable') {
      const box = h('div', 'dt-stats');
      if (d.heal) {
        box.append(h('div', 'dt-row', `<span>Restores</span><b>${pct(d.heal.fraction)} health</b><i></i>`));
        box.append(h('div', 'dt-row', `<span>Over</span><b>${d.heal.duration} s</b><i></i>`));
        box.append(h('div', 'dt-row', '<span>Shared cooldown</span><b>12 s</b><i></i>'));
      }
      if (d.stamina) box.append(h('div', 'dt-row', '<span>Restores</span><b>All stamina</b><i></i>'));
      target.append(box);
    }

    target.append(h('p', 'dt-desc', esc(d.desc)));

    const meta: string[] = [];
    if (o.price !== undefined) meta.push(`<span>Price</span><b>${marksHtml(o.price)}</b>`);
    if (o.owned) meta.push(`<span>You own</span><b>${o.owned}</b>`);
    const sell = o.sellUnit ?? rpg.shop.sellPrice(d.id);
    if (o.price === undefined) {
      if (sell > 0) meta.push(`<span>Sells for</span><b>${marksHtml(sell)}${o.count && o.count > 1 ? ' each' : ''}</b>`);
      else if (d.kind === 'quest') meta.push('<span>Quest item</span><b>Cannot be sold</b>');
    }
    if (d.stack > 1 && o.count) meta.push(`<span>Stack</span><b>${o.count} / ${d.stack}</b>`);
    if (meta.length) target.append(h('div', 'dt-meta', meta.map((m) => `<div>${m}</div>`).join('')));
  }

  // ───────────── bag ─────────────

  private renderBag(): void {
    const rpg = this.d.rpg;
    const sp = this.makeSplit('bag');
    const items = rpg.inventory.list();
    const eq = rpg.equipped;
    this.resolveBagSel(items);
    if (!this.bagSel && this.layout() !== 'portrait') {
      const first = items.find((it) => filterOk(this.bagFilter, it));
      this.bagSel = first ? { kind: 'slot', index: first.index, itemId: first.itemId } : { kind: 'eq', slot: 'melee' };
    }
    const selKey = this.bagKey(this.bagSel);

    sp.list.append(this.secHead('Equipped', `${ICON.mark}${rpg.marks.toLocaleString('en-US')} marks`));
    const doll = h('div', 'doll');
    for (const slot of SLOT_ORDER) {
      const v = eq[slot];
      const cell = h('div', 'doll-slot');
      cell.append(v ? tile(v.def) : tile(null, { glyph: SLOT_GLYPH[slot] }), h('span', '', SLOT_LABEL[slot]));
      const key = `eq:${slot}`;
      if (key === selKey) cell.classList.add('sel');
      this.selEls.set(key, cell);
      cell.addEventListener('click', () => this.selectBag({ kind: 'eq', slot }));
      doll.append(cell);
    }
    sp.list.append(doll);

    sp.list.append(this.secHead('Pack', `${rpg.inventory.used()} / ${rpg.inventory.capacity()}`));
    const chips = h('div', 'chips pack-chips');
    for (const f of BAG_FILTERS) {
      const n = f.id === 'all' ? items.length : items.filter((it) => filterOk(f.id, it)).length;
      chips.append(btn(`chip${this.bagFilter === f.id ? ' on' : ''}`, `${f.label}<small>${n}</small>`, () => {
        this.bagFilter = f.id;
        this.sfx('ui_click');
        this.rebuild();
      }));
    }
    sp.list.append(chips);

    const grid = h('div', 'grid');
    const quick = rpg.inventory.quickSlot();
    let shown = 0;
    for (const it of items) {
      if (!filterOk(this.bagFilter, it)) continue;
      shown++;
      const d = ITEMS[it.itemId];
      if (!d) continue;
      const t = tile(d, { count: it.count, badge: it.upgrade ? '▲' : undefined });
      if (it.upgrade && !it.equippable) t.classList.add('lvl');
      if (quick === it.itemId) t.append(h('i', 'qs', 'Q'));
      const key = `s:${it.index}`;
      if (key === selKey) t.classList.add('sel');
      t.title = it.name;
      this.selEls.set(key, t);
      t.addEventListener('click', () => this.selectBag({ kind: 'slot', index: it.index, itemId: it.itemId }));
      grid.append(t);
    }
    if (this.bagFilter === 'all') for (let i = items.length; i < rpg.inventory.capacity(); i++) grid.append(tile(null));
    else if (!shown) sp.list.append(h('p', 'mn-none', 'Nothing of that kind in your pack.'));
    sp.list.append(grid);
    this.renderBagDetail();
  }

  private bagKey(s: BagSel | null): string {
    return !s ? '' : s.kind === 'eq' ? `eq:${s.slot}` : `s:${s.index}`;
  }

  private resolveBagSel(items: InvSlotView[]): void {
    const s = this.bagSel;
    if (!s || s.kind === 'eq') return;
    if (items[s.index]?.itemId === s.itemId) return;
    const it = items.find((x) => x.itemId === s.itemId);
    this.bagSel = it ? { kind: 'slot', index: it.index, itemId: it.itemId } : null;
    if (!this.bagSel) this.detailShown = false;
  }

  private selectBag(s: BagSel): void {
    this.bagSel = s;
    this.markSel(this.bagKey(s));
    this.renderBagDetail();
    this.split!.scroll.scrollTop = 0;
    this.showDetail();
    this.sfx('ui_click');
  }

  private renderBagDetail(): void {
    const sp = this.split!;
    const rpg = this.d.rpg;
    sp.scroll.innerHTML = '';
    sp.acts.innerHTML = '';
    const s = this.bagSel;
    if (!s) {
      this.placeholder(sp.scroll, 'bag', 'Choose an item to look at it closely.');
      return;
    }
    if (s.kind === 'eq') {
      const v = rpg.equipped[s.slot];
      if (!v) {
        this.placeholder(sp.scroll, SLOT_GLYPH[s.slot], `Nothing in your ${SLOT_LABEL[s.slot].toLowerCase()} slot yet. Equip something from your pack.`);
        return;
      }
      this.itemCard(sp.scroll, v.def, { equipped: true });
      sp.acts.append(btn('ghost', 'Unequip', () => {
        const r = rpg.unequip(s.slot);
        if (this.result(r, 'ui_equip')) {
          const items = rpg.inventory.list();
          const last = items[items.length - 1];
          this.bagSel = last ? { kind: 'slot', index: last.index, itemId: last.itemId } : null;
        }
      }));
      return;
    }
    const it = rpg.inventory.list()[s.index];
    const d = it ? ITEMS[it.itemId] : undefined;
    if (!it || !d) {
      this.placeholder(sp.scroll, 'bag', 'Choose an item to look at it closely.');
      return;
    }
    this.itemCard(sp.scroll, d, { count: it.count, upgrade: it.upgrade });
    if (d.slot) {
      const slot = d.slot;
      sp.acts.append(btn('gold', `${ICON.check}Equip`, () => {
        this.bagSel = { kind: 'eq', slot };
        const r = rpg.equip(s.index);
        if (!this.result(r, 'ui_equip')) this.bagSel = s;
      }, !it.equippable));
    }
    if (d.kind === 'consumable') {
      sp.acts.append(btn('gold', `${ICON.tonic}Use`, () => {
        this.result(rpg.inventory.use(d.id), d.heal ? 'tonic' : 'ui_click', d.heal ? 'Mending…' : 'Stamina restored.');
      }));
      if (d.heal) {
        const on = rpg.inventory.quickSlot() === d.id;
        sp.acts.append(btn(`ghost${on ? ' on' : ''}`, on ? `${ICON.check}Quick-slot` : 'Set quick-slot', () => {
          rpg.inventory.setQuickSlot(on ? null : d.id);
          this.sfx('ui_click');
          this.toast(on ? 'Quick-slot cleared: the use button picks the best tonic.' : `${d.name} is on your use button.`);
          this.rebuild();
        }));
      }
    }
  }

  // ───────────── character ─────────────

  private renderChar(): void {
    const rpg = this.d.rpg;
    const cs = rpg.combatStats();
    const root = h('div', 'mn-pane char');
    root.dataset.scroll = 'char';
    const max = rpg.xpToNext <= 0;
    const xpF = max ? 1 : rpg.xpIntoLevel / rpg.xpToNext;
    const hero = h('div', 'hero');
    hero.innerHTML = `
      <div class="medal"><svg viewBox="0 0 80 80"><circle class="bg" cx="40" cy="40" r="36"/><circle class="fg" cx="40" cy="40" r="36" style="stroke-dashoffset:${(226.2 * (1 - xpF)).toFixed(1)}"/></svg><b>${rpg.level}</b><small>Level</small></div>
      <div class="hero-txt">
        <h3>Reachwarden</h3>
        <p>${max ? 'The wind knows your name. Highest level reached.' : `${Math.floor(rpg.xpIntoLevel).toLocaleString('en-US')} / ${rpg.xpToNext.toLocaleString('en-US')} xp to level ${rpg.level + 1}`}</p>
        <div class="meter xp"><i style="transform:scaleX(${xpF.toFixed(3)})"></i></div>
        <p class="hp-line">${ICON.heart}<span>${Math.ceil(rpg.hp)} / ${rpg.maxHp} health</span></p>
        <div class="meter hp"><i style="transform:scaleX(${(rpg.hp / rpg.maxHp).toFixed(3)})"></i></div>
      </div>`;
    const gear = h('div', 'doll hero-doll');
    const eq = rpg.equipped;
    for (const slot of SLOT_ORDER) {
      const v = eq[slot];
      const cell = h('div', 'doll-slot');
      cell.append(v ? tile(v.def) : tile(null, { glyph: SLOT_GLYPH[slot] }), h('span', '', v ? esc(v.name) : SLOT_LABEL[slot]));
      cell.addEventListener('click', () => {
        this.bagSel = { kind: 'eq', slot };
        this.open('bag');
        this.showDetail();
      });
      gear.append(cell);
    }
    const left = h('div', 'char-col');
    left.append(hero);
    if(this.d.renderer){
      this.sitting=new Sitting(this.d.renderer,rpg);
      left.append(this.sitting.node);
    }
    left.append(this.secHead('Equipped'), gear);

    const right = h('div', 'char-col');
    const group = (title: string, rows: [string, string, string?][]) => {
      right.append(this.secHead(title));
      const g = h('div', 'statlist');
      for (const [icon, label, value] of rows) if (value !== undefined) g.append(h('div', 'stat', `${ICON[icon] ?? ''}<span>${esc(label)}</span><b>${esc(value)}</b>`));
      right.append(g);
    };
    const rc = rpg.weapon('ranged');
    const reduce = 1 - 100 / (100 + cs.defense);
    const weaponPair = (melee:number, ranged:number, format:(value:number)=>string) =>
      format(melee) + (rc && Math.abs(melee - ranged) > 1e-4 ? ` · ranged ${format(ranged)}` : '');
    const factor = (v:number) => `×${v.toFixed(2)}`;
    group('Offense', [
      [SLOT_GLYPH.melee, 'Melee power', num1(cs.meleePower)],
      ['bolt', 'Ranged power', cs.rangedPower > 0 ? num1(cs.rangedPower) : 'No ranged weapon'],
      ['burst', 'Crit chance', weaponPair(cs.critChance, cs.rangedCritChance, pct)],
      ['star', 'Crit damage', weaponPair(cs.critMult, cs.rangedCritMult, factor)],
      ['gust', 'Knockback', weaponPair(cs.knockPower, cs.rangedKnockPower, factor)],
      ['dodge', 'Attack speed', weaponPair(cs.meleeSpeed, cs.rangedSpeed, factor)],
    ]);
    group('Defense', [
      ['heart', 'Max health', String(cs.maxHp)],
      ['shield', 'Defense', `${Math.round(cs.defense)} · takes ${pct(reduce)} less`],
      ['tonic', 'Health regen', cs.regenBonus ? `+${pct(cs.regenBonus)}` : undefined],
    ]);
    group('Travel', [
      ['board', 'Board speed', eq.board ? `×${cs.boardSpeed.toFixed(2)}` : 'No board'],
      ['boost', 'Boost charges', eq.board ? String(cs.boardBoosts) : undefined],
      ['feet', 'Move speed', cs.moveSpeedBonus ? `+${pct(cs.moveSpeedBonus)}` : undefined],
      ['jump', 'Stamina', cs.staminaBonus ? `+${pct(cs.staminaBonus)}` : undefined],
    ]);
    const st = rpg.core.state;
    const col = rpg.collectibles;
    const mainDone = st.quests.completed.filter((id) => QUESTS[id]?.kind === 'main').length;
    const mainTotal = Object.values(QUESTS).filter((q) => q.kind === 'main').length;
    group('Journey', [
      ['scroll', 'The Stolen Wind', `${mainDone} / ${mainTotal} chapters`],
      ['check', 'Quests completed', String(st.quests.completed.length)],
      ['target', 'Bounties collected', String(st.bounties.turnedIn)],
      ['chime', col.chime.name, `${col.chime.have} / ${col.chime.total}`],
      ['eye', col.vista.name, `${col.vista.have} / ${col.vista.total}`],
      ['chest', col.cache.name, `${col.cache.have} / ${col.cache.total}`],
      ['map', 'Places discovered', String(this.d.director.discovered.size)],
      ['shrine', 'Wind shrines attuned', String(rpg.shrines.length)],
      ['mark', 'Marks', rpg.marks.toLocaleString('en-US') + (cs.markFind ? ` · +${pct(cs.markFind)} find` : '')],
    ]);
    root.append(left, right);
    this.body.append(root);
  }

  // ───────────── quests ─────────────

  private renderQuests(): void {
    const rpg = this.d.rpg;
    const sp = this.makeSplit('quests');
    const log = rpg.questLog;
    const bounties = rpg.bounties.list().filter((b) => b.accepted);
    const valid = (key: string | null) =>
      !!key && (key.startsWith('b:') ? bounties.some((b) => `b:${b.id}` === key) : log.some((q) => `q:${q.id}` === key));
    if (!valid(this.questSel)) {
      this.questSel = null;
      this.detailShown = false;
      if (this.layout() !== 'portrait') {
        const t = log.find((q) => q.tracked) ?? log[0];
        const hunt = bounties.find((b) => b.tracker);
        this.questSel = hunt ? `b:${hunt.id}` : t ? `q:${t.id}` : bounties[0] ? `b:${bounties[0].id}` : null;
      }
    }
    const groups: [string, QuestLogEntry[]][] = [
      ['Main Quest', log.filter((q) => q.status === 'active' && q.kind === 'main')],
      ['Side Quests', log.filter((q) => q.status === 'active' && q.kind === 'side')],
    ];
    for (const [title, list] of groups) {
      if (!list.length) continue;
      sp.list.append(this.secHead(title, String(list.length)));
      for (const q of list) sp.list.append(this.questRow(q));
    }
    if (bounties.length) {
      sp.list.append(this.secHead('Bounties', String(bounties.length)));
      for (const b of bounties) sp.list.append(this.bountyRow(b));
    }
    const avail = log.filter((q) => q.status === 'available');
    if (avail.length) {
      sp.list.append(this.secHead('Offered', String(avail.length)));
      for (const q of avail) sp.list.append(this.questRow(q));
    }
    const done = log.filter((q) => q.status === 'complete').reverse();
    if (done.length) {
      sp.list.append(this.secHead('Completed', String(done.length)));
      for (const q of done) sp.list.append(this.questRow(q));
    }
    if (!log.length && !bounties.length) sp.list.append(h('p', 'mn-none', 'Your journal is empty. Talk to the people of the Reach.'));
    this.renderQuestDetail();
  }

  private questRow(q: QuestLogEntry): HTMLElement {
    const key = `q:${q.id}`;
    const place = q.status === 'available' && q.giver ? NPCS[q.giver]?.name ?? q.giver : placeName(q.zone);
    let sub = `Level ${q.level} · ${esc(place)}`;
    if (q.status === 'active' && q.step) {
      sub = esc(q.step.stepTitle);
      if (q.id === CHIME_QUEST) {
        const chimes = q.step.objectives.find(o => o.need > 1);
        if (chimes) sub = `${chimes.have}/${chimes.need} chimes`;
      } else sub += ` · ${q.step.stepIndex + 1}/${q.step.stepCount}`;
    }
    const tracking = q.tracked && !this.d.rpg.bounties.tracked;
    const r = h('div', `row qrow k-${q.kind} ${q.status}${key === this.questSel ? ' sel' : ''}`, `<i class="gem"></i><div><b>${esc(q.title)}</b><small>${sub}</small></div>${tracking ? `<em class="trk">${ICON.pin}</em>` : q.status === 'complete' ? `<em class="ok">${ICON.check}</em>` : ''}`);
    this.selEls.set(key, r);
    r.addEventListener('click', () => this.selectQuest(key));
    return r;
  }

  private bountyRow(b: BountyView): HTMLElement {
    const key = `b:${b.id}`;
    const r = h('div', `row qrow bounty${b.done ? ' ready' : ''}${key === this.questSel ? ' sel' : ''}`, `<i class="gem"></i><div><b>${esc(b.title)}</b><small>${b.done ? 'Done · see Wick in Kitewick' : `${b.have} / ${b.need}${b.location ? ` · ${esc(placeName(b.location))}` : ''}`}</small></div>${b.tracker ? `<em class="trk">${ICON.pin}</em>` : b.done ? `<em class="ok">${ICON.check}</em>` : ''}`);
    this.selEls.set(key, r);
    r.addEventListener('click', () => this.selectQuest(key));
    return r;
  }

  private selectQuest(key: string): void {
    this.questSel = key;
    this.markSel(key);
    this.renderQuestDetail();
    this.split!.scroll.scrollTop = 0;
    this.showDetail();
    this.sfx('ui_click');
  }

  private renderQuestDetail(): void {
    const sp = this.split!;
    const rpg = this.d.rpg;
    sp.scroll.innerHTML = '';
    sp.acts.innerHTML = '';
    const key = this.questSel;
    if (!key) {
      this.placeholder(sp.scroll, 'scroll', 'Choose a quest to read its page.');
      return;
    }
    const s = sp.scroll;
    if (key.startsWith('b:')) {
      const b = rpg.bounties.list().find((x) => `b:${x.id}` === key);
      if (!b) return;
      s.append(h('div', 'q-kicker', `${b.elite ? 'Elite bounty' : 'Bounty'}${b.location ? ` · ${esc(placeName(b.location))}` : ''}`));
      s.append(h('h3', 'q-title', esc(b.title)));
      s.append(h('p', 'q-sum', esc(b.desc)));
      s.append(this.objList([{ text: b.need > 1 ? 'Hunt the marked quarry' : 'Defeat the quarry', have: b.have, need: b.need, done: b.have >= b.need }]));
      if (b.done) s.append(h('div', 'q-note', `${ICON.check}<span>Done. Bounty-keeper Wick pays out at Kitewick.</span>`));
      s.append(this.secHead('Reward'));
      s.append(h('div', 'rewards', `<span class="rw xp">+${b.rewardXp} xp</span><span class="rw">${marksHtml(b.rewardMarks)}</span>`));
      const tracking = b.tracker && !rpg.reach.following;
      sp.acts.append(btn(tracking ? 'ghost on' : 'gold', `${ICON.pin}${tracking ? 'Stop tracking' : 'Track'}`, () => {
        rpg.bounties.track(tracking ? null : b.id);
        rpg.reach.stopFollowing();
        this.sfx('quest_update');
        this.rebuild();
      }));
      return;
    }
    const q = rpg.questLog.find((x) => `q:${x.id}` === key);
    const def = q ? QUESTS[q.id] : undefined;
    if (!q || !def) return;
    s.append(h('div', 'q-kicker', `${q.kind === 'main' ? 'Main quest' : 'Side quest'} · Level ${q.level} · ${esc(placeName(q.zone))}`));
    s.append(h('h3', 'q-title', esc(q.title)));
    s.append(h('p', 'q-sum', esc(q.summary)));
    if (q.status === 'available') {
      const npc = q.giver ? NPCS[q.giver] : undefined;
      s.append(h('div', 'q-note', `${ICON.talk}<span>${npc ? `Offered by <b>${esc(npc.name)}</b>, ${esc(npc.title)}, at ${esc(placeName(npc.location))}.` : 'Find the one who needs this done.'}</span>`));
    }
    s.append(this.secHead(q.status === 'complete' ? 'The tale' : 'Steps'));
    const steps = h('ol', 'steps');
    const at = q.status === 'complete' ? def.steps.length : q.status === 'active' && q.step ? q.step.stepIndex : -1;
    def.steps.forEach((st, i) => {
      if (i < at) steps.append(h('li', 'done', `<i>${ICON.check}</i><span>${esc(st.title)}</span>`));
      else if (i === at && q.step) {
        const li = h('li', 'now', `<i></i><span>${esc(q.step.stepTitle)}${q.step.timeLeft !== null ? ` <small>${q.step.timeLeft}s left</small>` : ''}</span>`);
        li.append(this.objList(q.step.objectives.filter((o) => !(o.optional && o.done))));
        if (q.step.hint) li.append(h('div', 'q-where', `${ICON.pin}<span>${esc(placeName(q.step.hint))}</span>`));
        steps.append(li);
      }
    });
    const left = def.steps.length - Math.max(at + 1, 0);
    if (q.status !== 'complete' && left > 0 && at >= 0) steps.append(h('li', 'later', `<i></i><span>${left === 1 ? 'One more step lies ahead' : `${left} more steps lie ahead`}</span>`));
    if (q.status === 'available') steps.append(h('li', 'later', `<i></i><span>${def.steps.length} ${def.steps.length === 1 ? 'step' : 'steps'}</span>`));
    s.append(steps);
    const oraNote = q.id === CHIME_QUEST && q.status !== 'available' ? rpg.oraChimeNote : null;
    if (oraNote) s.append(h('div', 'q-note', `${ICON.chime}<span><b>Ora’s note</b><br>${esc(oraNote.line)}</span>`));
    s.append(this.secHead('Rewards'));
    const rw = h('div', 'rewards', `${def.rewards.xp ? `<span class="rw xp">+${def.rewards.xp} xp</span>` : ''}${def.rewards.marks ? `<span class="rw">${marksHtml(def.rewards.marks)}</span>` : ''}`);
    for (const it of def.rewards.items ?? []) {
      const d = ITEMS[it.item];
      if (!d) continue;
      const c = h('span', 'rw item');
      c.append(tile(d), h('b', '', `${esc(d.name)}${it.count && it.count > 1 ? ` ×${it.count}` : ''}`));
      (c.lastElementChild as HTMLElement).style.color = RCOL(d.rarity);
      rw.append(c);
    }
    s.append(rw);
    if (q.status === 'active') {
      const tracking = q.tracked && !rpg.bounties.tracked && !rpg.reach.following;
      const search = q.id === CHIME_QUEST;
      const label = tracking ? (search ? 'Stop tracking' : 'Tracking') : oraNote ? 'Track this chime' : 'Track';
      sp.acts.append(btn(tracking ? 'ghost on' : 'gold', ICON.pin + label, () => {
        rpg.bounties.track(null);
        rpg.quests.track(tracking ? null : q.id);
        rpg.reach.stopFollowing();
        this.sfx('quest_update');
        this.rebuild();
      }, tracking && !search));
      if (q.kind === 'side') {
        sp.acts.append(btn('ghost danger-txt', 'Abandon', async () => {
          if (!(await this.confirm('Abandon this quest?', `"${q.title}" leaves your journal. You can take it up again from its giver.`, 'Abandon', true))) return;
          rpg.quests.abandon(q.id);
          this.questSel = null;
          this.detailShown = false;
          this.rebuild();
        }));
      }
    }
  }

  private objList(objs: { text: string; have: number; need: number; done: boolean }[]): HTMLElement {
    const ul = h('ul', 'objs');
    for (const o of objs) {
      const li = h('li', o.done ? 'done' : '', `<span>${esc(o.text)}</span>${o.need > 1 ? `<b>${o.have}/${o.need}</b>` : o.done ? `<b>${ICON.check}</b>` : ''}`);
      if (o.need > 1) li.append(h('div', 'meter thin', `<i style="transform:scaleX(${Math.min(1, o.have / o.need).toFixed(3)})"></i>`));
      ul.append(li);
    }
    return ul;
  }

  // ───────────── map ─────────────

  private renderMap(): void {
    const sp = this.makeSplit('mapsplit');
    if (!this.map) this.map = new MapView(this.d, (pick) => this.onMapPick(pick));
    const m = this.map;
    sp.list.classList.remove('mn-pane');
    sp.list.classList.add('map-host');
    delete sp.list.dataset.scroll;
    m.onChannel=()=>this.open('reach');
    m.attach(sp.list);
    m.onList = () => {
      m.select(null);
      this.renderMapSide();
      this.showDetail();
    };
    this.renderMapSide();
  }

  private onMapPick(pick: MapPick | null): void {
    this.renderMapSide();
    if (pick) {
      this.split!.scroll.scrollTop = 0;
      this.showDetail();
      this.sfx('ui_click');
    } else if (this.layout() === 'portrait') this.hideDetail();
  }

  private shrines(): ShrineInfo[] {
    const rpg = this.d.rpg;
    const sites = this.d.sites;
    const out = new Map<string, ShrineInfo>();
    for (const it of sites.interactables) {
      if (it.kind !== 'shrine') continue;
      const id = it.id.startsWith('windshrine_') ? it.id.slice(11) : it.id;
      out.set(id, { id, name: PLACE_NAMES[id]?.name ?? it.name, pos: sites.get(id)?.pos ?? it.pos, unlocked: rpg.shrines.includes(id) });
    }
    for (const id of rpg.shrines) {
      if (out.has(id)) continue;
      const s = sites.get(id);
      if (s) out.set(id, { id, name: placeName(id), pos: s.pos, unlocked: true });
    }
    return [...out.values()].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || a.name.localeCompare(b.name));
  }

  private renderMapSide(): void {
    const sp = this.split;
    const m = this.map;
    if (!sp || !m) return;
    sp.scroll.innerHTML = '';
    sp.acts.innerHTML = '';
    const s = sp.scroll;
    const p = this.d.player.pos;
    const pick = m.selected;
    const shrines = this.shrines();
    if (pick?.kind === 'meeting') {
      const call = this.d.rpg.reach.calls.find(c => c.id === pick.id);
      if (call && this.d.director.reachDestination(call, _reachPoint)) {
        const gap = _reachPoint.y - p.y;
        const alt = Math.abs(gap)<4?'at your height':Math.round(Math.abs(gap))+' m '+(gap>0?'above':'below')+' you';
        const distance = Math.round(_reachPoint.distanceTo(p));
        s.append(h('div', 'map-card', `<div class="mc-ic reach-seal" data-artist="${esc(call.npc)}">${ICON.talk}</div>
          <div><div class="q-kicker">${distance} m away · ${alt}</div><h3 class="q-title">${call.id === 'starfall' ? 'Starfall' : 'Meet ' + esc(call.name)}</h3><p class="q-sum">${esc(call.text)}</p></div>`));
        const following = this.d.rpg.reach.following?.id === call.id;
        if (!call.reply) sp.acts.append(btn('gold', ICON.pin + 'Meet &amp; follow', () => {
          if (this.d.rpg.reach.reply(call.id, 'meet')) this.toggleReachFollow(call);
        }));
        if (call.reply) sp.acts.append(btn(following ? 'ghost' : 'gold',
          `${ICON.pin}${following ? 'Stop following' : 'Follow call'}`, () => this.toggleReachFollow(call)));
        sp.acts.append(btn('ghost', ICON.talk+'All calls', () => this.open('reach')));
      }
    } else if (pick?.kind === 'shrine') {
      const sh = shrines.find((x) => x.id === pick.id);
      if (sh) {
        const dist = Math.hypot(sh.pos.x - p.x, sh.pos.z - p.z);
        const here = dist < 30 && Math.abs(sh.pos.y - p.y) < 30;
        s.append(h('div', `map-card${sh.unlocked ? '' : ' locked'}`, `<div class="mc-ic">${ICON.shrine}</div><div><div class="q-kicker">Wind shrine · ${esc(PLACE_NAMES[sh.id]?.sub ?? 'The Reach')}</div><h3 class="q-title">${esc(sh.name)}</h3><p class="q-sum">${sh.unlocked ? `Attuned. About ${Math.round(sh.pos.y)} m up, ${Math.round(dist)} m from you.` : 'Not yet attuned. Find the shrine and light it to ride the wind here.'}</p></div>`));
        const why = !sh.unlocked ? 'Not attuned' : here ? 'You are here' : '';
        const action = this.d.rpg.inCombat ? 'Travel after combat' : 'Ride the wind here';
        sp.acts.append(btn('gold cool', `${ICON.gust}${why || action}`, () => this.travel(sh.id), !!why));
      }
    } else if (pick?.kind === 'vessel') {
      const berth=m.vessels.find(ship=>ship.id===pick.id);
      if(berth){
        const y=Math.round(berth.pos.y-p.y);
        const height=Math.abs(y)<4?'at your height':Math.abs(y)+' m '+(y>0?'above':'below')+' you';
        s.append(h('div','map-card',`<div class="mc-ic">${ICON.gust}</div><div><div class="q-kicker">Moving dock</div><h3 class="q-title">${esc(berth.name)}</h3><p class="q-sum">${Math.round(berth.pos.distanceTo(p))} m away · ${height}. ${esc(berth.hint)}</p></div>`));
      }
    } else if (pick?.kind === 'island') {
      const isl = this.d.world.islands.find((i) => i.def.id === pick.id);
      if (isl) {
        const known = m.isDiscovered(isl.def.id);
        const name = known ? (m.landName(isl.def.id) ?? isl.def.name ?? 'A nameless isle') : 'Uncharted isle';
        const tier = TIER_INFO[tierGroup(isl.def.tier)];
        const dist = Math.hypot(isl.def.x - p.x, isl.def.z - p.z);
        s.append(h('div', `map-card${known ? '' : ' locked'}`, `<div class="mc-ic" style="--sw:${TIER_SWATCH[isl.def.tier] ?? TIER_SWATCH.road}"><i class="sw"></i></div><div><div class="q-kicker">${isl.def.tier === 'crown' ? 'The Storm Crown' : tier.name}</div><h3 class="q-title">${esc(name)}</h3><p class="q-sum">${known ? `About ${Math.round(isl.def.y)} m up · ${Math.round(dist)} m from you.` : `Somewhere around ${Math.round(isl.def.y)} m. Nobody has charted it yet.`}</p></div>`));
      }
    }
    // the list: wind shrines (+ the tracked goal)
    const wp = this.d.director.waypoint;
    const tracked = this.d.rpg.trackedActivity;
    const route=m.route;
    if (tracked||route) {
      s.append(this.secHead('Tracking'));
      const track=h('button','map-track',`<i class="gem"></i><div><b>${esc(tracked?.title??'Next stop')}</b><small>${esc(wp?.label??tracked?.stepTitle??'')}${wp?` · ${Math.round(wp.pos.distanceTo(p))} m`:''}</small></div>`);
      track.addEventListener('click',()=>{m.focusLeg(0);this.hideDetail()});
      s.append(track);
      const call = this.d.rpg.reach.following;
      if (call && tracked?.id === `reach:${call.id}` && pick?.kind !== 'meeting') {
        s.append(btn('ghost', 'Stop following', () => this.toggleReachFollow(call)));
      }
    }
    if(route?.legs.length){
      s.append(this.secHead('Crossings',route.legs.length===1?'Next leg':route.legs.length+' legs'));
      for(const [i,l] of route.legs.entries()){
        const step=h('button','course-leg',`<i>${i+1}</i><div><b>${esc(l.label)}</b><small>${esc(legText(l))}</small></div>`);
        step.addEventListener('click',()=>{
          m.focusLeg(i);this.hideDetail();
        });
        s.append(step);
      }
      if(route.recovery==='landing')s.append(h('p','q-sum','Land here first. Check the route again once your feet touch down.'));
    }
    if(m.vessels.length){
      s.append(this.secHead('Moving docks'));
      for(const ship of m.vessels){
        const item=h('button','course-leg',`<i>${ICON.gust}</i><div><b>${esc(ship.name)}</b><small>${Math.round(ship.pos.y)} m up · ${Math.round(ship.pos.distanceTo(p))} m away</small></div>`);
        item.addEventListener('click',()=>{
          m.select({kind:'vessel',id:ship.id},true);
          this.renderMapSide();
          if(this.layout()==='portrait')this.hideDetail();
        });
        s.append(item);
      }
    }
    s.append(this.secHead('Wind shrines', `${shrines.filter((x) => x.unlocked).length} attuned`));
    if (!shrines.length) s.append(h('p', 'mn-none', 'No wind shrines attuned yet.'));
    for (const sh of shrines) {
      const r = h('div', `row shrow${sh.unlocked ? '' : ' locked'}${pick?.kind === 'shrine' && pick.id === sh.id ? ' sel' : ''}`, `<i class="sic">${ICON.shrine}</i><div><b>${esc(sh.name)}</b><small>${sh.unlocked ? `${Math.round(Math.hypot(sh.pos.x - p.x, sh.pos.z - p.z))} m away` : 'Not attuned'}</small></div>`);
      r.addEventListener('click', () => {
        m.select({ kind: 'shrine', id: sh.id }, true);
        this.onMapPick(m.selected);
      });
      s.append(r);
    }
  }

  private travel(id: string): void {
    const rpg = this.d.rpg;
    if (rpg.inCombat) {
      this.toast(`Close the map and avoid hits for ${Math.ceil(rpg.vitals.combatSeconds)} s to travel.`, true);
      return;
    }
    if (rpg.dead || this.d.director.respawning) {
      this.toast('Not now.', true);
      return;
    }
    const yaw = this.d.director.shrinePoint(_tv, id);
    this.d.player.teleport(_tv, yaw);
    this.d.onTeleport?.(yaw);
    this.sfx('updraft');
    this.close();
  }

  // ───────────── shop ─────────────

  private switchTrade(tab: typeof this.shopTab): void {
    this.clearShopToast();
    this.shopTab = tab;
    this.shopSel = null;
    this.receipt = '';
    this.detailShown = false;
    this.qty = 1;
    this.sfx('ui_click');
    this.rebuild();
  }

  private finishTrade(message: string): void {
    this.qty = 1;
    this.shopSel = null;
    this.receipt = message;
    this.hideDetail();
    this.toast(message);
    this.schedule();
  }

  private clearShopToast(): void {
    this.toastT = 0;
    this.toastEl.classList.remove('show');
  }

  private activeService(it: ShopItemView): string | null {
    const rpg = this.d.rpg;
    if (it.id === `service:fit_${rpg.boardFitting ?? 'stock'}`) return 'Fitted';
    if (it.id === `service:outfit_${rpg.outfit}`) return 'Wearing';
    return null;
  }

  private serviceState(it: ShopItemView): string {
    const current = this.activeService(it);
    if (current) return current;
    if (it.id === 'service:skiff') return it.owned ? 'Chartered · Fly free' : 'Pay once · Take the helm';
    return it.owned || !it.price ? 'Switch for free' : 'Service';
  }

  private renderShop(): void {
    const rpg = this.d.rpg;
    const sp = this.makeSplit('shop');
    const view = rpg.shop.view(this.shopId);
    if (!view || !view.open) {
      this.placeholder(sp.list, 'bag', view ? 'The shop is closed for now.' : 'Nobody is trading here.');
      this.placeholder(sp.scroll, 'mark', '');
      return;
    }
    const portrait = this.layout() === 'portrait';
    if (this.shopTab !== 'sell') {
      const reclaim = this.shopTab === 'return';
      const items = reclaim ? view.buybacks : view.items;
      if (!items.some((it) => it.id === this.shopSel)) {
        this.shopSel = portrait || this.receipt ? null : (items.find((i) => !i.locked)?.id ?? items[0]?.id ?? null);
        if (!this.shopSel) this.detailShown = false;
      }
      const npc = NPCS[view.npc];
      if (npc) sp.list.append(h('p', 'shop-line', `${esc(npc.name)}, ${esc(npc.title.toLowerCase())}`));
      sp.list.append(this.secHead(reclaim ? 'Sold here' : 'For sale', `${items.length} ${items.length === 1 ? 'line' : 'lines'}`));
      if (reclaim) {
        if (!items.length) this.placeholder(sp.list, 'mark', 'Sell something here to buy it back at the same price.');
        for (const it of items) sp.list.append(this.shopRow(it));
        this.renderShopDetail();
        return;
      }
      for (const it of items) sp.list.append(this.shopRow(it));
      if (!items.length) sp.list.append(h('p', 'mn-none', this.shopId === 'tam'
        ? 'Speak with Reeve Maren in Kitewick. Tam can fit your board after she welcomes you.'
        : 'Nothing on the shelves for you yet.'));
      this.renderShopDetail();
    } else {
      const list = rpg.inventory.list().filter((it) => rpg.shop.sellPrice(it.itemId, this.shopId) > 0);
      if (!list.some((it) => it.itemId === this.shopSel)) {
        this.shopSel = portrait || this.receipt ? null : (list[0]?.itemId ?? null);
        if (!this.shopSel) this.detailShown = false;
      }
      sp.list.append(this.secHead('Your pack', `${rpg.inventory.used()} / ${rpg.inventory.capacity()}`));
      const seen = new Set<string>();
      for (const it of list) {
        if (seen.has(it.itemId)) continue;
        seen.add(it.itemId);
        const d = ITEMS[it.itemId];
        if (!d) continue;
        const n = rpg.inventory.count(it.itemId);
        const unit = rpg.shop.sellPrice(it.itemId, this.shopId);
        const key = `sell:${it.itemId}`;
        const r = h('div', `row shrow2${this.shopSel === it.itemId ? ' sel' : ''}`);
        r.dataset.tradeItem = it.itemId;
        r.append(tile(d, { count: n }), h('div', '', `<b style="color:${RCOL(d.rarity)}">${esc(d.name)}</b><small>${esc(kindLabel(d))}${n > 1 ? ` · ${n} in pack` : ''}</small>`), h('div', 'price', marksHtml(unit)));
        this.selEls.set(key, r);
        r.addEventListener('click', () => this.selectShop(it.itemId, key));
        sp.list.append(r);
      }
      if (!list.length) sp.list.append(h('p', 'mn-none', 'Nothing in your pack this trader wants.'));
      this.renderShopDetail();
    }
  }

  private shopRow(it: ShopItemView): HTMLElement {
    const d = it.itemId ? ITEMS[it.itemId] : undefined;
    const key = `buy:${it.id}`;
    const r = h('div', `row shrow2${this.shopSel === it.id ? ' sel' : ''}${it.locked ? ' locked' : ''}`);
    r.dataset.tradeItem = it.id;
    const ic = d ? tile(d, { count: it.remaining }) : tile(null, { glyph: it.icon });
    if (!d) ic.className = 'it svc';
    r.append(ic);
    const sub = it.locked ? esc(it.locked) : it.remaining !== undefined ? `${it.remaining} left · Original sale price`
      : d ? `${esc(kindLabel(d))}${d.kind !== 'consumable' && d.kind !== 'material' ? ` · Lv ${d.level}` : ''}${it.owned ? ` · own ${it.owned}` : ''}` : this.serviceState(it);
    r.append(h('div', '', `<b style="color:${RCOL(it.rarity)}">${esc(it.name)}</b><small>${sub}</small>`));
    r.append(h('div', `price${it.canAfford ? '' : ' poor'}`, it.locked ? ICON.lock : marksHtml(it.price)));
    this.selEls.set(key, r);
    r.addEventListener('click', () => this.selectShop(it.id, key));
    return r;
  }

  private selectShop(id: string, key: string): void {
    this.clearShopToast();
    this.receipt = '';
    this.shopSel = id;
    this.qty = 1;
    this.markSel(key);
    this.renderShopDetail();
    this.split!.scroll.scrollTop = 0;
    this.showDetail();
    this.sfx('ui_click');
  }

  private qtyStepper(max: number, onChange: () => void): HTMLElement {
    this.qty = clamp(this.qty, 1, Math.max(1, max));
    const q = h('div', 'qty');
    const val = h('b', '', String(this.qty));
    const set = (n: number) => {
      this.qty = clamp(n, 1, Math.max(1, max));
      val.textContent = String(this.qty);
      onChange();
    };
    q.append(btn('ghost sq', ICON.minus, () => set(this.qty - 1), max <= 1), val, btn('ghost sq', ICON.plus, () => set(this.qty + 1), max <= 1));
    return q;
  }

  private renderShopDetail(): void {
    const sp = this.split!;
    const rpg = this.d.rpg;
    sp.scroll.innerHTML = '';
    sp.acts.innerHTML = '';
    const id = this.shopSel;
    if (!id) {
      if (this.receipt || this.shopTab === 'return') {
        this.placeholder(sp.scroll, 'mark', this.receipt || 'Choose a recent sale to buy back.');
        return;
      }
      this.placeholder(sp.scroll, 'mark', this.shopTab === 'buy'
        ? this.shopId === 'tam' && !rpg.quests.isComplete('mq01') ? 'Your spare plank already flies. Tam fits it for tighter turns or longer glides.' : 'Choose something from the shelves.'
        : 'Choose something to sell.');
      return;
    }
    if (this.shopTab !== 'sell') {
      const view = rpg.shop.view(this.shopId);
      const it = (this.shopTab === 'return' ? view?.buybacks : view?.items)?.find((x) => x.id === id);
      if (!it) return;
      const d = it.itemId ? ITEMS[it.itemId] : undefined;
      if (!d) {
        const status = this.serviceState(it);
        const current = !!this.activeService(it);
        const charter = it.id === 'service:skiff';
        sp.scroll.append(h('div', 'dt-head', `<div class="it big">${itemIcon(it.icon)}</div><div class="dt-name"><h3>${esc(it.name)}</h3><p>${esc(status)}</p></div>`));
        if (it.desc) sp.scroll.append(h('p', 'dt-desc', esc(it.desc)));
        sp.scroll.append(h('div', 'dt-meta', `<div><span>Price</span><b>${marksHtml(it.price)}</b></div>`));
        if (it.locked) sp.scroll.append(h('p', 'poor-note', esc(it.locked)));
        else if (!it.canAfford) sp.acts.append(h('span', 'poor-note', 'Not enough marks'));
        const action = charter ? 'Set sail' : it.id.startsWith('service:fit_') ? 'Fit' : it.id.startsWith('service:outfit_') ? 'Wear' : 'Commission';
        sp.acts.append(btn('gold', current ? status : it.price ? `${action} · ${marksHtml(it.price)}` : action, () => {
          if (!this.result(rpg.shop.buy(this.shopId, it.id), 'coin')) return;
          if (charter) this.close();
          else this.finishTrade(`${it.name} · ${it.id === 'service:cloth_commission' ? 'Finished' : this.serviceState(it)}`);
        }, current || !!it.locked || !it.canAfford));
        return;
      }
      this.itemCard(sp.scroll, d, { price: it.price, locked: it.locked, owned: it.owned });
      const maxN = Math.min(d.stack, it.remaining ?? 20, Math.floor(rpg.marks / Math.max(1, it.price)));
      const equips = !!d.slot && !rpg.equipped[d.slot] && d.level <= rpg.level;
      const verb = it.remaining ? 'Buy back' : equips ? 'Buy &amp; equip' : d.slot && it.owned ? 'Buy spare' : 'Buy';
      const buyBtn = () =>
        btn('gold', `${verb}${this.qty > 1 ? ` ${this.qty}` : ''} · ${marksHtml(it.price * this.qty)}`, () => {
          const n = this.qty;
          if (!this.result(rpg.shop.buy(this.shopId, it.id, n), 'coin')) return;
          const equipped = equips && d.slot && rpg.equipped[d.slot]?.itemId === d.id;
          this.finishTrade(`${equipped ? 'Equipped' : it.remaining ? 'Bought back' : 'Bought'} ${n > 1 ? `${n}× ` : ''}${d.name}.`);
        }, !!it.locked || rpg.marks < it.price * this.qty);
      let b = buyBtn();
      if (d.stack > 1 && !it.locked && maxN > 1) {
        sp.acts.append(this.qtyStepper(maxN, () => {
          const nb = buyBtn();
          b.replaceWith(nb);
          b = nb;
        }));
      }
      if (!it.canAfford && !it.locked) sp.acts.append(h('span', 'poor-note', 'Not enough marks'));
      sp.acts.append(b);
      return;
    }
    const d = ITEMS[id];
    const n = rpg.inventory.count(id);
    if (!d || n <= 0) return;
    const unit = rpg.shop.sellPrice(id, this.shopId);
    this.itemCard(sp.scroll, d, { count: n, sellUnit: unit });
    const sellBtn = () =>
      btn('gold', `Sell${this.qty > 1 ? ` ${this.qty}` : ''} · ${marksHtml(unit * this.qty)}`, () => {
        const k = this.qty;
        if (this.result(rpg.shop.sell(id, k, this.shopId), 'coin')) {
          this.finishTrade(`Sold ${k > 1 ? `${k}× ` : ''}${d.name}. See Buy back.`);
        }
      });
    let b = sellBtn();
    if (n > 1) {
      sp.acts.append(this.qtyStepper(n, () => {
        const nb = sellBtn();
        b.replaceWith(nb);
        b = nb;
      }));
    }
    sp.acts.append(b);
  }

  // ───────────── bounty board ─────────────

  private turnPage(page: 'posters' | 'book' | number): void {
    if (this.huntPage === 'book') this.huntScroll = this.body.querySelector('.hunt-book')?.scrollTop ?? 0;
    this.huntPage = page;
    this.sfx('ui_click');
    this.render();
  }

  private huntPortrait(index: number): HTMLElement {
    const photo = h('div', 'hunt-face');
    photo.style.backgroundPosition = `${index % 4 * 100 / 3}% ${Math.floor(index / 4) * 50}%`;
    return photo;
  }

  private renderHunts(root: HTMLElement, page: 'book' | number): void {
    const rpg = this.d.rpg, keeps = rpg.keepsakes;
    const board = rpg.bounties.list();
    const back = (to: 'posters' | 'book') => btn('ghost hunt-back', to === 'book' ? '‹ All twelve' : '‹ Posters', () => this.turnPage(to));
    root.classList.add('hunt-book');
    if (typeof page === 'number') {
      const s = SIGHTINGS[page];
      const signed = board.find((b) => b.id === s.id);
      const seen = keeps.hasProof(s.defId);
      const frame = h('div', 'hunt-open');
      const copy = h('div', 'hunt-copy');
      copy.append(back('book'));
      copy.append(h('div', 'hunt-no', `Nº ${String(page+1).padStart(2,'0')}  ·  ${esc(placeName(s.island))}`));
      copy.append(h('h3', '', esc(s.name)), h('p', '', '“' + esc(s.lead) + '”'));
      copy.append(h('div', 'hunt-price', `Lv ${s.level} &nbsp; · &nbsp; ${marksHtml(s.marks)}`));
      if (signed?.done) {
        copy.append(btn('gold', 'Collect reward', () => {
          if (this.result(rpg.bounties.turnIn(s.id), 'quest_complete', `Paid ${s.marks} marks.`)) this.rebuild();
        }));
      } else if (seen && !signed?.accepted) {
        const hung = keeps.trophy === s.defId;
        copy.append(btn('gold', hung ? 'On display' : 'Hang this trophy', () => {
          if (keeps.hangTrophy(s.defId)) {
            this.sfx('quest_complete');
            this.toast('Displayed at Wick’s board.');
            this.rebuild();
          }
        }, hung));
      } else {
        const locked = rpg.level < s.minLevel;
        copy.append(btn('gold', locked ? `Opens at level ${s.minLevel}` : signed?.accepted ? 'Track hunt' : 'Take and track', () => {
          if (this.result(rpg.bounties.followLead(s.id), 'quest_accept')) {
            rpg.reach.stopFollowing();
            this.close();
          }
        }, locked));
      }
      frame.append(this.huntPortrait(page), copy);
      root.append(frame);
      return;
    }
    const header = h('div', 'hunt-head');
    header.append(back('posters'));
    if (keeps.nightWatchReady) {
      header.append(btn('gold', 'Collect Night Watch', () => {
        if (keeps.claimWatch()) {
          this.sfx('quest_complete');
          this.toast('Night Watch · Look in your pack.');
          this.rebuild();
        }
      }));
    } else header.append(h('p', '', keeps.rareCount === SIGHTINGS.length
      ? 'All twelve found. Pick a trophy for the board.' : 'Find all twelve to earn Night Watch, Wick’s owl charm.'));
    const pages = h('div', 'hunt-grid');
    SIGHTINGS.forEach((s,i) => {
      const slot = board.find(b => b.id === s.id);
      const seen = keeps.hasProof(s.defId);
      const label = slot?.done ? 'Collect' : slot?.accepted ? 'Taken' : seen ? '✓ Found' : 'Lv ' + s.minLevel;
      const card = h('button', 'hunt-card' + (seen ? ' seen' : ''));
      const photo = this.huntPortrait(i);
      photo.append(h('span','',label));
      card.append(photo, h('b','',esc(s.name)), h('small','',esc(placeName(s.island))));
      card.addEventListener('click', () => this.turnPage(i));
      pages.append(card);
    });
    root.append(header, pages);
    root.scrollTop = this.huntScroll;
  }

  private renderBounty(): void {
    const rpg = this.d.rpg;
    const root = h('div', 'mn-pane board');
    root.dataset.scroll = 'board';
    if (this.huntPage !== 'posters') {
      this.body.append(root);
      this.renderHunts(root, this.huntPage);
      return;
    }
    const list = rpg.bounties.list();
    const header = h('div', 'hunt-head');
    header.append(h('p', 'board-line', `Wick taps the board. “Proof, Warden. I pay for proof.” <span>${rpg.core.state.bounties.turnedIn} collected so far</span>`),
      btn('ghost', rpg.keepsakes.nightWatchReady ? 'Collect Night Watch ›' : `Wick’s Twelve · ${rpg.keepsakes.rareCount}/12 ›`, () => this.turnPage('book')));
    root.append(header);
    const wall = h('div', 'posters');
    for (const b of list) {
      const p = h('div', `poster${b.elite ? ' elite' : ''}${b.done ? ' ready' : b.accepted ? ' taken' : ''}`);
      p.innerHTML = `
        <i class="nail"></i>
        <div class="p-kick">${b.elite ? 'Wanted' : b.need === 1 ? 'Hunt' : 'Cull'}</div>
        <h3>${esc(b.title)}</h3>
        <p class="p-desc">${esc(b.desc)}</p>
        <div class="p-facts">
          <div><span>Quarry</span><b>${b.need > 1 ? `${b.need} to hunt` : 'One, by name'}</b></div>
          <div><span>Where</span><b>${b.location ? esc(placeName(b.location)) : 'Across the Reach'}</b></div>
        </div>
        <div class="p-reward"><span>Reward</span>${marksHtml(b.rewardMarks)}<em>+${b.rewardXp} xp</em></div>`;
      if (b.accepted) {
        const prog = h('div', 'p-prog', `<span>${b.done ? 'Done!' : 'Hunting'}</span><b>${b.have} / ${b.need}</b>`);
        prog.append(h('div', 'meter thin', `<i style="transform:scaleX(${Math.min(1, b.have / b.need).toFixed(3)})"></i>`));
        p.append(prog);
      }
      const tracking = b.tracker && !rpg.reach.following;
      const act = b.done
        ? btn('gold', `${ICON.mark}Collect reward`, () => this.result(rpg.bounties.turnIn(b.id), 'quest_complete', `Paid ${b.rewardMarks} marks.`))
        : b.accepted
          ? btn(tracking ? 'ghost on' : 'gold', `${ICON.pin}${tracking ? 'Stop tracking' : 'Track'}`, () => {
            rpg.bounties.track(tracking ? null : b.id);
            rpg.reach.stopFollowing();
            this.sfx('quest_update');
            this.rebuild();
          })
          : btn('gold', 'Take the bounty', () => this.result(rpg.bounties.accept(b.id), 'quest_accept'));
      p.append(act);
      wall.append(p);
    }
    if (!list.length) wall.append(h('p', 'mn-none', 'The board is bare. Come back after you have grown a little.'));
    root.append(wall);
    this.body.append(root);
  }

  // ───────────── settings ─────────────

  private loadInputSettings(): void {
    try {
      const raw = localStorage.getItem(INPUT_KEY);
      if (!raw) return;
      const o = JSON.parse(raw) as Partial<InputSettings>;
      const s = this.d.input.settings;
      for (const k of ['touchSens', 'touchAimSens', 'mouseSens', 'mouseAimSens', 'padSens', 'touchAccel'] as const) {
        const v = o[k];
        if (typeof v === 'number' && isFinite(v)) s[k] = clamp(v, 0.1, 4);
      }
      if (typeof o.invertY === 'boolean') s.invertY = o.invertY;
      if (o.aimMode === 'toggle' || o.aimMode === 'hold') s.aimMode = o.aimMode;
    } catch {
      /* private mode */
    }
  }

  private saveInputSettings(): void {
    try {
      const s = this.d.input.settings;
      localStorage.setItem(INPUT_KEY, JSON.stringify({
        touchSens: s.touchSens, touchAimSens: s.touchAimSens, mouseSens: s.mouseSens, mouseAimSens: s.mouseAimSens,
        padSens: s.padSens, touchAccel: s.touchAccel, invertY: s.invertY, aimMode: s.aimMode,
      }));
    } catch {
      /* private mode */
    }
  }

  private slider(label: string, value: number, min: number, max: number, step: number, fmt: (v: number) => string, onInput: (v: number) => void): HTMLElement {
    const row = h('label', 'set-row slider');
    const out = h('b', '', fmt(value));
    const inp = h('input');
    inp.type = 'range';
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step);
    inp.value = String(value);
    const paint = () => inp.style.setProperty('--f', `${(((Number(inp.value) - min) / (max - min)) * 100).toFixed(1)}%`);
    paint();
    inp.addEventListener('input', () => {
      const v = Number(inp.value);
      out.textContent = fmt(v);
      paint();
      onInput(v);
    });
    // give keys back to the game (Esc) once the thumb is let go
    inp.addEventListener('change', () => inp.blur());
    row.append(h('span', '', esc(label)), out, inp);
    return row;
  }

  private toggleRow(label: string, sub: string, on: boolean, onFlip: (v: boolean, el: HTMLElement) => void): HTMLElement {
    const row = h('div', 'set-row tog', `<div><span>${esc(label)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div><i class="tg${on ? ' on' : ''}"><u></u></i>`);
    row.setAttribute('role', 'switch');
    row.addEventListener('click', () => {
      const sw = row.querySelector('.tg')!;
      const v = !sw.classList.contains('on');
      sw.classList.toggle('on', v);
      this.sfx('ui_click');
      onFlip(v, row);
    });
    return row;
  }

  private segmented<T extends string>(opts: [T, string][], cur: T, onPick: (v: T) => void): HTMLElement {
    const seg = h('div', 'seg');
    for (const [id, label] of opts) {
      seg.append(btn(id === cur ? 'on' : '', esc(label), () => {
        seg.querySelectorAll('.mbx').forEach((e) => e.classList.remove('on'));
        seg.querySelector(`[data-id="${id}"]`)?.classList.add('on');
        this.sfx('ui_click');
        onPick(id);
      }));
      (seg.lastElementChild as HTMLElement).dataset.id = id;
    }
    return seg;
  }

  private renderSettings(): void {
    const d = this.d;
    const root = h('div', 'mn-pane settings');
    root.dataset.scroll = 'settings';
    const cols = h('div', 'set-cols');
    const colA = h('div', 'set-col');
    const colB = h('div', 'set-col');
    cols.append(colA, colB);
    root.append(cols);
    let into = colA;
    const card = (icon: string, title: string) => {
      const c = h('section', 'set-card', `<h3>${ICON[icon] ?? ''}<span>${esc(title)}</span></h3>`);
      into.append(c);
      return c;
    };

    const gfx = card('eye', 'Graphics');
    let q: QualityName = 'mid';
    try {
      q = d.quality();
    } catch {
      /* keep mid */
    }
    const qrow = h('div', 'set-row seg-row', '<span>Quality</span>');
    qrow.append(this.segmented<QualityName>([['low', 'Low'], ['mid', 'Medium'], ['high', 'High']], q, (v) => {
      try {
        d.setQuality(v);
      } catch {
        this.toast('Could not change the quality.', true);
      }
    }));
    gfx.append(qrow);
    gfx.append(h('p', 'set-help', 'Lower quality runs cooler and saves battery on phones.'));

    const ctl = card(d.input.scheme === 'gamepad' ? 'pad' : d.input.scheme === 'kbm' ? 'keys' : 'hand', 'Camera');
    const s = d.input.settings;
    const sens = (v: number) => `${Math.round(v * 100)}%`;
    const save = () => this.saveInputSettings();
    const aimRow = h('div', 'set-row seg-row', '<span>Fine aim</span>');
    const aimMode = this.segmented<AimMode>([['toggle', 'Toggle'], ['hold', 'Hold']], s.aimMode, (mode) => {
      s.aimMode = mode;
      save();
    });
    aimMode.setAttribute('role', 'group');
    aimMode.setAttribute('aria-label', 'Fine aim');
    aimRow.append(aimMode);
    ctl.append(aimRow);
    if (d.input.scheme === 'touch') {
      ctl.append(this.slider('Look sensitivity', s.touchSens, 0.3, 2.5, 0.05, sens, (v) => { s.touchSens = v; save(); }));
      ctl.append(this.slider('Aim sensitivity', s.touchAimSens, 0.3, 2.5, 0.05, sens, (v) => { s.touchAimSens = v; save(); }));
      ctl.append(this.slider('Look acceleration', s.touchAccel, 0, 2, 0.05, sens, (v) => { s.touchAccel = v; save(); }));
    } else if (d.input.scheme === 'kbm') {
      ctl.append(this.slider('Mouse sensitivity', s.mouseSens, 0.3, 2.5, 0.05, sens, (v) => { s.mouseSens = v; save(); }));
      ctl.append(this.slider('Aim sensitivity', s.mouseAimSens, 0.3, 2.5, 0.05, sens, (v) => { s.mouseAimSens = v; save(); }));
    } else {
      ctl.append(this.slider('Stick sensitivity', s.padSens, 0.3, 2.5, 0.05, sens, (v) => { s.padSens = v; save(); }));
    }
    ctl.append(this.toggleRow('Invert vertical look', '', s.invertY, (v) => { s.invertY = v; save(); }));
    if (d.input.scheme === 'touch') {
      ctl.append(this.toggleRow('Motion aiming', 'Tilt the phone to fine-tune your aim', s.gyroAim, (v, row) => {
        if (!v) {
          s.gyroAim = false;
          return;
        }
        // permission must be asked inside this tap
        d.input.enableGyro().then((ok) => {
          s.gyroAim = ok;
          if (!ok) {
            row.querySelector('.tg')?.classList.remove('on');
            this.toast('Motion aiming is not available on this device.', true);
          }
        }, () => row.querySelector('.tg')?.classList.remove('on'));
      }));
    }

    const snd = card('sound', 'Sound');
    const a = d.audio.settings;
    const vol = (v: number) => `${Math.round(v * 100)}%`;
    const apply = () => {
      try {
        d.audio.applySettings();
      } catch {
        /* ignore */
      }
    };
    snd.append(this.slider('Master', a.master, 0, 1, 0.01, vol, (v) => { a.master = v; apply(); }));
    snd.append(this.slider('Music', a.music, 0, 1, 0.01, vol, (v) => { a.music = v; apply(); }));
    snd.append(this.slider('Effects', a.sfx, 0, 1, 0.01, vol, (v) => { a.sfx = v; apply(); }));
    snd.append(this.toggleRow('Mute everything', '', a.muted, (v) => { a.muted = v; apply(); }));

    into = colB;
    const jr = card('save', 'Journey');
    jr.append(h('p', 'set-help', 'Your journey saves itself as you play. You can also save right now.'));
    const row = h('div', 'set-btns');
    row.append(
      btn('gold', `${ICON.save}Save now`, () => {
        try {
          // (false: a newer build's save is here, and is never written over)
          if (!d.director.save()) {
            this.toast('Not saved: a newer version of Sky Reach holds this journey.', true);
            return;
          }
          this.sfx('ui_equip');
          this.toast('Journey saved.');
        } catch {
          this.toast('Could not save.', true);
        }
      }),
      btn('ghost danger-txt', `${ICON.reset}Reset progress`, async () => {
        if (!(await this.confirm('Start over?', 'This wipes your level, pack, quests and discoveries. It cannot be undone.', 'Reset everything', true))) return;
        d.director.reset();
        d.onReset?.();
        this.close();
      }),
    );
    jr.append(row);
    if (d.onUnstuck) {
      jr.append(h('p', 'set-help', 'Caught in the rocks or wedged somewhere? Unstuck steps you out onto open ground. Press it again to wake at your shrine.'));
      const urow = h('div', 'set-btns');
      urow.append(btn('ghost', `${ICON.gust}Unstuck`, () => {
        if (d.director.respawning) {
          this.toast('Not now.', true);
          return;
        }
        const line = d.onUnstuck?.() ?? null;
        if (!line) {
          this.toast('Not now.', true);
          return;
        }
        this.sfx('updraft');
        this.close();
        d.rpg.core.toast(line, 'info'); // the HUD's toast: the menu's own closes with it
      }));
      jr.append(urow);
    }

    const ref = card('keys', 'Controls');
    const tab = this.refTab ?? d.input.scheme;
    const table = h('div', 'ctl-table');
    const fill = (sc: Scheme) => {
      table.innerHTML = CONTROLS[sc].map(([act, how]) => `<div><span>${esc(act)}</span><b>${how.split(' / ').map((k) => `<kbd>${esc(k)}</kbd>`).join('<i>or</i>')}</b></div>`).join('');
    };
    fill(tab);
    ref.append(this.segmented<Scheme>([['touch', 'Touch'], ['kbm', 'Keyboard'], ['gamepad', 'Gamepad']], tab, (v) => {
      this.refTab = v;
      fill(v);
    }), table);
    root.append(h('p', 'set-foot', 'Sky Reach · made of wind, clay and code'));
    this.body.append(root);
  }
}

const CONTROLS: Record<Scheme, [string, string][]> = {
  touch: [
    ['Move', 'Left thumb, anywhere'],
    ['Look', 'Drag on the right'],
    ['Attack', 'Big button'],
    ['Pump the crossbow', 'Hold attack'],
    ['Gust / Whirl / Slam', 'Wind button'],
    ['Fine aim with a ranged weapon', 'Sight button'],
    ['Dodge · board boost', 'Double arrow'],
    ['Jump · air jump', 'Up arrow'],
    ['Hoverboard', 'Board button'],
    ['Swap weapon', 'Swap button'],
    ['Drink a tonic', 'Flask button'],
    ['Talk · use', 'Tap the prompt'],
    ['Menus', 'Buttons by the map'],
  ],
  kbm: [
    ['Move', 'W A S D'],
    ['Look', 'Mouse'],
    ['Attack · pump', 'Left click'],
    ['Fine aim', 'Right click / Q'],
    ['Skill', 'Q'],
    ['Dodge', 'Shift tap'],
    ['Sprint', 'Shift hold'],
    ['Jump · air jump', 'Space'],
    ['Hoverboard', 'R'],
    ['Swap weapon', 'X'],
    ['Drink a tonic', '1'],
    ['Talk · use', 'F'],
    ['Bag', 'B / I'],
    ['Quests', 'L / J'],
    ['Calls and log', 'Y'],
    ['Quiet exploration', 'U'],
    ['Map', 'M'],
    ['Character', 'C'],
    ['Menu · close', 'Esc'],
    ['Switch tabs', 'Q / E'],
  ],
  gamepad: [
    ['Move', 'Left stick'],
    ['Look', 'Right stick'],
    ['Attack · pump', 'X / RT'],
    ['Fine aim', 'LT'],
    ['Skill', 'Y'],
    ['Dodge', 'B tap'],
    ['Sprint', 'B hold / L3'],
    ['Jump · air jump', 'A'],
    ['Hoverboard', 'LB'],
    ['Swap weapon', 'D-pad up'],
    ['Drink a tonic', 'D-pad down'],
    ['Talk · use', 'D-pad left'],
    ['Menu', 'Start'],
    ['Map', 'Select'],
  ],
};

// ───────────────────────── world map ─────────────────────────

type MapPick = { kind: 'shrine' | 'island' | 'vessel' | 'meeting'; id: string };
type TierFilter = 'all' | 'low' | 'road' | 'high';

const TIER_INFO: Record<'low' | 'road' | 'high', { name: string; range: string }> = {
  low: { name: 'The Underglow', range: '40–200 m' },
  road: { name: 'The Road Isles', range: '≈250 m' },
  high: { name: 'The Gale Heights', range: '300–440 m' },
};
const TIER_SWATCH: Record<string, string> = { low: '#8f78bc', road: '#aed183', high: '#f5ead8', crown: '#f0c35a' };
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";

class MapView {
  readonly el: HTMLElement;
  selected: MapPick | null = null;
  onList: () => void = () => {};
  private readonly d: MenuDeps;
  private readonly onPick: (p: MapPick | null) => void;
  private readonly cv: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;
  private readonly chips: HTMLElement;
  private v: MapViewState = { cx: 0, cz: 0, s: 1 };
  private w = 1;
  private h = 1;
  private dpr = 1;
  private placed = false;
  route: ChartRoute | null = null;
  readonly vessels: {id:string;name:string;pos:Vector3;hint:string}[]=[];
  private chosen = 0;
  private paints = new ChartPaint();
  private readonly overlook: HTMLElement;
  onChannel: () => void = () => {};
  private filter: TierFilter = 'all';
  private outlines = new Map<string, Float32Array>();
  private order: MenuIsland[] = [];
  private disc = new Set<string>();
  private ro: ResizeObserver | null = null;
  private raf = 0;
  private ptrs = new Map<number, { x: number; y: number; x0: number; y0: number; t0: number }>();
  private pinch = { d: 0, mx: 0, my: 0 };
  private moved = false;

  constructor(d: MenuDeps, onPick: (p: MapPick | null) => void) {
    this.d = d;
    this.onPick = onPick;
    this.el = h('div', 'map-stage');
    this.cv = h('canvas');
    this.g = this.cv.getContext('2d')!;
    this.chips = h('div', 'chips map-chips');
    for (const [id, label] of [['all', 'All'], ['low', 'Underglow'], ['road', 'Road'], ['high', 'Heights']] as [TierFilter, string][]) {
      const c = btn(`chip${id === this.filter ? ' on' : ''}`, label, () => {
        this.changeFilter(id);
      });
      c.dataset.id = id;
      this.chips.append(c);
    }
    const zoom = h('div', 'map-zoom');
    const commands:[string,string,string,()=>void][]=[
      ['plus','Zoom in',ICON.plus,()=>this.zoomBy(1.5)],
      ['minus','Zoom out',ICON.minus,()=>this.zoomBy(1/1.5)],
      ['locate','Find my position',ICON.target,()=>this.centerOnPlayer()],
      ['list','Wind shrines',ICON.shrine,()=>this.onList()],
    ];
    for(const [id,title,mark,action] of commands){
      const command=btn('ghost sq '+id,mark,action);
      command.setAttribute('aria-label',title); command.title=title; zoom.append(command);
    }
    this.overlook=btn('chart-key','',()=>{
      if(this.selected?.kind==='meeting')this.onChannel();
      else this.focusLeg(this.chosen);
    });
    this.overlook.title='Show the next crossing';
    const compass=btn('chart-rose','<b>N</b>',()=>{
      this.v={cx:0,cz:0,s:mapFit(this.w,this.h)};
      this.changeFilter('all');
    });
    compass.title='Fit the whole Reach';
    compass.setAttribute('aria-label',compass.title);
    this.el.append(this.cv, this.chips, compass, zoom, this.overlook);

    this.cv.addEventListener('pointerdown', this.onDown);
    this.cv.addEventListener('pointermove', this.onMove);
    this.cv.addEventListener('pointerup', this.onUp);
    this.cv.addEventListener('pointercancel', this.onUp);
    this.cv.addEventListener('wheel', this.onWheel, { passive: false });
    // Safari: keep pinches from zooming the page
    this.el.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  attach(host: HTMLElement): void {
    host.append(this.el);
    this.selected=null;
    this.prepare();
    this.ro?.disconnect();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(this.el);
    }
    // The player may have taken a ferry or an elevator since last
    // opening the chart. Always begin on the current floor.
    this.v.cx=this.d.player.pos.x;
    this.v.cz=this.d.player.pos.z;
    this.changeFilter(this.homeBand());
    this.chosen=0;
    this.route=this.d.director.chartRoute?.()??null;
    this.findVessels();
    this.updateKey();
    this.resize();
    this.draw();
  }

  detach(): void {
    this.ro?.disconnect();
    this.ro = null;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.ptrs.clear();
    this.paints.release();
  }

  dispose(): void {
    this.detach();
    this.el.remove();
  }

  isDiscovered(id: string): boolean {
    return this.disc.has(id);
  }

  meeting(call: ReachCall): void {
    this.v.s = mapFit(this.w, this.h) * 3.6;
    this.select({kind:'meeting', id:call.id}, true);
  }

  private meetings() {
    return this.d.rpg.reach.calls.filter(c => c.active && (c.reply === 'meet' ||
      this.d.rpg.reach.following?.id === c.id ||
      this.selected?.kind === 'meeting' && c.id === this.selected.id));
  }

  select(p: MapPick | null, center = false): void {
    this.selected = p;
    this.updateKey();
    if (p && center) {
      const pos = this.pickPos(p);
      if (pos) {
        const height = p.kind==='island'?this.order.find(i=>i.def.id===p.id)?.def.y : (pos as Vector3).y;
        if(height!==undefined)this.changeFilter(this.homeBand(height));
        this.v.cx = pos.x;
        this.v.cz = pos.z;
        clampMapView(this.v, this.w, this.h);
      }
    }
    this.redraw();
  }

  private pickPos(p: MapPick): { x: number; z: number } | null {
    if (p.kind === 'meeting') {
      const call = this.d.rpg.reach.calls.find(c=>c.id===p.id);
      return call && this.d.director.reachDestination(call, _reachPoint) ? _reachPoint : null;
    }
    if (p.kind==='vessel')return this.vessels.find(ship=>ship.id===p.id)?.pos??null;
    if (p.kind === 'island') {
      const i = this.d.world.islands.find((x) => x.def.id === p.id);
      return i ? { x: i.def.x, z: i.def.z } : null;
    }
    return this.shrineList().find((s) => s.id === p.id)?.pos ?? null;
  }

  /** Recompute discovery + draw order (on every open). */
  private prepare(): void {
    const isl = this.d.world.islands;
    if (this.order.length !== isl.length) this.order = [...isl].sort((a, b) => a.def.y - b.def.y);
    for (const i of isl) {
      if (this.outlines.has(i.def.id)) continue;
      this.outlines.set(i.def.id,rim(i));
    }
    const disc = this.d.director.discovered;
    const pts: Vector3[] = [this.d.player.pos];
    for (const id of disc) {
      const s = this.d.sites.get(id);
      if (s) pts.push(s.pos);
    }
    this.disc.clear();
    for (const i of isl) {
      const df = i.def;
      if (disc.has(df.id)) {
        this.disc.add(df.id);
        continue;
      }
      const reach = df.r + 45;
      for (const p of pts) {
        const dx = p.x - df.x;
        const dz = p.z - df.z;
        if (dx * dx + dz * dz < reach * reach && Math.abs(p.y - df.y) < 60) {
          this.disc.add(df.id);
          break;
        }
      }
    }
  }

  private resize(): void {
    // layout size, not the (possibly mid-animation, scaled) bounding rect
    const w = Math.max(1, this.el.clientWidth);
    const hh = Math.max(1, this.el.clientHeight);
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (w === this.w && hh === this.h && dpr === this.dpr && this.placed) {
      clampMapView(this.v, w, hh);
      return;
    }
    this.w = w;
    this.h = hh;
    this.dpr = dpr;
    this.cv.width = Math.round(w * dpr);
    this.cv.height = Math.round(hh * dpr);
    if (!this.placed && w > 40 && hh > 40) {
      this.placed = true;
      const fit = mapFit(w, hh);
      const zoom=this.d.layout()==='portrait'?3.15:this.d.layout()==='landscape'?3.05:2.84;
      this.v.s = fit*zoom;
    }
    clampMapView(this.v, w, hh);
    this.draw();
  }

  redraw(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.draw();
    });
  }

  private zoomBy(k: number): void {
    zoomMapAt(this.v, this.w, this.h, this.w / 2, this.h / 2, k);
    this.redraw();
  }

  private changeFilter(tier:TierFilter){
    this.filter=tier;
    for(const e of this.chips.querySelectorAll<HTMLElement>('.chip')){
      const on=e.dataset.id===tier;
      e.classList.toggle('on',on);e.setAttribute('aria-pressed',String(on));
    }
    this.redraw();
  }

  private findVessels() {
    this.vessels.length=0;
    const {player,sites,rpg,director}=this.d;
    const town=sites.get('kitewick_deck')?.pos;
    if(town&&town.distanceToSquared(KITEWICK_HOME)>13*13)
      this.vessels.push({id:'kitewick_deck',name:'Kitewick',pos:town,hint:'Look for the gold sails and the boarding stage.'});
    const whale=sites.get('mossback')?.pos;
    if(whale&&(rpg.unlocked('great_updraft')||director.discovered.has('mossback')||
      whale.distanceToSquared(player.pos)<125*125||this.route?.legs.some(l=>l.toPlace==='mossback')))
      this.vessels.push({id:'mossback',name:'Old Mossback',pos:whale,hint:'Land on the meadow behind his eyes.'});
    const gull=sites.get('cinder_gull')?.pos;
    if(gull&&rpg.unlocked('cinder_gull'))
      this.vessels.push({id:'cinder_gull',name:'The Cinder Gull',pos:gull,hint:'Meet the rigging above the guns.'});
  }

  landName(id:string){
    if(id==='kitewick'&&this.vessels.some(s=>s.id==='kitewick_deck'))return 'Kitewick Cradle';
    return PLACE_NAMES[id]?.name;
  }

  private homeBand(y=this.d.player.pos.y):TierFilter{
    return y<210?'low':y<300?'road':'high';
  }

  private updateKey(){
    const r=this.route;
    const p=this.d.player.pos;
    const a=Math.round(p.y);
    const player='You · '+a+' m';
    if(this.selected?.kind==='meeting'){
      const call=this.d.rpg.reach.calls.find(c=>c.id===this.selected?.id);
      if(call&&this.d.director.reachDestination(call,_reachPoint)){
        const gap=Math.round(_reachPoint.y-p.y);
        const rise=Math.abs(gap)<4?'Same height':Math.abs(gap)+' m '+(gap>0?'above':'below');
        this.overlook.innerHTML=`<span class="chart-line">Invitation<small>${esc(player)}</small></span>
          <strong>Meet ${esc(call.name)}</strong>
          <span class="chart-rise">${Math.round(_reachPoint.distanceTo(p))} m · ${rise}<b>Back to calls</b></span>`;
        this.overlook.title='Back to calls';
        return;
      }
    }
    if(!r){
      this.overlook.innerHTML=`<strong>${player}</strong><small>${TIER_INFO[tierGroup(this.homeBand())].name}</small>`;
      this.overlook.title='Find my position';
      return;
    }
    const on=r.legs[this.chosen];
    const line=this.chosen>0&&on?on.label:r.label;
    const text=on?legText(on):bearingText(r.origin,r.waypoint);
    const caption=this.chosen>0?'Crossing '+(this.chosen+1):routeState(r);
    this.overlook.innerHTML=`<span class="chart-line"><i class="gem"></i>${esc(caption)}<small>${esc(player)}</small></span>
      <strong>${esc(line)}</strong>${section(r)}
      <span class="chart-rise">${esc(text)}<b>${r.legs.length>1?r.legs.length+' legs':''}</b></span>`;
    this.overlook.title='Show '+line;
  }

  focusLeg(i:number){
    const route=this.route;
    if(!route)return this.centerOnPlayer();
    const leg=route.legs[i];
    this.chosen=i;
    const pts=leg?[...leg.points]:[route.origin,route.waypoint];
    if(i===0)pts.push(route.waypoint);
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2]);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    this.v.cx=(x0+x1)*.5;this.v.cz=(z0+z1)*.5;
    this.v.s=Math.min((this.w-90)/Math.max(34,x1-x0),(this.h-92)/Math.max(34,z1-z0),mapFit(this.w,this.h)*4.35);
    const base=this.homeBand(pts[0][1]);
    this.changeFilter(pts.every(p=>this.homeBand(p[1])===base)?base:'all');
    this.updateKey();
    clampMapView(this.v,this.w,this.h);
    this.redraw();
  }

  private centerOnPlayer(): void {
    const p = this.d.player.pos;
    this.v.cx = p.x;
    this.v.cz = p.z;
    this.v.s = Math.max(this.v.s, mapFit(this.w, this.h) * 2.9);
    clampMapView(this.v, this.w, this.h);
    this.changeFilter(this.homeBand());
  }

  // ── input ──
  private readonly onDown = (e: PointerEvent): void => {
    this.cv.setPointerCapture?.(e.pointerId);
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
    if (this.ptrs.size === 1) this.moved = false;
    if (this.ptrs.size === 2) this.startPinch();
  };

  private startPinch(): void {
    const [a, b] = [...this.ptrs.values()];
    this.pinch.d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    this.pinch.mx = (a.x + b.x) / 2;
    this.pinch.my = (a.y + b.y) / 2;
    this.moved = true;
  }

  private readonly onMove = (e: PointerEvent): void => {
    const p = this.ptrs.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (this.ptrs.size === 1) {
      if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) this.moved = true;
      if (!this.moved) return;
      this.v.cx -= dx / this.v.s;
      this.v.cz -= dy / this.v.s;
      clampMapView(this.v, this.w, this.h);
      this.redraw();
    } else if (this.ptrs.size === 2) {
      const [a, b] = [...this.ptrs.values()];
      const dd = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const r = this.el.getBoundingClientRect();
      this.v.cx -= (mx - this.pinch.mx) / this.v.s;
      this.v.cz -= (my - this.pinch.my) / this.v.s;
      zoomMapAt(this.v, this.w, this.h, mx - r.left, my - r.top, dd / this.pinch.d);
      this.pinch.d = dd;
      this.pinch.mx = mx;
      this.pinch.my = my;
      this.redraw();
    }
  };

  private readonly onUp = (e: PointerEvent): void => {
    const p = this.ptrs.get(e.pointerId);
    this.ptrs.delete(e.pointerId);
    if (!p) return;
    if (this.ptrs.size === 1) {
      // one finger left after a pinch: keep panning from here, never tap
      const q = [...this.ptrs.values()][0];
      q.x0 = q.x;
      q.y0 = q.y;
      return;
    }
    if (this.ptrs.size === 0 && !this.moved && e.type === 'pointerup' && performance.now() - p.t0 < 600) {
      const r = this.el.getBoundingClientRect();
      this.tap(e.clientX - r.left, e.clientY - r.top);
    }
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const r = this.el.getBoundingClientRect();
    zoomMapAt(this.v, this.w, this.h, e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    this.redraw();
  };

  private sx(x: number): number {
    return this.w / 2 + (x - this.v.cx) * this.v.s;
  }
  private sy(z: number): number {
    return this.h / 2 + (z - this.v.cz) * this.v.s;
  }

  private visible(tier: string): boolean {
    return this.filter === 'all' || tierGroup(tier) === this.filter;
  }

  private shrineList(): { id: string; pos: Vector3; unlocked: boolean }[] {
    const rpg = this.d.rpg;
    const out = new Map<string, { id: string; pos: Vector3; unlocked: boolean }>();
    for (const it of this.d.sites.interactables) {
      if (it.kind !== 'shrine') continue;
      const id = it.id.startsWith('windshrine_') ? it.id.slice(11) : it.id;
      out.set(id, { id, pos: this.d.sites.get(id)?.pos ?? it.pos, unlocked: rpg.shrines.includes(id) });
    }
    for (const id of rpg.shrines) {
      const s = this.d.sites.get(id);
      if (s && !out.has(id)) out.set(id, { id, pos: s.pos, unlocked: true });
    }
    return [...out.values()];
  }

  private tap(x: number, y: number): void {
    // shrines first (generous radius), then the topmost island under the finger
    let best: MapPick | null = null;
    let bd = 26 * 26;
    for (const call of this.meetings()) {
      const pos = _reachPoint;
      if (!this.d.director.reachDestination(call, pos) || !this.visible(this.homeBand(pos.y))) continue;
      const d = (this.sx(pos.x)-x)**2 + (this.sy(pos.z)-28-y)**2;
      if (d < bd) {bd=d;best={kind:'meeting',id:call.id}}
    }
    for(const v of this.vessels){
      if(!this.visible(this.homeBand(v.pos.y)))continue;
      const d2=(this.sx(v.pos.x)-x)**2+(this.sy(v.pos.z)-13-y)**2;
      if(d2<bd){bd=d2;best={kind:'vessel',id:v.id}}
    }
    for (const s of this.shrineList()) {
      if(!this.visible(this.homeBand(s.pos.y)))continue;
      const dx = this.sx(s.pos.x) - x;
      const dy = this.sy(s.pos.z) - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bd) {
        bd = d2;
        best = { kind: 'shrine', id: s.id };
      }
    }
    if (!best) {
      const wx = this.v.cx + (x - this.w / 2) / this.v.s;
      const wz = this.v.cz + (y - this.h / 2) / this.v.s;
      for (let i = this.order.length - 1; i >= 0; i--) {
        const isl = this.order[i];
        if (!this.visible(isl.def.tier)) continue;
        const o = this.outlines.get(isl.def.id);
        if (o && pointInPoly(o, wx, wz) && Math.hypot(wx-isl.def.x,wz-isl.def.z)>=(isl.def.hole??0)) {
          best = { kind: 'island', id: isl.def.id };
          break;
        }
      }
    }
    this.selected = best;
    this.updateKey();
    this.redraw();
    this.onPick(best);
  }

  // ── painting ──
  private draw(): void {
    const g=this.g, w=this.w, h=this.h, s=this.v.s;
    if(w<2 || h<2)return;
    this.el.classList.toggle('full-chart',s<=mapFit(w,h)*1.08 && h<w);
    const X=(x:number)=>this.sx(x),Y=(z:number)=>this.sy(z);
    g.setTransform(this.dpr,0,0,this.dpr,0,0);
    skyChart(g,w,h,X(0),Y(0),s);
    const tier=this.homeBand();
    const all=this.filter==='all';
    const drawOrder=all?
      this.order.slice().sort((a,b)=>Number(tierGroup(a.def.tier)===tier)-Number(tierGroup(b.def.tier)===tier)):
      this.order;
    // Unseen coasts have been sketched in by other riders. The Warden
    // adds local names and colour when she lands or passes nearby.
    for(const isl of drawOrder){
      const d=isl.def,line=this.outlines.get(d.id);
      if(!line||!this.visible(d.tier))continue;
      const x=X(d.x),y=Y(d.z),r=(d.r*1.52+14)*s;
      if(x<-r||x>w+r||y<-r||y>h+r)continue;
      const selected=this.selected?.kind==='island'&&this.selected.id===d.id;
      g.globalAlpha=all&&!selected&&tierGroup(d.tier)!==tier ? .61 : 1;
      this.paints.draw(g,isl,line,x,y,s,this.disc.has(d.id),selected);
    }
    g.globalAlpha=1;
    bridges(g,this.d.ways??[],X,Y,s,y=>this.visible(this.homeBand(y)));
    for(const ship of this.vessels){
      if(!this.visible(this.homeBand(ship.pos.y)))continue;
      const x=X(ship.pos.x),y=Y(ship.pos.z);
      vessel(g,ship.id,x,y-8,clamp(s*.49,.63,1.54));
    }
    if(this.route)itinerary(g,this.route,X,Y,this.chosen);
    this.drawLabels();
    this.drawMarks();
    for (const call of this.meetings()) {
      const pos = _reachPoint;
      if (!this.d.director.reachDestination(call, pos) || !this.visible(this.homeBand(pos.y))) continue;
      const selected = this.selected?.kind === 'meeting' && this.selected.id === call.id;
      const x=X(pos.x), y=Y(pos.z);
      const name = (selected ? 'Meet ' : '') + call.name;
      g.save();
      g.font = 'bold 14px '+SERIF;
      const hw = Math.ceil(g.measureText(name).width/2) + 12;
      g.translate(x,y);
      g.fillStyle='#492441';
      g.strokeStyle=selected?'#ffe6a1':'#fff3c6';
      g.lineWidth=2;
      g.beginPath();
      g.moveTo(0,-1);g.lineTo(-7,-16);g.lineTo(-hw+7,-16);
      g.lineTo(-hw,-29);g.lineTo(-hw+7,-42);
      g.lineTo(hw-7,-42);g.lineTo(hw,-29);g.lineTo(hw-7,-16);g.lineTo(7,-16);g.closePath();
      g.fill();g.stroke();
      g.fillStyle='#ffecb5';
      g.textAlign='center';g.textBaseline='middle';
      g.fillText(name,0,-28);
      g.restore();
    }
    windRose(g,w-34,42,22.5);
  }

  private drawLabels(): void {
    const g=this.g;
    const placed:[number,number,number,number][]=[];
    const seen=new Set<string>();
    const size=Math.round(clamp(11.5+this.v.s*1.55,12,18));
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    const avoid=(p:Vector3,r:number)=>{
      const x=this.sx(p.x),y=this.sy(p.z);
      placed.push([x-r,y-r,x+r,y+r]);
    };
    avoid(this.d.player.pos,18);
    if(this.d.director.waypoint)avoid(this.d.director.waypoint.pos,14);
    for(const s of this.shrineList())if(this.visible(this.homeBand(s.pos.y)))avoid(s.pos,12);
    for(const mark of this.d.director.questMarkers())if(mark.kind!=='questActive')avoid(mark.pos,11);
    placed.push([0,0,Math.min(this.w,355),57],[this.w-68,0,this.w,69],
      [this.w-61,this.h-(this.d.layout()==='portrait'?220:165),this.w,this.h],
      [0,this.h-this.overlook.offsetHeight-20,this.overlook.offsetWidth+15,this.h]);
    for(const ship of this.vessels){
      if(!this.visible(this.homeBand(ship.pos.y)))continue;
      const x=this.sx(ship.pos.x),y=this.sy(ship.pos.z);
      placed.push([x-27,y-44,x+28,y+5]);
      const chosen=this.selected?.kind==='vessel'&&this.selected.id===ship.id;
      if(!chosen&&this.v.s<1.3)continue;
      const name=ship.name;
      g.font=`700 ${size}px ${SERIF}`;
      const half=g.measureText(name).width/2+4;
      const sx=clamp(x,half+4,this.w-half-4);
      const yy=y-20-clamp(this.v.s*.49,.63,1.54)*29;
      if(y<0||y>this.h||x<0||x>this.w||yy<18)continue;
      placed.push([sx-half,yy-size*.62,sx+half,yy+size*.62]);
      g.strokeStyle='#4a263c';g.lineWidth=4.2;g.strokeText(name,sx,yy);
      g.fillStyle='#fff1bf';g.fillText(name,sx,yy);
    }
    const list=this.order.filter(i=>this.disc.has(i.def.id)&&this.visible(i.def.tier)).sort((a,b)=>b.def.r-a.def.r);
    for(const {def:d} of list){
      const name=this.landName(d.id)??d.name;
      if(!name||seen.has(name))continue;
      const big=d.r>=28;
      g.font=`${big?700:600} ${big?size:size-1}px ${SERIF}`;
      const tw=g.measureText(name).width;
      const x=clamp(this.sx(d.x),tw/2+10,this.w-tw/2-10),y=this.sy(d.z),r=d.r*this.v.s;
      if(Math.abs(x-this.sx(d.x))>r+14 || y<-r || y>this.h+r)continue;
      const offsets=[r*.62+size,-r-size,r+size*1.7,-r*.43,0];
      for(const off of offsets){
        const yy=y+off;
        const b:[number,number,number,number]=[x-tw/2-4,yy-size/2-3,x+tw/2+4,yy+size/2+3];
        if(b[0]<1||b[1]<4||b[2]>this.w-1||b[3]>this.h-3)continue;
        if(placed.some(a=>b[0]<a[2]&&b[2]>a[0]&&b[1]<a[3]&&b[3]>a[1]))continue;
        placed.push(b);seen.add(name);
        g.lineWidth=size*.3;g.strokeStyle='#fff2cb';g.strokeText(name,x,yy);
        g.fillStyle=d.tier==='low'?'#452648':'#4c2434';g.fillText(name,x,yy);
        break;
      }
    }
  }

  private drawMarks(): void {
    const g = this.g;
    const dir = this.d.director;
    // quest givers / turn-ins
    for (const m of dir.questMarkers()) {
      if(!this.visible(this.homeBand(m.pos.y)))continue;
      const x = this.sx(m.pos.x);
      const y = this.sy(m.pos.z);
      jobPin(g,m.kind,x,y,8.5);
    }
    // wind shrines
    for (const s of this.shrineList()) {
      if(!this.visible(this.homeBand(s.pos.y)))continue;
      const x = this.sx(s.pos.x);
      const y = this.sy(s.pos.z);
      const sel = this.selected?.kind === 'shrine' && this.selected.id === s.id;
      const r = sel ? 12 : 9.5;
      g.save();
      if (s.unlocked) {
        g.shadowColor = 'rgba(255,200,110,0.9)';
        g.shadowBlur = sel ? 14 : 8;
      }
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = s.unlocked ? '#f8d27e' : 'rgba(255,244,226,0.7)';
      g.fill();
      g.restore();
      g.lineWidth = sel ? 2.4 : 1.6;
      g.strokeStyle = s.unlocked ? '#3b2340' : 'rgba(110,70,80,0.6)';
      g.stroke();
      // flame
      const k = r / 9.5;
      g.beginPath();
      g.moveTo(x, y - 6 * k);
      g.bezierCurveTo(x + 4.5 * k, y - 1 * k, x + 3.5 * k, y + 4.5 * k, x, y + 4.5 * k);
      g.bezierCurveTo(x - 3.5 * k, y + 4.5 * k, x - 4.5 * k, y - 1 * k, x, y - 6 * k);
      g.fillStyle = s.unlocked ? '#3b2340' : 'rgba(110,70,80,0.55)';
      g.fill();
    }
    // the tracked goal
    const wp = dir.waypoint;
    if (wp) {
      const x = clamp(this.sx(wp.pos.x), 10, this.w - 10);
      const y = clamp(this.sy(wp.pos.z), 10, this.h - 10);
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.shadowColor = 'rgba(255,196,100,0.9)';
      g.shadowBlur = 10;
      g.fillStyle = '#f8d27e';
      g.fillRect(-6, -6, 12, 12);
      g.shadowBlur = 0;
      g.lineWidth = 2;
      g.strokeStyle = '#fff8ea';
      g.strokeRect(-6, -6, 12, 12);
      g.restore();
    }
    // you
    const p = this.d.player.pos;
    const x = this.sx(p.x);
    const y = this.sy(p.z);
    g.beginPath();
    g.arc(x, y, 15, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,248,234,0.35)';
    g.fill();
    g.save();
    g.translate(x, y);
    // forward is (sin yaw, cos yaw) in (x, z); screen y grows with z
    g.rotate(Math.PI - this.d.player.yaw);
    g.beginPath();
    g.moveTo(0, -11);
    g.lineTo(8, 9);
    g.lineTo(0, 4.5);
    g.lineTo(-8, 9);
    g.closePath();
    g.fillStyle = '#fff8ea';
    g.fill();
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.strokeStyle = '#3b2340';
    g.stroke();
    g.restore();
  }
}

/** Even-odd test against an outline of x,z pairs. */
export function pointInPoly(o: ArrayLike<number>, x: number, z: number): boolean {
  let inside = false;
  const n = o.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = o[i * 2];
    const zi = o[i * 2 + 1];
    const xj = o[j * 2];
    const zj = o[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function createMenus(deps: MenuDeps): Menus {
  return new MenuSystem(deps);
}
