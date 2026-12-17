/**
 * The game: owns every system and runs the frame.
 */
import { Vector3 } from 'three';
import { FirstWind } from '../fx/firstWind';
import { bus } from '../core/events';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { audio } from '../core/audio';
import { Engine, QUALITY, type Quality } from '../render/engine';
import { shared } from '../render/shared';
import { lightFromQuery, setLight } from '../render/look';
import { Sky } from '../render/sky';
import { World } from '../world/world';
import { boardingView } from '../world/leviathan/boarding';
import { ZONE } from '../world/layout';
import { Flows } from '../world/flow';
import { Sites } from '../world/sites';
import { CameraRig } from '../player/camera';
import { EYE, Player } from '../player/player';
import { createRpg, type Rpg } from './rpg';
import { createCombat, type Combat } from './combat';
import type { Enemy } from './contracts';
import '../world/worldEvents';
import { angleDelta, clamp, damp, dampAngle, smoothstep } from '../util/noise';
import { MillerJourney } from '../world/mill/miller';
import { AirwayView } from '../fx/airwayView';
import { homecoming } from '../entities/zephra/home';
import { OdaView } from '../fx/odaView';
import { GameFx } from '../fx/gameFx';
import { EnemyViews } from '../entities/enemyViews';
import { bindAudio, MoodDirector } from './audioBindings';
import { Ceremony } from '../world/tide/ceremony';
import { createDirector, type Director } from './director';
import { createJourneySaveAdapter } from './director/journeySave';
import { ReachTravel } from './director/reachTravel';
import { OdaJourney } from './director/odaJourney';
import { guideOrchard } from '../hud/firstFlight';
import { guideLift } from '../hud/handoff';
import { listen } from '../world/belfry/answer';
import { lureBells } from '../world/belfry/lures';
import { Hud } from '../hud/hud';
import { createMenus } from '../hud/menus';
import { FerryWatchView } from '../fx/ferryWatch';
import { HappeningView } from '../fx/happeningView';
import { OrbView } from '../fx/orbView';
import { lowerLanding } from '../world/keepsakes/nan';
import { specialDelivery } from '../world/keepsakes/stowaway';
import { cartBells } from '../world/keepsakes/dell';
import { kiteMothersFlock } from '../world/keepsakes/flock';
import { WindfallVigil } from '../world/windfall/vigil';
import { pimWall } from '../world/keepsakes/pim';
import { GroundShade } from '../render/groundShade';
import { marketDay } from '../world/kitewick/marketDay';
import { marketMemories } from '../world/keepsakes/square';
import { departureWork } from '../world/kitewick/launchActing';
import { Zone } from '../world/zone';
import { defaultStorage, purgeLegacySaves } from './rpg/save';
import { buildWorld } from './buildWorld';

export type GameCreationStage = 'physics' | 'world';

export class Game {
  readonly engine: Engine;
  readonly sky: Sky;
  readonly world: World;
  readonly physics: Physics;
  readonly flows = new Flows();
  readonly sites = new Sites();
  readonly input: Input;
  readonly rpg: Rpg;
  readonly rig: CameraRig;
  readonly player: Player;
  readonly combat: Combat;
  readonly fx: GameFx;
  readonly enemyViews: EnemyViews;
  readonly zone: Zone;
  readonly vigil: WindfallVigil;
  private talkingTo: string | null = null;
  readonly director: Director;
  readonly lanterns: Ceremony;
  readonly reachTravel: ReachTravel;
  readonly hud: Hud;
  readonly moods = new MoodDirector();
  /** Set by the world/director: what the music should know. */
  readonly moodCtx = { inCombat: false, bossActive: false, tier: 'road' as 'low' | 'road' | 'high' | 'crown', inVillage: false, inDungeon: false, flying: false, title: false, victory: false };
  time = 0;
  /** Global time scale (hit-stop, the catch). */
  timeScale = 1;
  private hitStop = 0;
  private slowT = 0;
  private slowScale = 1;
  fps = 60;
  paused = false;
  /** A full-screen card (title, ending) is up: input belongs to it. */
  overlay = false;
  /** While the title card is up the camera cranes slowly over the Reach instead of sitting behind the hero. */
  titleCam = false;
  private talkCam = false;
  private roadTalk = false;
  private watchingRaid = false;
  private talkSide = 1;
  private talkAt = new Vector3();
  private firstWind?: FirstWind;
  private readonly odaView: OdaView;
  private titleWasOpen = false;
  private titleHandoff = false;
  readonly menus: ReturnType<typeof createMenus>;
  readonly orbView: OrbView;
  readonly happenView: HappeningView;
  private bossT = 0;
  private orchardGuest: Enemy | null = null;
  private galeTurn = 0;
  private galeLand = 0;
  private orchardSide = 0;
  private wasFp = false;
  private settleT = 0;
  private last = performance.now();
  private acc = 0;
  /** Let the studio show an opponent in its idle pose until the first input. */
  holdCombat = false;
  readonly onUpdate: ((dt: number) => void)[] = [];
  readonly onLate: ((dt: number) => void)[] = [];
  /** The stamp of the solid world, taken once after it is built and before any save is read (docs/SAVES.md). */
  readonly worldStamp: string;

  static async create(canvas: HTMLCanvasElement, root: HTMLElement, quality?: Quality,
      announce?: (stage: GameCreationStage) => void | Promise<void>): Promise<Game> {
    await announce?.('physics');
    const physics = await Physics.create(ZONE.cloudY);
    await announce?.('world');
    return new Game(canvas, root, physics, quality);
  }

  private constructor(canvas: HTMLCanvasElement, root: HTMLElement, physics: Physics, quality?: Quality) {
    const params = new URLSearchParams(location.search);
    const coarse = params.has('tier') ? params.get('tier') === 'phone' : matchMedia('(pointer: coarse)').matches;
    // before anything reads a save: the pre-fix saves go, once, for everyone (docs/SAVES.md)
    const gone = purgeLegacySaves(defaultStorage());
    if (gone.length) console.info(`saves: removed the pre-fix save (${gone.join(', ')})`);
    this.engine = new Engine(canvas, quality ?? (coarse ? QUALITY.mid : QUALITY.high));
    setLight(this.engine, lightFromQuery(params.get('look')));
    this.physics = physics;
    this.engine.sky = this.sky = new Sky(this.engine.scene, { cloudY: ZONE.cloudY });
    // the solid world in the game's own order (buildWorld: the tests build through it too)
    const built = buildWorld({ scene: this.engine.scene, physics, sites: this.sites, flows: this.flows, grassDensity: this.engine.quality.grassDensity });
    this.world = built.world;
    this.zone = built.zone;
    // every static collider is placed: stamp the world before the rpg (which loads its save) exists
    this.worldStamp = physics.stamp();

    this.input = new Input({ canvas, root });
    this.rpg = createRpg({ autoload: false });
    this.reachTravel = new ReachTravel(this.rpg, this.sites, physics, this.zone.windRoads, this.zone.brisaRescue);
    this.rig = new CameraRig(this.engine, physics);
    this.player = new Player(physics, this.input, this.rig, this.rpg);
    this.player.flow = this.flows;
    this.engine.scene.add(this.player.root);
    this.engine.scene.add(this.engine.camera);
    this.engine.camera.add(this.player.viewmodel);
    this.engine.camera.near = 0.12;

    this.combat = createCombat({ world: physics, player: this.player, stats: () => this.rpg.combatStats() });
    this.player.combat = this.combat;
    this.fx = new GameFx(this.engine.scene, this.player, this.rig, this.combat, coarse ? 1100 : 1800, physics);
    this.enemyViews = new EnemyViews(this.engine.scene, this.fx.fx);
    this.zone.bind({ player: this.player, combat: this.combat, rpg: this.rpg, fx: this.fx.fx });
    const bells = cartBells(this.zone, this.enemyViews);
    this.onLate.push(bells.update, specialDelivery(this.zone), lowerLanding(this.zone));
    bus.on('playerSwingHit', ({ tag, origin, dir, range, arcDeg }) => {
      if (tag === 'fan' || tag === 'gust') {
        this.zone.windRoads.millstone.fan(origin, dir, range, arcDeg);
        bells.strike(origin, dir, range, arcDeg);
      }
    });
    const miller = new MillerJourney(this.zone, this.reachTravel);
    const airways = new AirwayView(this.engine.scene, this.zone, this.player, this.reachTravel, miller);
    this.onLate.push(dt => airways.update(dt));
    bindAudio(audio,bus,{presentLevel:play=>this.fx.queueLevel(play)});

    this.player.teleport(this.zone.start, this.zone.startYaw);
    this.rig.snapBehind(this.zone.startYaw, -0.1);
    physics.step(1 / 60);

    this.director = createDirector(
      { rpg: this.rpg, combat: this.combat, sites: this.sites, player: this.player, input: this.input, islands: this.world.byId, world: physics, ways: this.zone.ways, ground: physics },
      {
        worldStamp: this.worldStamp,
        journey: createJourneySaveAdapter(this.zone, this.rpg),
      },
    );
    this.vigil=new WindfallVigil(this);
    this.zone.odaJourney = new OdaJourney(this.zone, this.player, this.rpg, this.director, this.reachTravel);
    this.onLate.push(marketMemories(this.zone), pimWall(this.zone), kiteMothersFlock(this.zone));
    this.onLate.push(departureWork(this.zone), boardingView(this.zone, this.director));
    const watch = new FerryWatchView(this.zone,this.director);
    this.onLate.push(dt => watch.update(dt));
    this.odaView = new OdaView(this.zone, this.player, this.fx.fx, this.enemyViews);
    this.onLate.push(dt => this.odaView.update(dt), homecoming(this));
    bus.on('enemyHit', ({ enemy, tag }) => {
      if (tag === 'fan_reversal' && enemy.spawnId === 'westgate_duel') {
        this.orchardGuest = enemy;
        this.orchardSide = 0;
      }
    });
    bus.on('enemyRemoved', ({ enemy }) => {
      if(enemy===this.orchardGuest)this.orchardGuest=null;
    });
    this.player.respawnPoint = (out) => this.director.shrinePoint(out);
    this.hud = new Hud({ root: root.querySelector('#hud') as HTMLElement, input: this.input, rpg: this.rpg, player: this.player, rig: this.rig, combat: this.combat, physics: this.physics, world: this.world, sites: this.sites, ways: this.zone.ways.ways });
    this.hud.director = this.director;
    this.lanterns = new Ceremony(this, coarse);
    if (params.get('look') === 'tide') this.lanterns.preview(true);
    this.onUpdate.push(dt => this.lanterns.tick(dt));
    const shade = new GroundShade(this);
    this.onLate.push(dt => this.lanterns.render(dt), marketDay(this, shade), shade.update);
    guideLift(this);
    guideOrchard(this);
    this.onUpdate.push(listen(this));
    lureBells(this.zone);
    this.menus = createMenus({
      ways: this.zone.ways.ways,
      renderer: this.engine.renderer,
      root: this.hud.root, rpg: this.rpg, director: this.director, world: this.world, sites: this.sites, player: this.player, input: this.input, audio,
      quality: () => this.engine.quality.name,
      setQuality: (n) => this.engine.setQuality(QUALITY[n]),
      layout: () => this.hud.layout,
      onTeleport: (yaw) => this.rig.snapBehind(yaw),
      onUnstuck: () => {
        const how = this.player.unstuck();
        if (how) this.rig.snapBehind(this.player.yaw);
        return how === 'nearest' ? 'Back on open ground. Still stuck? Press Unstuck again to wake at your shrine.'
          : how === 'respawn' ? 'The wind carries you back to your shrine.' : null;
      },
    });
    bus.on('playerUnstuck', (e) => {
      if (e.reason !== 'button' && e.how !== 'stay') this.rpg.core.toast('The wind lifts you free.', 'info');
    });
    this.menus.onChange = (open) => {
      this.paused = open;
      this.hud.menuOpen = open;
      this.input.uiOpen = open || this.rpg.dialog.current !== null || this.overlay;
    };
    this.hud.onMenu = (n, callId) => this.menus.toggle(n, callId);
    this.hud.onShop = (id) => this.menus.open('shop', id);
    this.hud.onBounty = () => this.menus.open('bounty');
    bus.on('interacted', (e) => {
      if (e.id === 'bounty_board') this.menus.open('bounty');
    });
    bus.on('enemyKilled', (e) => {
      // a boss's last moment hangs in the air
      if (e.enemy.rank === 'boss') {
        this.slowScale = 0.2;
        this.slowT = 1.5;
      }
    });
    this.orbView = new OrbView(this.engine.scene, () => this.director.orbs, this.fx.fx);
    this.happenView = new HappeningView(this.engine.scene, {
      shards: () => this.director.shards,
      active: (id) => this.rpg.happenings.isActive(id),
      raidCenter: () => this.director.raidCenter,
      mossback: () => this.sites.get('mossback')?.pos ?? null,
      player: () => this.player.pos,
    }, this.fx.fx);

    // feel: hit-stop and slow motion requests
    bus.on('enemyHit', (e) => {
      if (!e.fromPlayer) return;
      const big = e.killed || e.crit || e.shove > 8;
      this.requestHitStop(big ? 0.085 : 0.045);
      this.rig.shake(big ? 0.32 : 0.14);
    });
    bus.on('galeSignal', ({ stage }) => {
      this.galeTurn = stage === 'vane' ? .72 : 0;
      this.galeLand = stage === 'wing' ? 1.82 : 0;
    });
    bus.on('playerCatch', () => this.requestSlow(0.35, 0.5));
    bus.on('dialogChanged', (e) => (this.talkingTo = e.view?.npcId ?? null));
    // you wake facing out from the shrine: the view looks back at you with the crystal alight behind,
    // not down the fall, and not from inside the crystal
    bus.on('playerRespawned', () => {
      this.rig.yaw = this.player.yaw + (this.rpg.lastShrine === 'kitewick_bell' ? 0 : 2.5);
      this.rig.pitch = -0.1;
    });
  }

  /** Restore the shrine's facing as well as its current position. */
  continueGame(): void {
    if (this.director.load()) this.rig.snapBehind(this.player.yaw, -.11);
  }

  /** Wipe progress and stand at the west gate. */
  newGame(): void {
    this.director.reset();
    this.player.teleport(this.zone.start, this.zone.startYaw);
    this.rig.snapBehind(this.zone.startYaw, -0.1);
  }

  requestHitStop(sec: number): void {
    this.hitStop = Math.max(this.hitStop, sec);
  }
  requestSlow(scale: number, sec: number): void {
    this.slowScale = scale;
    this.slowT = sec;
  }

  start(): void {
    const loop = (now: number) => {
      const real = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame(real);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  frame(real: number): void {
    this.fps += (1 / Math.max(real, 1e-3) - this.fps) * 0.05;
    this.engine.resize();
    let dt = real;
    // Keep the saved party, schedule and encounter clock exactly where
    // the player left them until the title choice has been made.
    if (this.paused || this.overlay || this.titleCam) dt = 0;
    // hit-stop freezes the world for a few frames; slow-mo stretches a moment
    if (this.hitStop > 0) {
      this.hitStop -= real;
      dt *= 0.04;
    }
    if (this.slowT > 0) {
      this.slowT -= real;
      const k = clamp(this.slowT / 0.15, 0, 1);
      dt *= 1 + (this.slowScale - 1) * k;
    }
    dt *= this.timeScale;
    this.time += dt;

    this.input.update(real);
    if (!this.titleCam && (this.titleWasOpen || this.titleHandoff)) this.updateTitleHandoff();
    if (dt > 0) {
      for (const f of this.onUpdate) f(dt);
      this.physics.step(dt);
      this.player.update(dt);
      this.sites.update();
      this.zone.odaJourney?.update(dt);
      this.reachTravel.update(dt, this.zone.kitewick?.state.phase);
      if (!this.holdCombat) this.combat.update(dt);
      this.rpg.update(dt);
      this.director.update(dt);
      this.zone.update(dt);
      this.zone.npcs.placeResidents(this.reachTravel);
    }
    const p = this.player;
    this.rig.fpTarget = p.firstPerson ? 1 : 0;
    // Focus and menus can cancel aim while the player update is paused.
    if (!this.input.aiming) this.rig.adsTarget = 0;
    this.rig.mode = p.mode === 'board' ? 'board' : p.mode === 'dive' ? 'dive' : p.mode === 'vehicle' ? 'vehicle' : 'follow';
    if (this.titleCam) {
      this.titleWasOpen = true;
      this.firstWind ??= new FirstWind(this.zone.start);
      this.firstWind.view(this.rig, real);
    }
    // talking: the view comes round over the hero's shoulder onto whoever is speaking, and the hero turns to them
    this.vigil.update(dt);
    const actor = this.talkingTo ? this.zone.npcs.get(this.talkingTo) : undefined;
    const who = actor ? actor.node.getWorldPosition(this.talkAt) : null;
    const greeting = this.odaView.introduce(this.talkingTo === 'oda' ? this.hud.spokenLine : '', dt);
    if (who && !this.titleCam && p.mode === 'foot') {
      const dx = who.x - p.pos.x;
      const dz = who.z - p.pos.z;
      // A close approach must never shorten the lens boom. If the two
      // roots coincide stay on the speaker's existing eyeline.
      const d = Math.hypot(dx, dz);
      const facing = actor!.yaw + (actor!.node.parent?.rotation.y ?? 0);
      const fx = d > .09 ? dx / d : -Math.sin(facing);
      const fz = d > .09 ? dz / d : -Math.cos(facing);
      // the shoulder away from any wall: the side the camera is already on
      if (!this.talkCam) {
        const c = this.engine.camera.position;
        this.talkSide = (c.x - p.pos.x) * fz - (c.z - p.pos.z) * fx >= 0 ? 1 : -1;
        // Oda stands off the road. Keep the player's view down the
        // first bridge while the conversation turns the Warden to her.
        this.roadTalk = this.talkingTo === 'oda' && this.zone.odaJourney?.state.phase === 'opening' &&
          !this.rpg.flag('starter_ram') && !this.rpg.flag('opening_kitewick') &&
          dz < 0 && Math.cos(this.rig.yaw - this.zone.startYaw) > .99;
      }
      // Maren speaks with the hand opposite the tall bell staff. Look
      // past that hand and keep her face and the brass hoop side by side.
      const staff = !!actor!.staff;
      const s = staff ? -1 : this.talkSide;
      // a tall frame is narrow: the view steps further round her shoulder so she is a sliver at the edge, never a back across the middle
      const tall = this.engine.camera.aspect < 1;
      const scale = actor!.man.scale;
      // Leave room in portrait for the bell hoop and the unfolding hawk.
      const wide = staff || actor!.id === 'suli';
      const range = (tall ? (wide ? 1.191 : .984) : 1.148) * scale;
      const side = (tall ? .408 : .527) * scale * s;
      const aim = (tall ? (staff ? .212 : .048) : .184) * scale * s;
      // Conversations track the moving speaker. Stay lateral to the hero,
      // and high enough to see over the workshop counter.
      this.rig.cinePos.set(who.x - fx * range + fz * side, who.y + 1.578*scale, who.z - fz * range - fx * side);
      this.rig.cineLook.set(who.x - fz * aim, who.y + 1.398*scale, who.z + fx * aim);
      if (this.talkingTo === 'oda' && this.roadTalk) this.odaView.showPilot(who, this.rig, scale);
      this.rig.cineRate = 5.7;
      this.watchingRaid=actor!.id==='pim'&&this.vigil.frame(who,tall);
      this.rig.cineTarget = 1;
      this.talkCam = true;
      const yaw=this.watchingRaid ? -1.505 : Math.atan2(fx, fz);
      p.yaw = dampAngle(p.yaw, yaw, 8, real);
    } else if (this.talkCam) {
      this.talkCam = false;
      this.rig.cineTarget = 0;
      // the follow camera picks up from behind the hero, looking the way they were talking
      if (!this.roadTalk) {
        this.rig.yaw = p.yaw;
        this.rig.pitch = this.watchingRaid ? (this.engine.camera.aspect<1?.092:.145) : -.12;
      }
      this.roadTalk = false;
      // The first incoming shot comes from the flank. Let Suli's
      // farewell hand the player that bearing once, then release it.
      const line=this.director.mossbackLine;
      if(line?.phase==='taut'&&(line.age??0)<.125&&line.anchor.pos.distanceToSquared(p.pos)<115){
        const at=line.anchor.pos;
        const bearing=Math.atan2(at.x-p.pos.x,at.z-p.pos.z);
        // Leave the cutting eye at the side of the Warden's head.
        const cross=(at.z-p.pos.z)*(line.landing.pos.x-at.x)-(at.x-p.pos.x)*(line.landing.pos.z-at.z);
        this.rig.yaw = bearing + (cross>0 ? .167 : -.167);
        this.rig.pitch = -.211;
      }
      this.watchingRaid=false;
    }
    // lowering a ranged weapon: the view you were aiming with (often up at the sky) settles back behind the shoulder
    if (this.wasFp && !p.firstPerson) this.settleT = 0.7;
    this.wasFp = p.firstPerson;
    if (this.settleT > 0) {
      this.settleT -= real;
      if (this.rig.idleLook > 0.15) this.rig.pitch = damp(this.rig.pitch, clamp(this.rig.pitch, -0.45, -0.08), 7, real);
    }
    // Keep the encounter clock while mounting or drawing. Manual look always has priority.
    const boss = this.director.boss;
    const idleFraming = this.input.uiOpen ? 0 : smoothstep(0.55, 1.2, this.rig.idleLook);
    if (boss && boss.alive) {
      this.bossT += real;
      const followFight = !p.firstPerson && this.rig.mode === 'follow';
      const opening = this.bossT < 1.4;
      const assist = followFight ? idleFraming : 0;
      this.rig.extraDist = damp(this.rig.extraDist, followFight ? clamp(boss.height * 0.9 - 1.8, 0, 6) : 0, 2, real);
      if (followFight) this.rig.mode = 'boss';
      this.rig.focus = assist > 0 ? boss.pos : null;
      this.rig.focusWeight = assist * (opening ? 1.6 : 0.5);
      this.rig.pitch = damp(this.rig.pitch, -0.12, assist * (opening ? 4 : 1.2), real);
    } else if (this.bossT > 0 && this.slowT > 0 && !p.firstPerson && this.rig.mode === 'follow') {
      this.rig.mode = 'boss';
      if (idleFraming === 0) {
        this.rig.focus = null;
        this.rig.focusWeight = 0;
      }
    } else if (this.bossT > 0 || (!this.rig.focus && this.rig.extraDist > 0.01)) {
      this.bossT = 0;
      this.rig.extraDist = damp(this.rig.extraDist, 0, 4, real);
      this.rig.focus = null;
      this.rig.focusWeight = 0;
    }
    // A quiet hand lets the wind set the board down facing the bird.
    // A look, movement, weapon draw or jump keeps the player's bearing.
    if (this.galeTurn > 0 || this.galeLand > 0) {
      const rig = this.rig;
      if (!p.alive || p.firstPerson || p.mode !== 'board' ||
          Math.hypot(this.input.move.x, this.input.move.y) > .11 || this.input.pressed('jump')) {
        this.galeTurn = this.galeLand = 0;
      } else if (!this.input.uiOpen) {
        const steer = rig.idleLook > .14 && rig.motionScale > 0;
        if (this.galeTurn > 0) {
          this.galeTurn -= real;
          if (steer) {
            rig.yaw = dampAngle(rig.yaw, p.yaw, 6.1, real);
            rig.pitch = damp(rig.pitch, -.056, 5.1, real);
          }
        } else {
          this.galeLand -= real;
          if (!p.boardHold && this.galeLand > .85) p.holdBoardOnGround();
          if (p.boardHold && steer) {
            const at = this.combat.enemies.find(m => m.spawnId === 'shrine_gale_warden' && m.alive)?.pos
              ?? this.sites.pos('shrine_gale');
            if (at) {
              const range = Math.hypot(at.x - p.pos.x, at.z - p.pos.z);
              rig.yaw = dampAngle(rig.yaw, Math.atan2(at.x - p.pos.x, at.z - p.pos.z), 3.34, real);
              rig.pitch = damp(rig.pitch, clamp(Math.atan2(at.y - p.pos.y - 1, range) - .08, -.36, .34), 4.16, real);
            }
          }
        }
      }
    }
    // Leave open space on the side where the ram skidded. The hero
    // stays in view. A look or a step ends the assist for this meeting.
    const guest = this.orchardGuest;
    if (guest) {
      const rig = this.rig;
      if (!guest.fx.shoulderRest || !guest.alive || !p.alive || p.mode !== 'foot' || p.firstPerson ||
          rig.idleLook < .12 || Math.hypot(this.input.move.x, this.input.move.y) > .24 || boss) {
        this.orchardGuest = null;
      } else if (!this.input.uiOpen && guest.state !== 'stagger' && rig.motionScale > 0) {
        const eating = guest.fx.shoulderRest === 2;
        const x = eating ? guest.fx.appleX ?? guest.pos.x : guest.pos.x;
        const z = eating ? guest.fx.appleZ ?? guest.pos.z : guest.pos.z;
        const target = Math.atan2(x - p.pos.x, z - p.pos.z);
        const delta = angleDelta(rig.yaw, target);
        this.orchardSide ||= Math.sign(delta) || 1;
        const margin = (rig.camera.aspect < 1 ? .248 : .41) * clamp(5 / Math.hypot(x - p.pos.x, z - p.pos.z), .72, 1.46);
        if (Math.abs(delta) < 1.62) rig.yaw = dampAngle(rig.yaw, target - margin * this.orchardSide, 3.9 * idleFraming, real);
      }
    }
    this.hud.root.classList.toggle('windfall', !!this.orchardGuest);
    const hs = Math.hypot(p.vel.x, p.vel.z);
    const kick = p.mode === 'board' ? clamp((hs - 8) * 1.0, 0, 20) + (p.boostT > 0 ? 6 : 0) : p.mode === 'dive' ? clamp(-p.vel.y * 0.5, 0, 22) : clamp((hs - 6.5) * 2.2, 0, 6);
    this.rig.fovKick = damp(this.rig.fovKick, kick, 4, real);
    const tow = this.zone.kitewick?.state.leading ? this.zone.kitewick.node.position : undefined;
    const mooring = this.zone.kitewick?.state.phase === 'moored' ? this.zone.kitewick.node.position : undefined;
    this.rig.update(real, { pos: p.pos, vel: p.vel, yaw: p.yaw, eye: EYE, riverBend: p.riverBend, glowPitch: p.glowPitch, tow, mooring }, Math.hypot(this.input.move.x, this.input.move.y));
    this.zone.npcs.update(dt, this.player.pos, this.engine.camera.position, this.talkingTo, this.hud.spokenLine);
    this.enemyViews.update(dt, this.engine.camera.position, real);
    this.orbView.update(dt);
    this.happenView.update(dt);
    this.fx.update(dt, real, !!this.talkingTo || this.director.windfallStillness>.001);
    for (const f of this.onLate) f(dt);
    if (this.firstWind) {
      if (this.titleCam || this.titleHandoff) this.odaView.opening(this.firstWind, this.engine.camera, real, this.titleCam);
      else this.firstWind = undefined;
    }
    this.hud.update(real);
    this.menus.update(real);

    // post
    const post = this.engine.post;
    post.radialBlur = damp(post.radialBlur, p.mode === 'board' ? 0.38 * clamp((hs - 13) / 12, 0, 1) : p.mode === 'dive' ? clamp((-p.vel.y - 18) / 26, 0, 1) : 0, 5, real);
    post.boostTint = damp(post.boostTint, p.boostT > 0 ? 1 : 0, 6, real);
    post.dive = damp(post.dive, p.mode === 'dive' ? clamp((-p.vel.y - 20) / 30, 0, 1) : 0, 4, real);
    post.lowHp = damp(post.lowHp, this.rpg.hp / this.rpg.maxHp < 0.28 && !this.rpg.dead ? 1 : 0, 4, real);
    post.damage = damp(post.damage, 0, 5, real);
    // Keep Pim's horizon in focus when the point of her line is to
    // spot the raid. The aperture closes before movement resumes.
    const converse = this.talkCam && !this.watchingRaid && !this.titleCam && who;
    post.aperture = converse ? smoothstep(.68, .995, this.rig.cine) * (1 - greeting) : 0;
    if (converse) {
      const eye = this.engine.camera.position;
      post.focus = Math.hypot(eye.x - who.x, eye.z - who.z);
    }

    shared.uPlayerPos.value.copy(p.pos);
    this.engine.shadowFocus.copy(p.pos).addScaledVector(this.rig.forward, this.engine.quality.shadowRange * 0.45).setY(p.pos.y);
    this.sky.update(this.engine.camera.position);
    this.world.update(this.engine.camera.position);

    // audio beds
    const cam = this.engine.camera.position;
    audio.setListener(cam.x, cam.y, cam.z, this.rig.forward.x, this.rig.forward.z);
    if (audio.ready) {
      audio.setWind(p.speed01, clamp((p.pos.y - 12) / 430, 0, 1), 1 - this.director.windfallStillness);
      const drop = p.mode === 'board' && !p.platform ? clamp((-p.vel.y - 3) / 14, 0, 1) : 0;
      audio.setBoard(p.mode === 'board', clamp(hs / 26, 0, 1), p.boostT > 0, drop);
      audio.setDive(p.mode === 'dive' ? clamp((-p.vel.y - 15) / 30, 0, 1) : 0);
    }
    const mc = this.moodCtx;
    mc.inCombat = this.combat.inCombat();
    mc.bossActive = !!this.director.boss;
    mc.title = this.titleCam;
    const town = this.zone.kitewick;
    mc.inVillage = !!town && p.platform === town.platform;
    mc.flying = (p.mode === 'board' && !mc.inVillage) || p.mode === 'dive' || p.mode === 'vehicle';
    const gallery = this.sites.get('rootvault_g1');
    const heart = this.sites.get('rootvault_heart');
    const shaftRadius = gallery && heart ? Math.max(gallery.radius, heart.radius) + 2.8 : 0;
    mc.inDungeon = !!gallery && !!heart && p.pos.y <= gallery.pos.y + gallery.halfHeight &&
      p.pos.y >= heart.pos.y - 4 && (p.pos.x - gallery.pos.x) ** 2 + (p.pos.z - gallery.pos.z) ** 2 <= shaftRadius ** 2;
    mc.tier = p.pos.y > 440 ? 'crown' : p.pos.y > 300 ? 'high' : p.pos.y < 205 ? 'low' : 'road';
    if (audio.ready) audio.setMood(this.moods.update(real, mc));
    audio.update(real);
    this.engine.render(real);
  }

  tugKite(x: number, y: number, held: boolean): void {
    this.firstWind?.tug(x, y, held);
  }

  enterWorld(resuming: boolean): void {
    this.titleCam = false;
    // A saved rider can be deep underground or on a moving deck.
    // Cut directly to their camera instead of sweeping through the world.
    if (resuming || this.rig.motionScale === 0 || this.firstWind?.reducedMotion) {
      this.rig.cine = this.rig.cineTarget = 0;
      this.titleWasOpen = this.titleHandoff = false;
    }
  }

  private updateTitleHandoff(): void {
    if (this.titleWasOpen) {
      this.titleWasOpen = false;
      this.titleHandoff = true;
      this.rig.cineRate = 1.91;
      this.rig.cineTarget = 0;
    }
    const { move, look } = this.input;
    const playing = Math.hypot(move.x, move.y) > 0.06 || look.x !== 0 || look.y !== 0 ||
      (['jump', 'board', 'interact', 'attack', 'dodge', 'skill', 'swap', 'use'] as const).some((action) => this.input.pressed(action));
    if (playing) this.rig.cine = 0;
    if (playing || this.rig.cine < 0.005) this.titleHandoff = false;
  }
}
