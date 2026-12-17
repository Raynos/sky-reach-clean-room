/** The chartmaker's little gouache paintings. All stamps are based at
 * the foot of the building and face south. North is up on the big chart. */
import type { Rng } from '../../util/rng';
import type { IslandDef } from '../../world/island';

type Ink = CanvasRenderingContext2D;
const ink='#543043', gold='#eca951', light='#fff1c8', tile='#286073', tileL='#59a2a4';
const cuts=new Map<string,Path2D>();
export function etch(c:Ink,d:string,fill:string|null,stroke:string|null=ink,nib=.84){
  let p=cuts.get(d);
  if(!p)cuts.set(d,p=new Path2D(d));
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=nib;c.stroke(p)}
}
export function bead(c:Ink,x:number,y:number,r:number,hue:string,yr=r){
  c.fillStyle=hue;c.beginPath();c.ellipse(x,y,r,yr,0,0,Math.PI*2);c.fill();
}
function flag(c:Ink) {
  etch(c,'M0 2V-10',null,ink,1);
  etch(c,'M0-9C5-12 8-5 14-8L11-5 13-3Q6-2 0-5Z','#cf4333',ink,.7);
  bead(c,0,-10,.98,gold);
}
function cottage(c:Ink,red=false){
  etch(c,'M-10-8V0L-5 2 10 0V-8L-5-12Z',light);
  etch(c,'M-5-11L10-8V0L-5 2Z','#d79260');
  etch(c,'M-9-4V0M-7-5V0M0-5V1M5-6V1M7-5V0M-5-3L10-5',null,ink,1.08);
  etch(c,'M-9-7V-14L-6-15V-8Z','#a4523d');
  etch(c,'M-14-6L-6-13 6-15Q9-10 14-9L-2-6-6-10Z',red?'#c44430':tile);
  etch(c,'M-6-13L7-15 9-12-3-10Z',red?'#ff9365':tileL,null);
  etch(c,'M-14-6L-6-12-2-7 14-9M-7-13L8-15',null,light,.9);
}
function gate(c:Ink){
  etch(c,'M-13 0V-23H-8V-14H9V-23H13V0H8V-11H-8V0Z','#9d5133');
  etch(c,'M-14 0H-7V-4H-14ZM14 0H7V-4H14Z',light);
  etch(c,'M-15-16H15V-14H-15ZM-16-19Q0-13 16-19L13-22H-13Z',gold);
  etch(c,'M-21-25Q-8-21 0-28Q9-21 21-25L15-19H-14Z',tile);
  etch(c,'M-20-25Q0-19 0-28Q1-22 20-25M-16-22Q-3-23 0-25L14-22',null,tileL,1.4);
  etch(c,'M-17-21Q0-16 17-21M-11-12V-5M10-12V-5',null,light,1.2);
  etch(c,'M-3-20H3V-14H-3Z',gold);
  bead(c,-10,-27,2,ink);bead(c,10,-27,2,ink);
  bead(c,-10,-27,1.2,gold);bead(c,10,-27,1.2,gold);
}
function spire(c:Ink){
  etch(c,'M-9 1L-7-28 6-30 9 1Z',light,ink,1.4);
  etch(c,'M0 1L-1-28 6-30 9 1Z','#a75b41');
  etch(c,'M-6-3V-11M-3-11V-3M3-4V-12M6-12V-4M-7-24V-17M-3-24V-17M3-24V-17',null,ink,1.8);
  for(const y of [-7,-18]){
    c.save();c.translate(0,y);
    etch(c,'M-14-8L-1-17 14-8 8-5H-9Z',tile,ink,1.15);
    etch(c,'M-14-8L-1-17 1-7Z',tileL,null);
    etch(c,'M-14-8Q0-6 14-8',null,light,1.3);
    c.restore();
  }
  etch(c,'M-7-18H7M-9-3H9M-9 0H9M0-37V-31',null,gold,1.35);
  bead(c,0,-35,1.8,gold);
  c.save();c.translate(0,-36);flag(c);c.restore();
}
function blades(c:Ink){
  etch(c,'M-8 0L-4-20 3-20 8 0Z',light);
  etch(c,'M2-19H4L8 0H2Z','#da8a50');
  etch(c,'M-7-17L0-28Q6-23 7-17Z','#b64235');
  etch(c,'M-8-16H8M-2 0V-6H1V0',ink);
  c.save(); c.translate(0,-18);c.rotate(.64);
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);
    etch(c,'M0 0V-19L-5-20-3-7H0Z',light,ink,1.12);
    etch(c,'M-5-17H0M-4-14H0M-3-11H0',null,'#d06f33',1);
  }
  bead(c,0,0,3,ink);bead(c,0,0,1.8,gold);c.restore();
}
function belfry(c:Ink){
  etch(c,'M-11 0V-6H-6V-21H7V-6H11V0Z','#886e99');
  etch(c,'M-7-6H7M-5-18V-7M5-18V-7',null,light,1.6);
  etch(c,'M-10-18L0-31 10-18Z',tile,ink,1.45);
  etch(c,'M-11-18H11M-8-21L1-29',null,'#84f1ed',1.4);
  etch(c,'M-4-9Q-2-13-2-15Q0-18 2-15Q2-12 4-9Z',gold);
  bead(c,0,-8,1.22,light);
  etch(c,'M-16-3Q-9 0 0-3T18-3M-11 1Q-6 4 2 1T14 1',null,'#8efcfd',1.65);
}
function altar(c:Ink,gem:string){
  etch(c,'M-14 0L-10-4 0-7 12-3 15 0Z','#afa3be');
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    etch(c,'M4-4L13-24 9-26 0-4Z','#b66247',ink,1.15);
    etch(c,'M4-10L8-18 12-17 7-8Z',gold);
    etch(c,'M6-4L11-11M10-6L19-10',null,light,1.48);
    c.restore();
  }
  etch(c,'M0-12L-6-24 0-33 6-24Z',gem,ink,1.27);
  etch(c,'M0-15L-4-23 0-30Z',light,null);
  etch(c,'M-5-5H5M-9-2H9',null,gold,1.64);
}
function camp(c:Ink){
  etch(c,'M-16 0L-5-15 6-16 14-2 1 1Z','#dc5f44');
  etch(c,'M-11-4L-5-15 2 0Z',light);
  etch(c,'M-11 0L-6-12 1 0Z',ink);
  etch(c,'M-6-14L2 0M1-15L7 0M8-15L14-2',null,gold,1.6);
  c.save();c.translate(4,-16);flag(c);c.restore();
}
function crags(c:Ink){
  etch(c,'M-23-2L-12-18-9-12 0-28 10-11 15-18 23-2Z','#866c80');
  etch(c,'M-21-2L-12-17-14-7ZM-17-2L0-28-6-8ZM3-1L15-18 10-5Z','#d2ad91',null);
  etch(c,'M-16-12L-12-18-9-13-12-14ZM-7-16L0-28 8-15 1-19-2-16-2-19ZM10-11L15-18 19-11 14-14Z',light,ink,.66);
  etch(c,'M-6-3L2-15M-2-2L4-11M14-4L16-7',null,ink,.92);
}
function crown(c:Ink){
  c.save();c.translate(0,-5);
  for(let i=0;i<3;i++){
    c.rotate(2.0944);
    etch(c,'M-2-6Q13-20 27-3Q28-13 19-17 32-13 31-1Q31-24 14-23 3-24-2-6Z',light,'#5f4562',1.09);
  }
  c.restore();
  altar(c,'#e87921');
}
function pines(c:Ink,biome:string,shade:number){
  if(biome==='mushroom'||biome==='underglow'){
    etch(c,'M-3 1Q-1-6-3-11L1-11 3 1Z',light);
    etch(c,'M-8-11Q-6-21 2-19Q8-18 10-11Q5-8-8-11Z','#a84978');
    bead(c,-4,-14,1.75,'#fabcbd');bead(c,1,-16,1.36,light);bead(c,5,-13,1.7,'#abb3e8');
  }else if(biome==='forest'||biome==='heights'||biome==='shrine'||biome==='crag'){
    etch(c,'M-7-3L-4-10-6-9-2-16-4-15 0-23 5-15 3-15 7-9 4-9 8-3Z',shade>.5?tile:'#427858');
    etch(c,'M0-22L-4-14-2-15-6-8-3-9-7-3 0-5Z',biome==='forest'?'#a8bd68':'#c7d6ad',null);
    etch(c,'M0 0V-7',null,ink,1.4);
  }else{
    const rose=biome==='orchard'||biome==='village'||shade>.89;
    etch(c,'M0-2C-10-2-10-12-6-12Q-6-18-1-17Q6-19 6-12Q11-9 8-5Q7-2 0-2Z',
      rose?'#cd6258':shade>.57?'#6b9657':'#3b795e',ink,1.1);
    etch(c,'M-5-8C-9-10-6-12-5-13Q-2-19 3-15Q1-10-5-8Z',rose?'#ffb78e':'#bccc61',null);
    etch(c,'M0 0V-9M0-4L4-8',null,ink,1.6);
  }
}

type Mark=[x:number,z:number,size:number,stamp:(c:Ink)=>void];
const redHouse=(c:Ink)=>cottage(c,true);
const marks:Record<string,Mark[]>={
  westgate:[[-14,-3,.36,gate],[-7,-8,.42,cottage],[6,-6,.35,redHouse],[3,8,.37,cottage]],
  kitewick:[[-20,-22,.7,cottage],[12,-21,.66,redHouse],[24,-15,.64,cottage],[-29,-11,.61,redHouse],
    [-8,-11,.77,cottage],[2,-9,.92,spire],[17,-6,.56,cottage],[35,1,.67,gate],
    [23,9,.64,redHouse],[4,12,.58,cottage],[-13,12,.5,redHouse],[-20,20,.68,cottage],[12,23,.71,cottage]],
  goatfell:[[-10,1,.62,cottage],[2,-1,.41,redHouse]],
  millstone:[[-7,1,.47,redHouse],[2,-1,.76,blades],[14,4,.56,cottage]],
  windfall:[[24,-14,.76,spire],[-21,12,.55,camp]],
  anchorhold:[[23,5,.62,gate],[-12,30,.7,gate],[-27,-8,.54,spire]],
  sunken_belfry:[[1,3,.92,belfry]],
  kite_camp:[[-12,0,.61,camp],[3,-4,.8,camp],[8,6,.48,camp]],
  heights_dock:[[1,3,.51,spire],[-5,7,.42,cottage]],
  shrine_ember:[[0,5,.73,c=>altar(c,'#f26825')]],
  shrine_gale:[[0,5,.73,c=>altar(c,'#38cdb7')]],
  shrine_echo:[[0,5,.73,c=>altar(c,'#dd77f0')]],
  storm_crown:[[0,9,.96,crown]],
  fisher_cove:[[-5,-5,.54,cottage],[4,3,.59,redHouse]],
  eastmarch:[[4,-1,.57,blades],[-7,6,.51,cottage]],
  northgate:[[3,2,.56,gate]],southgate:[[-3,3,.63,gate]],eastgate:[[0,3,.71,gate]],
  lanternwood:[[-2,2,.58,spire]],aerie:[[0,-6,.59,crags],[4,8,.58,cottage]],
  crows_perch:[[-6,-2,.52,crags],[4,4,.67,spire]],
  galespine:[[-7,-3,.59,crags],[6,4,.45,crags]],
  harrowmere:[[0,3,.58,cottage]], smugglers_hollow:[[1,2,.57,camp]],
};

export function townscape(c:Ink,d:Pick<IslandDef,'id'|'r'>,biome:string,rng:Rng,free:(x:number,z:number)=>boolean){
  const stamps:Mark[]=[...marks[d.id]??[]];
  const count=biome==='storm'?0:biome==='forest'||biome==='orchard'?44:16;
  for(let i=0;i<count;i++){
    const th=rng.range(0,6.283),r=d.r*Math.sqrt(rng.range(.05,.94));
    const x=r*Math.cos(th),z=r*Math.sin(th);
    if(!free(x,z)||stamps.some(([a,b,w])=>Math.abs(x-a)<w*13 && Math.abs(b-z)<w*12))continue;
    const shade=rng.next();
    stamps.push([x,z,rng.range(.65,1)*Math.min(.455,d.r*.024),p=>pines(p,biome,shade)]);
  }
  stamps.sort((a,b)=>a[1]-b[1]);
  c.lineJoin='round';c.lineCap='round';
  for(const [x,y,s,cut] of stamps){
    c.save();c.translate(x,y);c.scale(s,s);
    bead(c,3,0,10,'#4526304d',3);
    cut(c);
    c.restore();
  }
}

/** The same bearing rose appears on the instrument in the corner. */
export function windRose(c:Ink,x:number,y:number,r:number){
  c.save();c.translate(x,y);c.scale(r/30,r/30);
  for(const [size,colour] of [[28,ink],[27,gold],[25,ink],[24,light],[22,'#a46d52'],[21,'#fff0c3']] as const)bead(c,0,0,size,colour);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    bead(c,Math.cos(a)*24,Math.sin(a)*24,i%4===0?1.3:.68,ink);
  }
  for(let i=0;i<8;i++){
    c.save();c.rotate(i*Math.PI/4);
    if(i%2!==0)c.scale(.62,.62);
    etch(c,'M0-27L5 0H-5Z',i===0?'#bf382d':'#704053',ink,1);
    etch(c,'M0-25V0H-4Z',i===0?'#ff9754':gold,null);
    c.restore();
  }
  bead(c,0,0,5,ink);bead(c,0,0,3.9,gold);bead(c,-.6,-.6,2,light);c.restore();
}


/** The three roving places have their own stamps, pinned to live sites.
 * Keep the silhouette on one side of the tie point to leave room for the
 * rider and a shrine on the deck. */
export function vessel(c:Ink,id:string,x:number,y:number,unit:number) {
  c.save();c.translate(x,y);c.scale(unit,unit);
  c.lineCap='round';c.lineJoin='round';
  etch(c,'M-26 5Q-8 15 22 7M-16 12Q-3 16 14 12',null,'#fffecc',3);
  etch(c,'M-26 5Q-8 15 22 7M-16 12Q-3 16 14 12',null,'#568889',.76);
  if(id==='mossback'){
    etch(c,'M-30-2Q-27-10-14-10C-1-11 10-5 23-3Q23-10 32-13L28-6Q37-5 38 1Q31-2 26 1C19 8 0 11-19 8Q-33 5-30-2Z','#456378',ink,1.65);
    etch(c,'M-26 3C-8 8 10 4 22 1Q9 9-15 8Q-26 7-26 3Z',light,ink,.63);
    etch(c,'M-6 2Q1 9 14 12Q13 5 5 2','#577483',ink,1.12);
    etch(c,'M-24-7Q-16-13-10-12Q2-14 12-6L8-4Q-15-4-24-7Z','#7d9d48');
    bead(c,-20,-1.8,2.53,ink);bead(c,-20,-1.8,1.65,gold);bead(c,-20.4,-2,.72,light);
    etch(c,'M-21-4C-19-15-28-17-30-16M-21-5Q-19-14-14-16',null,'#edf9dd',1.8);
    c.save();c.translate(-4,-7);c.scale(.5,.5);gate(c);c.restore();
  }else{
    etch(c,'M-29-3L-17 8 12 9 27 0 25-5Z','#954433',ink,1.7);
    etch(c,'M-26 0L15 2 27-3M-18 6L10 7',null,gold,1.6);
    for(let i=0;i<6;i++){bead(c,-15+i*5.6,4,1.6,ink);bead(c,-15+i*5.6,4,.78,light)}
    if(id==='cinder_gull'){
      etch(c,'M-14-3V-21M0-3V-33M16-5V-26',null,ink,1.97);
      for(const [u,v,k] of [[-14,-20,.57],[0,-30,.87],[16,-24,.76]]){
        c.save();c.translate(u,v);c.scale(k,k);
        etch(c,'M-10 0H10Q14 8 11 21Q1 16-10 22Q-6 9-10 0Z','#a52e38',ink,1.25);
        etch(c,'M-7 10L0 4 8 10 0 8-2 15Z',gold);
        etch(c,'M-12 0H12',null,ink,2);
        c.restore();
      }
      c.save();c.translate(0,-32);flag(c);c.restore();
    }else{
      etch(c,'M-31-3L-27-7 21-10 26-5 20-2Z','#c5c46b');
      c.save();c.translate(0,-5);c.scale(.53,.53);spire(c);c.restore();
      c.save();c.translate(13,-4);c.scale(.55,.55);cottage(c);c.restore();
      c.save();c.translate(-15,-3);c.scale(.65,.65);cottage(c,true);c.restore();
      etch(c,'M-27-4L-34-25-28-27-17-5M19-5L26-28 33-23 26-4','#f49855',ink,1.2);
      etch(c,'M-30-21L-25-12M29-21L25-12',null,light,2);
    }
  }
  c.restore();
}
