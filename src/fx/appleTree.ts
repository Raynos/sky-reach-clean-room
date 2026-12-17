/** The old tree at the mouth of the Orchard. The hundred apples that
 * leave the branches are the fruit you can see from the rope bridge. */
import { DynamicDrawUsage, Group, InstancedMesh, Mesh, Object3D, Sphere, Vector3 } from 'three';
import { audio } from '../core/audio';
import type { EnemyView } from '../entities/enemyViews';
import { mix, patch, v } from '../entities/people/shape';
import { growLeaves } from '../render/canopy';
import { LAYER_SHADOW } from '../render/engine';
import { propMaterialDouble } from '../render/materials';
import { KIND, MeshBuilder } from '../util/meshBuilder';
import { smoothstep } from '../util/noise';
import { Rng } from '../util/rng';
import { broadTree } from '../world/crownGrowth';
import type { Zone } from '../world/zone';

const {sin,cos,PI}=Math;
const count=100;
const pose=new Object3D();
const p=v();

function apple(){
  const b=new MeshBuilder();
  const rows=[
    [0,-.084],[.047,-.106],[.086,-.088],[.117,-.039],[.13,.034],[.113,.084],
    [.076,.112],[.033,.098],[0,.064],
  ];
  patch(b,12,rows.length-1,{color:0xe93419,sss:.17,finish:21},(i,j,u,t)=>{
    const a=2*PI*u, lobe=cos(a*5);
    const [r,y]=rows[j],d=r*(1+.034*lobe);
    const warm=(.44+.42*cos(a+1.9)+.08*sin(a*4)+.06*sin(a*5))*Math.pow(t,.57);
    const color=mix(mix(0x830d27,0xfd2920,smoothstep(0,.52,t)),0xffcb3a,warm);
    return {p:v(d*sin(a),y+.044*r*lobe,d*cos(a)),color,ao:j===8?.50:.97};
  },true);
  b.pole(v(0,.074,0),v(-.033,.183,.022),.012,5,{color:0x572727},.008);
  b.tri(v(-.026,.147,.018),v(.036,.185,.089),v(.11,.195,.055),{color:0x7caa36,sss:.59});
  b.tri(v(-.026,.147,.018),v(.11,.195,.055),v(.053,.167,.009),{color:0xadc437,sss:.63});
  return b;
}

function leaf(){
  const b=new MeshBuilder();
  patch(b,2,4,{color:0xf6c637,sss:.63,kind:KIND.foliage},(i,_,u,t)=>({
    p:v((u-.5)*(.002+.15*sin(t*PI)),(i===1?.033:0)+.1*t*t,t*.36-.18),
    color:mix(i===1?0xffc339:0xb68819,0xffeb79,t),ao:.98,
  }));
  return b;
}

function instances(b:MeshBuilder,name:string){
  const mesh=new InstancedMesh(b.build(),propMaterialDouble(),count);
  mesh.name=name;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.boundingSphere=new Sphere(v(-1,3,2),21);
  return mesh;
}

interface Drop {
  seat:Vector3; at:Vector3; velocity:Vector3;
  delay:number; spin:number; yaw:number; tilt:number; scale:number;
  ground:number; hops:number;
}

/** Movement is local to the tree's foot, including its short recoil.
 * Only moving fruit near the ground tests the slope. */
export class AppleTree {
  readonly root=new Group();
  private wood=new Group();
  private fruit=instances(apple(),'Orchard • the hundred apples');
  private leaves=instances(leaf(),'Orchard • shivering leaves');
  private drops:Drop[]=[];
  private age=-1;
  private nextRustle=0;
  private offered=-1;
  private meal=0;
  private spent=false;
  private readonly nose=v();
  private readonly dish=v();
  private floorY:number;
  private readonly site:Vector3;

  constructor(private zone:Zone){
    this.site=zone.h.sites.pos('westgate_apple')!;
    this.root.name='Orchard • the ram’s tree';
    this.root.position.copy(this.site);
    this.floorY=this.site.y;
    const b=new MeshBuilder();
    const r=new Rng(7464);
    // Six forked boughs. Four or five small clusters per fork share the
    // same twig. Each cluster opens after the previous one in that gust.
    broadTree(b,0,0,0,1.28,5.52,v(-.89,5.52,.86),2.72,
      {lo:0x294630,hi:0xcade43},{lo:0x47252b,hi:0xa0673d},'round',(fork,top,radius,index)=>{
        const n=index<4?17:16;
        for(let i=0;i<n;i++){
          const row=i%5;
          const theta=row*2.39996+index*.83;
          const q=top.clone().add(v(cos(theta)*radius*.72,-radius*(.37+.21*sin(theta*1.8)),sin(theta)*radius*.72));
          const seat=q.clone().add(v(r.range(-.29,.24),r.range(-.61,-.21),r.range(-.31,.29)));
          if(i<5)b.pole(fork,q,.027,5,{color:0x765334},.011);
          const scale=r.range(.83,1.39);
          const yaw=r.range(0,PI*2);
          b.pole(q,v(seat.x-.02,seat.y+.148*scale,seat.z),.0083,4,{color:0x743828},.005);
          this.drops.push({
            seat,at:seat.clone(),velocity:v(),delay:.12+index*.064+row*.049+r.next()*.16,
            spin:r.range(5,12)*(i%2?-1:1),yaw,tilt:r.range(-.23,.23),scale,ground:-100,hops:0,
          });
        }
      });
    // A harvest ribbon, knotted three times. It gives the facing side of
    // the trunk a mark even after all the fruit has fallen.
    for(let i=0;i<3;i++){
      b.push().translate(-.09,1.27+i*.078,.15).rotateZ(.14).rotateX(.14);
      b.ring(.373,.046,6,19,{color:i===1?0xffcc46:0xb72922});b.pop();
    }
    const stem=new Mesh(b.build(),propMaterialDouble());
    stem.layers.enable(LAYER_SHADOW);
    this.wood.add(stem);
    growLeaves(b,this.wood,zone.h.world,true);
    this.fruit.layers.enable(LAYER_SHADOW);
    this.root.add(this.wood,this.fruit,this.leaves);
    zone.h.scene.add(this.root);
    this.reset();
  }

  reset(){
    this.age=-1;
    this.meal=0;
    this.spent=false;
    this.offered=-1;
    this.zone.ctx?.combat.setShoulderApple(null);
    this.wood.rotation.set(0,0,0);
    this.leaves.visible=false;
    pose.scale.setScalar(0);
    pose.updateMatrix();
    for(let i=0;i<count;i++)this.leaves.setMatrixAt(i,pose.matrix);
    this.drops.forEach((f,i)=>{
      f.hops=0; f.at.copy(f.seat);
      this.place(f,i,0);
    });
    this.leaves.instanceMatrix.needsUpdate=true;
    this.fruit.instanceMatrix.needsUpdate=true;
  }

  private place(f:Drop,i:number,spin:number){
    pose.position.copy(f.at);
    pose.rotation.set(f.tilt+spin,f.yaw,spin*.55);
    pose.scale.setScalar(f.scale);
    pose.updateMatrix();
    this.fruit.setMatrixAt(i,pose.matrix);
  }

  shake(from:Vector3){
    if(this.age>=0)return;
    this.age=0;
    this.nextRustle=0;
    const r=new Rng(512);
    const yaw=Math.atan2(from.x-this.site.x,from.z-this.site.z);
    let index=0;
    for(const f of this.drops){
      const a=yaw+r.range(-1.21,1.21);
      const speed=r.range(.65,6.68);
      f.velocity.set(sin(a)*speed,r.range(.42,4.72),cos(a)*speed);
      // The lower wind funnels part of the crop down the open side of
      // the lane. Estimate the flight and both bounces to bias the launch.
      // From here on, these follow the same gravity and slopes as the rest.
      if(index%10===2){
        const z=8.66+r.range(-.54,.67),x=-2.38+r.range(-1.11,1.56);
        const y=this.zone.h.physics.groundY(this.site.x+x,this.site.z+z,this.floorY+1,4);
        const h=Math.max(.1,f.seat.y+this.floorY-(y??this.floorY)-.106*f.scale);
        const fall=Math.sqrt(f.velocity.y**2+29.76*h);
        const drift=(f.velocity.y+fall*(1+.43+.092))/14.88;
        f.velocity.x=(x-f.seat.x)/drift;
        f.velocity.z=(z-f.seat.z)/drift;
      }
      index++;
      f.ground=-100;
    }
    audio.play('kite_flap',{pos:this.site,pitch:.68,volume:.86});
    audio.play('gust',{pos:this.site,pitch:.75,volume:.46});
    this.leaves.visible=true;
  }

  /** Offer one real, settled apple. Callers can interrupt the snack with
   * another swing. Don't drag a half-eaten apple after a running ram. */
  feed(ram:EnemyView,dt:number){
    if(this.spent||this.age<.75||this.age>12)return;
    const {e}=ram;
    const {combat}=this.zone.ctx!;
    const physics=this.zone.h.physics;
    if(this.offered<0){
      if(e.fx.shoulderRest!==1||!e.grounded||this.age<1.96)return;
      let best=100;
      this.nose.copy(e.pos).y+=.85;
      const hero=this.zone.ctx!.player.pos;
      const vx=hero.x-e.pos.x,vz=hero.z-e.pos.z,span=Math.max(.1,Math.hypot(vx,vz));
      for(let i=0;i<count;i++){
        const f=this.drops[i];
        if(f.hops<3||f.at.y< -4)continue;
        p.copy(this.site).add(f.at);
        const d=Math.hypot(p.x-e.pos.x,p.z-e.pos.z);
        const dy=Math.abs(p.y-e.pos.y-.11);
        if(d<1.36||d>3.96||dy>.37)continue;
        // Leave the bridge landing and the low hand rope free.
        const post=this.site.x-p.x>4.69 && p.z-this.site.z<7.55;
        if(post)continue;
        // Keep clear of the rider's feet and choose a broadside approach
        // when several pieces of fruit land together.
        const facing=((p.x-e.pos.x)*vx+(p.z-e.pos.z)*vz)/(d*span);
        const clearance=Math.hypot(p.x-hero.x,p.z-hero.z);
        // On a broadside charge he sometimes turned back toward
        // an apple on the far side of the post, hiding his head.
        // Prefer the windfalls on this side of the rail, leaving him
        // free to take the nearest safe one when the soil is bare.
        const rail=Math.max(0,7.58-(p.z-this.site.z))*1.93;
        const score=rail+Math.abs(d-2.05)*.48+dy*3+Math.abs(p.z-this.site.z-9.75)*.57
          +Math.abs(facing-.27)*3+Math.max(0,1.56-clearance)*2.7;
        if(this.age<3.31&&score>2.16)continue;
        p.y+=.72;
        if(score>=best||!physics.lineOfSight(this.nose,p))continue;
        p.y-=.72;
        this.dish.copy(p);
        this.offered=i;best=score;
      }
      if(this.offered>=0)combat.setShoulderApple(this.dish);
      return;
    }
    if(!e.fx.shoulderRest||e.hp<=0){
      combat.setShoulderApple(null);
      if(this.meal>0&&this.meal<3.5){
        const drop=this.drops[this.offered];
        drop.at.subVectors(this.dish,this.site);
        this.place(drop,this.offered,.47);
        this.fruit.instanceMatrix.needsUpdate=true;
      }
      this.spent=true;
      return;
    }
    if(e.fx.shoulderRest!==2)return;
    const drop=this.drops[this.offered],prev=this.meal;
    this.meal+=dt;
    const a=this.meal;
    // Meet the muzzle, rise with the lifted head and disappear in bites.
    ram.rigs[0].bone('head').localToWorld(this.nose.set(0,-.117,.467));
    const pinch=smoothstep(.55,.94,a);
    p.lerpVectors(this.dish,this.nose,pinch);
    const chew=smoothstep(1.19,1.44,a)*.32+smoothstep(2.01,2.28,a)*.32+smoothstep(2.89,3.29,a)*.36;
    if((prev<1.22&&a>=1.22)||(prev<2.05&&a>=2.05)||(prev<2.94&&a>=2.94)){
      audio.play('apple_bite',{pos:p,volume:1.12-.085*a,pitch:.84+.08*a});
    }
    pose.position.subVectors(p,this.site);
    pose.rotation.set(.13+a*.42,drop.yaw,.77-a*.28);
    pose.scale.setScalar(drop.scale*Math.max(0,1-chew));
    pose.updateMatrix();
    this.fruit.setMatrixAt(this.offered,pose.matrix);
    this.fruit.instanceMatrix.needsUpdate=true;
    if(a>3.34){this.spent=true;combat.setShoulderApple(null);}
  }

  update(dt:number,eye:Vector3){
    this.root.visible=this.site.distanceToSquared(eye)<183*183;
    this.fruit.visible=this.root.visible && this.site.distanceToSquared(eye)<67*67;
    if(this.age<0||this.age>6||dt<=0)return;
    this.age+=dt;
    const t=this.age;
    const bend=.118*sin(t*13.1)*Math.exp(-2.85*t);
    this.wood.rotation.set(bend*.86,0,bend);
    this.leaves.visible=t<5.6;
    const physics=this.zone.h.physics;
    for(let i=0;i<count;i++){
      const f=this.drops[i],a=t-f.delay;
      if(a<=0){
        f.at.copy(f.seat).applyQuaternion(this.wood.quaternion);
        this.place(f,i,0);
        continue;
      }
      if(f.hops<3){
        const h=Math.min(dt,a),vel=f.velocity;
        f.at.addScaledVector(vel,h);f.at.y-=7.44*h*h;
        vel.y-=14.88*h;
        if(f.at.y<2.1&&vel.y<0){
          // Query the same floor as feet at the current horizontal position.
          const x=this.site.x+f.at.x,z=this.site.z+f.at.z;
          const ground=physics.groundY(x,z,this.floorY+2.4,8);
          f.ground=ground===null?-30:ground-this.floorY+.106*f.scale;
          if(f.at.y<=f.ground){
            f.at.y=f.ground;
            if(f.hops===0&&t>this.nextRustle&&this.root.visible){
              audio.play('step_grass',{pos:p.copy(this.site).add(f.at),volume:.42,pitch:1.14+.4*sin(i*.73)});
              this.nextRustle=t+.079;
            }
            f.hops++;
            vel.multiplyScalar(.58);
            vel.y*=-.64;
          }
        }
        if(f.at.y < -8){f.hops=3;f.at.y=-100;}
        this.place(f,i,a*f.spin);
      }
      const k=a*(1-.062*a);
      pose.position.copy(f.seat);
      pose.position.x+=k*(-1.38+1.04*cos(i*1.74))+.84*sin(i+a*4)-.84*sin(i);
      pose.position.y+=1.35*sin(a*3.14)-a*a*.54+.67*a*cos(i*.42);
      pose.position.z+=k*(1.85+1.49*cos(i*3.76))+.64*sin(a*2.7);
      pose.rotation.set(i+a*4.5,a*f.spin*.38,i-a*3.47);
      pose.scale.setScalar((1-smoothstep(2.15,3.83,a))*f.scale);
      pose.updateMatrix();
      this.leaves.setMatrixAt(i,pose.matrix);
    }
    this.leaves.instanceMatrix.needsUpdate=true;
    this.fruit.instanceMatrix.needsUpdate=true;
  }
}
