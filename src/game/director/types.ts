/** Public types of the director: the narrow host it drives, and what it exposes to the view. */
import type { Vector3 } from 'three';
import type { Emitter, GameEvents } from '../../core/events';
import type { Platform, PlayerMode, Rarity } from '../contracts';
import type { Combat } from '../combat';
import type { Rpg, StorageLike } from '../rpg';
import type { JourneySnapshot } from '../rpg/save';
import type { Sites } from '../../world/sites';
import type { AmbientSpawn } from '../data/spawns';
import type { WayKind, Ways } from '../../world/ways';

/** What the director may read / do to the player (the real Player satisfies it). */
export interface DirectorPlayer {
  readonly pos: Vector3;
  readonly vel: Vector3;
  readonly yaw: number;
  readonly mode: PlayerMode;
  readonly alive: boolean;
  /** The moving deck she stands on (a ship, the leviathan), if any. */
  readonly platform: Platform | null;
  /** On the ground (the real Player has it; without it a still foot counts). */
  readonly grounded?: boolean;
  /** Thrown by a gust vent, mid-arc. */
  readonly launched?: boolean;
  /** The river currently carrying the player board. */
  readonly currentRiver?: string;
  /** The actual wind under the rider, including a road still being woven. */
  readonly ridingPath?: readonly Vector3[];
  /** Input freeze (dialog, respawn fade). */
  frozen: boolean;
  mountBoard?(yaw?: number): boolean;
  teleport(p: Vector3, yaw?: number): void;
  revive(p: Vector3, yaw: number): void;
  die(): void;
}

/** The slice of an island the director needs (the real Island satisfies it). */
export interface DirectorIsland {
  readonly def: { readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly tier: string };
  topY(x: number, z: number): number | null;
}

/**
 * Everything the director drives. Build it from the Game:
 *   { rpg, combat, sites, player, input, islands: world.byId, world: physics }
 */
export interface DirectorHost {
  readonly rpg: Rpg;
  readonly combat: Combat;
  readonly sites: Sites;
  readonly player: DirectorPlayer;
  readonly input: { readonly scheme?: string; pressed(action: 'interact'): boolean };
  readonly islands: { get(id: string): DirectorIsland | undefined };
  /** Ground query (the physics WorldQuery satisfies it). */
  readonly world: { groundY(x: number, z: number, yFrom: number, maxDrop?: number): number | null };
  /**
   * The ways across (zone.ways). With them the waypoint routes: while the
   * objective is on another island it points at the first way to take.
   */
  readonly ways?: Ways | null;
  /**
   * Open-ground queries (Physics satisfies it, docs/SAVES.md). With it every place she is put
   * (a load, a respawn, a fast travel) is checked: a buried or groundless shrine point gives way
   * to the nearest open ground. Without it (flat test rigs) the points are trusted.
   */
  readonly ground?: DirectorGround | null;
}

export interface DirectorGround {
  isOpenGround(feet: Vector3): boolean;
  findOpenGround(near: Vector3, out: Vector3, maxR?: number): boolean;
}

export interface DirectorOptions {
  /** Where director state is saved (default: localStorage, else memory). */
  storage?: StorageLike;
  /** Defaults to the global bus. */
  bus?: Emitter<GameEvents>;
  /** Defaults to Math.random. */
  rng?: () => number;
  /** Ambient spawn table (default AMBIENT_SPAWNS; tests pass a subset). */
  ambient?: readonly AmbientSpawn[];
  /** Run the happening scheduler (default true). */
  happenings?: boolean;
  /**
   * The stamp of the world just built (Physics.stamp()). A save from another world keeps its
   * progress but not its "where": she wakes at her last shrine. Default '' (test rigs).
   */
  worldStamp?: string;
  /** The world owns the live roads and voyage. The director saves their committed state together. */
  journey?: {
    snapshot(): JourneySnapshot;
    restore(saved: JourneySnapshot): void;
  };
}

export type OrbState = 'pop' | 'rest' | 'magnet' | 'fly';

/** A loot drop flying around the world (read-only for the view). */
export interface LootOrb {
  /** Stable per orb object (pooled objects get a new id when reused). */
  id: number;
  dropId: number;
  readonly pos: Vector3;
  readonly vel: Vector3;
  /** Best rarity in the drop; null = marks only. */
  rarity: Rarity | null;
  age: number;
  state: OrbState;
}

/** A starfall windglass shard (pooled; skip entries with `active` false). */
export interface StarShard {
  active: boolean;
  readonly pos: Vector3;
  /** Landed and waiting to be caught. */
  landed: boolean;
  age: number;
}

/**
 * Where the tracked quest wants the player. While the objective is on another
 * place (island, gallery, ship) than the one she stands on, `pos` is the entry
 * of the first way of the shortest open route and `label` names it ("Rope
 * bridge to Kitewick"); `finalLabel` / `target` are the objective itself.
 */
export interface Waypoint {
  readonly pos: Vector3;
  label: string;
  /** Distance at which the world marker disappears, in metres. */
  near?: number;
  /** The objective's own text. */
  finalLabel?: string;
  /** The objective's own position. */
  readonly target?: Vector3;
  /** Kind of way `pos` is the entry of (null: `pos` is the objective). */
  kind?: WayKind | null;
  /** Id of that way (zone.ways), null when pointing at the objective. */
  wayId?: string | null;
  /** Where that way comes out (equals `target` when pointing at the objective). */
  readonly exit?: Vector3;
  /** Ways left to take, this one included (0 once on the objective's place). */
  legs?: number;
  /** She is on the way now (left its entry): `pos` is then its exit. */
  onWay?: boolean;
  /** The objective is held by a live elite (a shrine's warden): its name, else ''. */
  hold?: string;
  /** The next local control or manoeuvre at a multi-part objective. */
  instruction?: string;
  /** A live shot on Zephra, numbered from one. Zero hides the sight. */
  collar?: number;
}

export type QuestMarkerKind = 'questAvailable' | 'questTurnIn' | 'questActive' | 'questLater';

export interface QuestMarker {
  /** The npc interactable's live position (add its markerY for the icon). */
  pos: Vector3;
  npcId: string;
  kind: QuestMarkerKind;
  availableAt?: number | null;
  markerY?: number;
}
