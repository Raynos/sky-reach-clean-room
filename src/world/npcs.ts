/**
 * The people of the Reach: one Humanoid per NPC, standing where the world
 * puts them, turning to look at you when you come close.
 */
import { Mesh, Object3D, Vector3, type Scene } from 'three';
import type { ReachTravel, ReachActorPose } from '../game/director/reachTravel';
import type { SailclothPose } from '../game/director/shipmentWork';
import { BOARD_STYLES, turnBoard, makeBoard } from '../entities/weapons';
import { clothBolt } from './kitewick/shipment';
import { Humanoid, type HumanLook } from '../entities/humanoid';
import { catchHat, Spyglass } from './windfall/spyglass';
import { bellStaff } from '../entities/people/trade';
import { MeshBuilder } from '../util/meshBuilder';
import { propMaterialDouble } from '../render/materials';
import { NPCS } from '../game/data/npcs';
import { LAYER_SHADOW } from '../render/engine';
import { takeHold } from '../entities/people/reach';
import { planeGrip, pestleGrip, shearsGrip } from './kitewick/tools';
import type { KitewickJourney } from './kitewickJourney';
import type { Rpg } from '../game/rpg';
import { angleDelta, clamp, damp, dampAngle, smoothstep } from '../util/noise';
import type { Interactable, Sites } from './sites';

export const NPC_LOOKS: Record<string, HumanLook> = {
  oda: { height: 1.08, bulk: 1.18, skin: 0xd9a47c, hair: 0xd8d0c8, hairStyle: 'short', top: 0x3f6f9a, trim: 0xf0c060, pants: 0x4a4660, boots: 0x5a4034, coat: 0x3a6490, pauldron: 0xd0a860, cape: 0x2f5a84, gloves: 0x6a4a38 },
  maren: { height: 0.88, skin: 0xf0c8a6, hair: 0xe8e4e0, hairStyle: 'bun', top: 0xb8647a, trim: 0xf2d27a, pants: 0x7a5a78, boots: 0x6a4a3a, cape: 0xd88a5a, scarf: 0x6fb6b0 },
  tam: { height: 1.06, bulk: 0.92, skin: 0xf4c8a0, hair: 0xe0683a, hairStyle: 'tuft', top: 0xe8d8b0, trim: 0x9a6a40, pants: 0x6a7a8a, boots: 0x6a4630, apron: 0x9a6a44, goggles: true, gloves: 0x8a5a3a },
  ilse: { height: 1.0, bulk: 0.94, skin: 0xe8b890, hair: 0x4a3248, hairStyle: 'bun', top: 0x5a4a8a, trim: 0xf0d890, pants: 0x3a3a5a, boots: 0x4a3440, coat: 0x6a4a94, scarf: 0xf0d890 },
  corwin: { height: 1.06, bulk: 1.3, skin: 0xd89a74, hair: 0xf0ece4, hairStyle: 'short', top: 0x2f5f7a, trim: 0xf0c060, pants: 0x5a4a40, boots: 0x4a3428, beard: 0xf4f0ea, hat: 'tricorn', hatColor: 0x2f4f6a, belly: 0.5, coat: 0x2f5f7a },
  wick: { height: 1.02, bulk: 0.88, skin: 0xf0d0b0, hair: 0x7a6a5a, hairStyle: 'short', top: 0x7a6a4a, trim: 0xe8d8a0, pants: 0x4a4a44, boots: 0x4a3830, coat: 0x6a5a44, goggles: true },
  ora: { height: 0.94, bulk: 1.2, skin: 0xf4c4a4, hair: 0xa85a3a, hairStyle: 'bun', top: 0xe89a4a, trim: 0xfff0c0, pants: 0x8a5a4a, boots: 0x6a4a3a, apron: 0xfff0d8, belly: 0.4 },
  pim: { height: 0.7, skin: 0xf6ccaa, hair: 0xe0a04a, hairStyle: 'tuft', top: 0x4a7a9a, trim: 0xf0c060, pants: 0x6a5a4a, boots: 0x5a4030, coat: 0x4a7a9a, hat: 'cap', hatColor: 0x3a5a7a },
  dell: { height: 1.0, bulk: 1.25, skin: 0xc8875c, hair: 0x6a4a34, hairStyle: 'short', top: 0xd8c8a0, trim: 0x8a5a3a, pants: 0x6a7a4a, boots: 0x5a4030, hat: 'straw', hatColor: 0xe8c870, belly: 0.4, bandolier: 0x8a5a3a },
  nan: { height: 0.92, skin: 0xc89a7a, hair: 0xd8d0c0, hairStyle: 'bun', top: 0xc8a03a, trim: 0x6a5a3a, pants: 0x5a5a4a, boots: 0x4a4038, coat: 0xd0a83a, hat: 'hood', hatColor: 0xd0a83a },
  suli: { height: 1.14, bulk: 0.9, skin: 0xe8c4a8, hair: 0xf4f0ec, hairStyle: 'long', top: 0xf5ead8, trim: 0xc5924e, pants: 0x243258, boots: 0x492b44, coat: 0xeee4e4, cape: 0x1b3e60, scarf: 0x185268 },
  hesk: { height: 1.04, skin: 0xd8a070, hair: 0xd8a070, hairStyle: 'bald', top: 0xe89a3a, trim: 0x9a9498, pants: 0x9a8a84, boots: 0x7a6a5a, coat: 0xe89a3a, scarf: 0xb0a8a8 },
  fenn: { height: 0.9, bulk: 0.95, skin: 0xe8c0a0, hair: 0xf4f0ec, hairStyle: 'short', top: 0x6a7a5a, trim: 0xf0c060, pants: 0x5a4a40, boots: 0x4a3830, beard: 0xf4f0ec, hat: 'cap', hatColor: 0x8a6a4a },
  brisa: { height: 1.0, bulk: 0.9, skin: 0xd8a078, hair: 0x3a2a34, hairStyle: 'tail', top: 0x7a5a4a, trim: 0xf0c060, pants: 0x4a5a6a, boots: 0x5a4030, scarf: 0xe04a3a, goggles: true, hat: 'aviator', hatColor: 0x8a5a3a, gloves: 0x6a4630 },
  jory: { height: 1.06, bulk: 0.94, skin: 0xe8c0a0, hair: 0x4a3a4a, hairStyle: 'long', top: 0x8a4a7a, trim: 0xf0d080, pants: 0x4a3a4a, boots: 0x3a2a34, coat: 0x7a3f70, hat: 'tricorn', hatColor: 0x6a3460 },
  bartleby: { height: 0.96, bulk: 1.3, skin: 0xf4c4a4, hair: 0x8a5a3a, hairStyle: 'short', top: 0xe8d8b0, trim: 0xd04a3a, pants: 0x6a4a3a, boots: 0x5a4030, hat: 'aviator', hatColor: 0x9a6240, goggles: true, belly: 0.6, apron: 0xd04a3a },
};

interface Actor {
  id: string;
  man: Humanoid;
  node: Object3D;
  it: Interactable;
  yaw: number;
  home: number;
  seen: boolean;
  wave: number;
  cheer: number;
  bench: boolean;
  pause: number;
  stopped: number;
  travel?: Readonly<ReachActorPose> | null;
  board?: Object3D;
  staff?: Mesh;
  stride: number;
}

const _p = new Vector3();
const right=new Vector3(),left=new Vector3(),watch=new Vector3();
const service=new Set(['tam','ilse','ora']);
const CHEER_SECONDS=0.72;
const CHEER_HEIGHT=0.59;

export class NpcActors {
  readonly actors = new Map<string, Actor>();
  /** Negative away from the first lookout scene. Zero on approach. */
  horizon=-1;
  /** Seconds since Oda introduced the other rider. */
  salute=0;
  private glass?:Spyglass;
  private roll?: Mesh;
  private cloth: SailclothPose | null=null;
  private onCounter=false;

  constructor(
    private scene: Scene,
    private sites: Sites,
    private journey:()=>KitewickJourney|null=()=>null,
    private story:()=>Rpg|undefined=()=>undefined,
  ) {}

  /** A talk freezes only this resident's stroke, even if the town sails. */
  workTime(id:string,t:number):number{
    const a=this.actors.get(id);
    if(!a)return t;
    if(t<a.pause+a.stopped) { a.pause=0; a.stopped=0; }
    return a.stopped>0?a.stopped:t-a.pause;
  }

  /**
   * Stand an NPC at `pos` (world, or local to `anchor`) facing `yaw`.
   * Registers the interactable the director talks through.
   */
  add(id: string, pos: Vector3, yaw: number, anchor?: Object3D): Actor {
    const def = NPCS[id];
    const man = new Humanoid({ ...(NPC_LOOKS[id] ?? NPC_LOOKS.maren), id });
    const node = new Object3D();
    node.position.copy(pos);
    node.rotation.y = yaw;
    node.add(man.root);
    if(id==='pim')this.glass=new Spyglass(man);
    let staff:Mesh|undefined;
    if(id==='maren'){
      const b=new MeshBuilder();
      bellStaff(b);
      staff=new Mesh(b.build(),propMaterialDouble());
      staff.position.set(-.297,.003,.273);
      staff.rotation.z=-.032;
      staff.scale.setScalar(man.scale);
      staff.layers.enable(LAYER_SHADOW);
      staff.name='Maren’s bell staff';
      node.add(staff);
    }
    man.rig.mesh.layers.enable(LAYER_SHADOW);
    (anchor ?? this.scene).add(node);
    man.anim.wind = 0.25;
    const it = this.sites.addInteractable({ id, kind: 'npc', pos, name: def?.name ?? id, verb: 'Talk', radius: 3.0, markerY: 2.25 * (man.scale || 1), anchor: anchor ?? null });
    const a: Actor = { id, man, node, it, yaw, home: yaw, seen: false, wave: 0, cheer: 0, bench:service.has(id), pause:0, stopped:0, stride:0, staff };
    this.actors.set(id, a);
    return a;
  }

  get(id: string): Actor | undefined {
    return this.actors.get(id);
  }

  /** A planted hop and one wave at the resident's live feet position. */
  celebrate(id: string): void {
    const a = this.actors.get(id);
    if (a && a.cheer === 0 && (!a.travel || a.travel.motion === 'idle')) a.cheer = CHEER_SECONDS;
  }

  /** The Director moves the real talk point. Project it onto its drawing
   * parent before anyone, including a conversation camera, reads the head. */
  placeResidents(travel: ReachTravel) {
    for(const a of this.actors.values()){
      const pose=a.travel=travel.pose(a.id);
      if(!pose)continue;
      const parent=a.node.parent;
      a.node.position.copy(pose.pos);
      if(parent&&parent!==this.scene)parent.worldToLocal(a.node.position);
      if(pose.motion==='board'&&!a.board){
        a.board=a.id==='oda'?makeBoard(BOARD_STYLES.board_kite,'gull','long_glide'):
          makeBoard(BOARD_STYLES.board_swift,'courier','quick_turn');
        a.board.position.y=-.06;
        a.node.add(a.board);
      }
      if(a.board)a.board.visible=pose.motion==='board';
    }
    const load=this.cloth=travel.sailcloth;
    if(!load){if(this.roll)this.roll.visible=false;return;}
    if(!this.roll){
      const b=new MeshBuilder();
      clothBolt(b,0x3d9594,.84);
      this.roll=new Mesh(b.build(),propMaterialDouble());
      this.roll.name='Ilse • the bolt of sailcloth';
      this.roll.layers.enable(LAYER_SHADOW);
      this.scene.add(this.roll);
    }
    const roll=this.roll;
    roll.visible=true;
    const holder=this.actors.get(load.holder)!;
    const receiver=load.receiver?this.actors.get(load.receiver):undefined;
    const lift=Math.sin(load.transfer*Math.PI);
    const bench=holder.travel?.motion==='idle'&&(load.action==='cut'||load.action==='fit');
    this.onCounter=bench;
    const yaw=holder.yaw+(holder.it.anchor?.rotation.y??0);
    if(bench){
      // Move the roll clear of the shears and the sole of Tam's plane.
      const tam=load.action==='fit';
      roll.position.set(tam?-16.04:12.34,tam?1.14:1.046,tam?-5.61:-7.105);
      holder.it.anchor!.localToWorld(roll.position);
      roll.rotation.set(0,Math.PI*.5,0);
    }else{
      roll.position.set(0,1.07*holder.man.scale,.435);
      holder.node.localToWorld(roll.position);
      if(receiver&&load.transfer>0){
        watch.set(0,1.07*receiver.man.scale,.435);
        receiver.node.localToWorld(watch);
        roll.position.lerp(watch,smoothstep(.065,.935,load.transfer));
      }
      roll.position.y+=.13*lift;
      roll.rotation.set(.21*lift,yaw,.062*(1-lift),'YXZ');
    }
  }

  private carry(a:Actor, weight:number) {
    if(!this.roll||weight<.001)return;
    const view=this.roll;
    const side=this.cloth?.holder===a.id?1:-1;
    // Palms lie under the cylinder. The receiver reaches inboard of
    // the two thumb loops so both pairs of hands can meet at its midpoint.
    const grip=side>0?.326:.194;
    left.set(side*grip,-.077,0);
    right.set(-side*grip,-.077,0);
    view.localToWorld(left);view.localToWorld(right);
    takeHold(a.man.rig,true,left,weight);
    takeHold(a.man.rig,false,right,weight);
  }

  update(dt: number, player: Vector3, cam: Vector3, talkingTo: string | null, line = ''): void {
    const deck=this.journey();
    const age=deck?.time??0,unfurl=deck?.state.unfurl??0;
    const rpg=this.story();
    for(const a of this.actors.values()){
      const talking=talkingTo===a.id;
      const pose=a.travel;
      const walking=pose?.motion==='walk',riding=pose?.motion==='board';
      const controlled=pose?.motionOverride;
      const velocity=controlled?.velocity;
      const speed=velocity?Math.hypot(velocity.x,velocity.z):undefined;
      const wasCheering=a.cheer>0;
      const cheering=wasCheering&&!talking&&!walking&&!riding;
      a.cheer=cheering?Math.max(0,a.cheer-dt):0;
      const rise=cheering?1-a.cheer/CHEER_SECONDS:1;
      a.man.root.position.y=CHEER_HEIGHT*4*rise*(1-rise);
      const shift=pose?.job;
      const atPost=shift==='launch'||shift==='inspection';
      const atBench=a.bench&&deck&&a.node.parent===deck.node;
      const job=atBench&&(!pose||shift==='bench');
      const cargo=this.cloth;
      const passing=this.onCounter?0:cargo?.holder===a.id?(cargo.receiver?1-smoothstep(.46,.86,cargo.transfer):1):
        cargo?.receiver===a.id?smoothstep(.14,.54,cargo.transfer):0;
      if(atBench){
        if(talking||!job) {
          if(!a.stopped)a.stopped=Math.max(.00001,age-a.pause);
        }else if(a.stopped>0){
          a.pause=Math.max(0,age-a.stopped);
          a.stopped=0;
        }
      }
      a.node.getWorldPosition(_p);
      const camD=_p.distanceTo(cam);
      a.node.visible=camD<90&&a.it.enabled;
      if(!a.node.visible)continue;
      const dx=player.x-_p.x,dz=player.z-_p.z,dy=player.y-_p.y;
      const d=Math.hypot(dx,dz);
      const near=d<6.5&&Math.abs(dy)<4;
      const waiting=rpg?.reach.waitingAt(a.id);
      const own=job?(1-smoothstep(a.id==='tam'?.28:.57,a.id==='tam'?.48:.93,unfurl)):0;
      const idle=!talking&&!waiting&&!walking&&!riding;
      const work=idle?own:0;
      const reach=cargo?.receiver&&passing>0?Math.sin(cargo.transfer*Math.PI):0;
      const foreman=a.id==='maren';
      const m=a.man;
      const anim=m.anim;
      const anchorYaw=a.node.parent&&a.node.parent!==this.scene?a.node.parent.rotation.y:0;
      const gaze=d>.09?Math.atan2(dx,dz)-anchorYaw:a.yaw;
      const partner=atPost&&pose?.keepsWatchFor?this.actors.get(pose.keepsWatchFor):undefined;
      partner?.node.getWorldPosition(watch);
      const turn=partner?Math.atan2(watch.x-_p.x,watch.z-_p.z)-anchorYaw:a.home;
      const workYaw=pose&&(controlled||walking||riding||shift==='cargo')?pose.yaw-anchorYaw:turn;
      const ageAtRock=this.horizon;
      const lookout=a.id==='pim';
      const messenger=a.id==='brisa'&&!walking&&!riding&&_p.distanceToSquared(this.actors.get('pim')!.node.position)<22;
      const watchSky=ageAtRock>=0&&(lookout||messenger)&&(!talking||lookout);
      const want=watchSky?-1.29-.402*smoothstep(.55,3.65,ageAtRock):near&&(talking||(!controlled&&!job&&!walking&&!riding&&passing<.05&&!atPost)||waiting)?gaze:workYaw;
      const twist=angleDelta(a.yaw,want);
      a.yaw=dampAngle(a.yaw,want,riding?17:walking?12:talking?5.7:3.25,dt);
      a.node.rotation.y=a.yaw;
      anim.talking=talking;
      anim.line=talking?line:'';
      const greet=a.id==='oda' && this.salute>0;
      const wave=a.id==='brisa' && this.salute>.57 && this.salute<2.18;
      const cross=greet?smoothstep(.06,.57,this.salute)*(1-smoothstep(1.12,2.06,this.salute)):0;
      anim.indicate=cross;
      anim.mode=riding?'board':'foot';
      anim.speed=walking?Math.min(9,speed??4.2):riding?Math.min(28,speed??21):0;
      anim.grounded=!riding&&!cheering;
      anim.vy=cheering?CHEER_HEIGHT*4*(1-2*rise)/CHEER_SECONDS:clamp(velocity?.y??0,-15,15);
      anim.pitch=damp(anim.pitch,riding&&velocity?clamp(anim.vy/12,-.82,.82):0,6,dt);
      anim.lean=damp(anim.lean,riding?clamp(-twist*1.75,-.76,.76):0,7,dt);
      if(a.board){
        if(riding){
          a.board.rotation.set(-anim.pitch*.34,0,anim.lean*.34,'YXZ');
          a.board.position.set(0,-.06,0).applyQuaternion(a.board.quaternion);
          m.root.quaternion.copy(a.board.quaternion);
          turnBoard(a.board,dt,anim.speed/28);
        }else m.root.rotation.set(0,0,0);
      }
      if(a.staff){
        a.stride+=dt*8.576;
        const lift=walking?Math.max(0,Math.sin(a.stride)):0;
        a.staff.position.y=.003+.125*lift;
        // The ferrule stays against the deck. Ease the bells away from
        // the cheek before taking the grip with the right palm below.
        a.staff.rotation.x=walking?.115*Math.cos(a.stride):damp(a.staff.rotation.x,talking?-.068:0,12,dt);
        a.staff.rotation.z=damp(a.staff.rotation.z,talking?.042:-.032,12,dt);
      }
      const glance=!watchSky&&passing<.1&&!riding&&near&&(d<3.8||talking||!job);
      // The lens settles over the Warden's shoulder. Keep the actor’s
      // eyes between her and the lens while the body faces the rider.
      let aim = gaze;
      if (talking && glance) {
        const lens = Math.atan2(cam.x - _p.x, cam.z - _p.z) - anchorYaw;
        aim += .69 * clamp(angleDelta(gaze, lens), -.65, .65);
      }
      if(greet){
        const rider=this.actors.get('brisa');
        if(rider){
          rider.node.getWorldPosition(watch);
          const other=Math.atan2(watch.x-_p.x,watch.z-_p.z)-anchorYaw;
          aim+=cross*angleDelta(aim,other);
        }
      }
      if(wave)aim=gaze;
      anim.lookYaw=damp(anim.lookYaw,glance||wave?clamp(angleDelta(a.yaw,aim),-.69,.69):0,8,dt);
      anim.lookPitch=damp(anim.lookPitch,glance?clamp(Math.atan2(dy+1.61-1.61*m.scale,Math.max(.66,d)),-.53,.53):0,6,dt);
      if(watchSky){
        const dip=smoothstep(.825,1.413,ageAtRock)*(1-smoothstep(2.08,2.732,ageAtRock));
        anim.lookPitch=damp(anim.lookPitch,.298-.704*dip,12,dt);
        anim.lookYaw=damp(anim.lookYaw,-.13*smoothstep(2.45,4.46,ageAtRock),12,dt);
      }
      anim.wind=(riding?1.02:.24)+.54*unfurl+.08*Math.sin(age*2.51+a.home*3);
      m.handover=damp(m.handover,reach*clamp(passing*3,0,1),13,dt);
      m.work=damp(m.work,foreman?(walking?.28:.76):work,talking||own<.5?14:8,dt);
      if(camD<60&&job&&m.work>.0001){
        const t=this.workTime(a.id,age);
        if(a.id==='tam'){
          planeGrip(t,unfurl,right);
          m.stroke=clamp((right.x+15.12)/.351,-1,1);
          left.copy(right);left.x+=.258;left.y-=.023;
        }else if(a.id==='ilse'){
          shearsGrip(t,unfurl,right);
          m.stroke=(right.x-13)*2.48;
          left.set(13.445+.026*m.stroke,1.027,-7.28);
        }else{
          pestleGrip(t,unfurl,left);
          m.stroke=(left.x+5.84)/.095;
          right.set(-6.041,1.17,5.589+.023*m.stroke);
        }
        deck.node.updateWorldMatrix(true,false);
        right.applyMatrix4(deck.node.matrixWorld);
        left.applyMatrix4(deck.node.matrixWorld);
      } else m.stroke=foreman?-.23:0;
      if(near&&!a.seen){
        a.seen=true;
        if(idle&&!job&&!foreman&&!passing&&!atPost)a.wave=1.1;
      }
      if(!near&&d>16)a.seen=false;
      if(a.wave>0){
        a.wave=talking||walking||riding||passing>0?0:a.wave-dt;
        anim.action=a.wave<=0?'':'wave';
        anim.actionT=1-Math.max(0,a.wave)/1.1;
      }
      if(wave){
        anim.action='wave';
        anim.actionT=(this.salute-.57)/1.61;
      }else if(a.id==='brisa'&&a.wave<=0&&anim.action==='wave'&&!wasCheering)anim.action='';
      if(wasCheering){anim.action=rise<1?'wave':'';anim.actionT=rise;}
      if(camD>60)continue;
      m.setDetail(camD<11);
      m.update(dt);
      if(cross>.001){
        right.set(.164,1.416,.34).multiplyScalar(m.scale);
        a.node.localToWorld(right);
        takeHold(m.rig,false,right,cross);
      }
      if(a.staff){
        right.set(0,1.029,0);
        a.staff.localToWorld(right);
        takeHold(m.rig,false,right,1);
      }
      if(job){
        takeHold(m.rig,false,right,m.work);
        takeHold(m.rig,true,left,m.work);
      }
      if(passing>0)this.carry(a,passing);
      if(lookout)this.glass!.pose(dt,watchSky?ageAtRock:-1);
      if(watchSky&&messenger)catchHat(m,ageAtRock);
    }
  }
}
