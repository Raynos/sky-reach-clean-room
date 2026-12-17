/** Little treasures on the dispatch bag. Local +Z faces the customer.
 * Work in units of a thumb-sized setting, then bake the scale once. The
 * inventory and the moving figure share profiles, palettes and hardware.
 * Only the loupe gets the minute inlay, extra wire and hammer marks. */
import { Group, Quaternion, Vector3 } from 'three';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import type { Humanoid } from '../humanoid';
import { cloth, ellipse, leather, metal, piping, sweep, v } from '../people/shape';
import { black, brass, copper, edge, list, part, PI, sin, cos, tau, shine } from './bench';

const silver=metal(0xc6e2ea),oldGold=metal(0x966232),iron=metal(0x4b5065);
const pearl=metal(0xfff2c7),ink=leather(0x271833),blood=cloth(0xb72532);
const blue=metal(0x107888),sky=metal(0x49bde0),plum=metal(0x673464);
const enamel=(color:number):Paint=>({color,sss:.15});
const sea=enamel(0x16aa94),sun=shine(0xffb641,.44),star=shine(0x68eaff,.44);

class Bench {
  readonly b=new MeshBuilder();
  readonly n:number;
  constructor(readonly fine:boolean){this.n=fine?30:14}

  /** Faceted beads with a cut edge read well at riding distance. */
  bead(x:number,y:number,z:number,r:number,paint:Paint,d=.65){
    if(this.fine)ellipse(this.b,x,y,z,r,r,r*d,paint,10,6);
    else this.b.blob(r,r,r*d,0,paint,x,y,z);
  }
  band(r:number,y:number,paint:Paint,width=.035){
    this.b.ring(r,width,this.fine?7:4,this.n,paint,0,y);
  }
  rim(r:number,z:number,paint:Paint,width=.048,x=0,y=0){
    this.b.torus(r,width,this.fine?7:4,this.n,paint,x,y,z);
  }
  disk(r:number,z:number,paint:Paint,depth=.08){
    this.b.push().translate(0,0,z-depth*.5).rotateX(PI/2);
    this.b.cyl(r*.976,r,depth,this.n,paint).pop();
  }
  /** A fine milled edge, picked out by the windows in the inspection room. */
  mill(r:number,z:number,count:number,paint:Paint){
    if(!this.fine)return;
    for(let j=0;j<count;j++){
      this.b.push().rotateZ(tau*j/count).translate(0,r,z).rotateY(.22);
      this.b.box(.025,.061,.097,paint).pop();
    }
  }
  strand(x:number,y:number,z:number,drop:number,paint:Paint){
    this.rim(.09,z,edge,.025,x,y);
    const b=this.b;
    b.push().translate(x,y-.14,z);
    b.cyl(.067,.089,.144,8,brass,0,-.072);
    const n=this.fine?7:3;
    for(let j=0;j<n;j++){
      const a=j*tau/n,w=j%2?.5:1;
      sweep(b,list(this.fine?6:3,t=>v(.09*sin(a)*(.66+.7*t)+.095*t*t,-t*drop*(.85+.15*w)-.059,.069*cos(a)+.037*t)),
        t=>({w:.033+.014*t}),j%3?paint:edge,4);
    }
    b.pop();
  }
  /** Convex lozenge. Four facets meet high on one side. */
  leaf(x:number,y:number,z:number,w:number,h:number,a:number,paint:Paint,vein:Paint){
    const b=this.b;
    b.push().translate(x,y,z).rotateZ(a);
    const foot=v(0,-h,0),tip=v(0,h,0),ridge=v(0,.12*h,.35*w);
    for(const sign of [-1,1]){
      const side=v(w*sign,-.18*h,0);
      b.tri(foot,side,ridge,paint).tri(side,tip,ridge,paint);
    }
    if(this.fine)sweep(b,[foot,ridge,tip],.012,vein,4);
    b.pop();
  }
  /** Wick's twelve settings run from cool dawn to the last light. The
   * body is a pair of shut wings beneath a gold, heart-shaped face. */
  watch(){
    const b=this.b;
    this.disk(.722,0,oldGold,.153);
    this.disk(.678,.079,ink,.077);
    this.rim(.699,.079,edge,.041);
    this.mill(.712,.022,60,brass);
    this.rim(.478,.123,brass,.023);
    for(let i=0;i<12;i++){
      b.push().rotateZ(-tau*(i+.5)/12);
      const stone=[star,sea,sky,blue,plum,blood,copper,sun,edge,sun,pearl,silver][i];
      this.leaf(0,.591,.122,.089,.105,0,edge,pearl);
      this.bead(0,.589,.151,.067,stone,1.16);
      if(this.fine){
        this.rim(.068,.151,brass,.014,0,.589);
        for(const s of [-1,1])this.bead(s*.071,.613,.18,.014,pearl);
      }
      b.pop();
    }
    b.push().translate(0,.023,.069).scale(.772);
    for(const s of [-1,1]){
      this.leaf(.343*s,.371,.152,.152,.371,-.557*s,brass,edge);
      this.leaf(.344*s,.383,.191,.079,.291,-.557*s,plum,pearl);
      for(let j=0;j<3;j++){
        const y=-.158-.113*j;
        this.leaf((.287-.084*j)*s,y,.168+.043*j,.146,.414,.332*s,j===0?sky:j===1?blue:plum,edge);
      }
      b.push().translate(.181*s,.137,.217);
      this.disk(.208,0,edge,.071);
      this.disk(.172,.044,ink);
      this.bead(0,0,.089,.113,sun);
      this.bead(-.021*s,.012,.161,.063,ink);
      if(this.fine)this.bead(-.019,.047,.184,.026,pearl);
      b.pop();
      this.leaf(.194*s,.334,.329,.08,.299,-1.197*s,edge,pearl);
    }
    this.leaf(0,.026,.389,.089,.172,0,copper,edge);
    b.pop();
    this.rim(.082,.032,brass,.023,0,-.778);
    this.leaf(0,-.959,.029,.132,.19,0,edge,pearl);
    this.leaf(0,-.953,.078,.09,.135,0,star,pearl);
  }
  mount(){
    const b=this.b;
    b.scale(.069);
    this.rim(.137,0,edge,.038);
    b.push().translate(0,-.245,0).rotateY(1.23);
    b.torus(.128,.035,5,this.fine?22:10,brass);
    b.pop().translate(0,-1.27,0);
    this.rim(.114,0,brass,.041,0,.838);
    this.b.cyl(.091,.142,.141,8,oldGold,0,.67);
    if(this.fine)this.band(.114,.773,edge,.022);
  }

  acorn(){
    const b=this.b;
    b.lathe([[0,-.95],[.055,-.89],[.099,-.77],[.296,-.644],[.47,-.41],[.537,-.08],[.566,.26],[.47,.38],[0,.4]],this.n,leather(0xca6627));
    b.lathe([[.43,.175],[.614,.129],[.657,.23],[.60,.426],[.452,.603],[.24,.708],[.066,.74],[0,.72]],this.n,oldGold);
    this.band(.604,.176,edge,.056);
    if(this.fine){
      for(let i=0;i<13;i++){
        const a=tau*i/13;
        b.push().rotateY(a);
        piping(b,v(0,-.747,.145),v(.061,-.48,.62),v(.016,.18,.571),.012,i%3?leather(0xe19744):brass);
        for(let j=0;j<3;j++){
          b.push().rotateY(j*.21).translate(0,.293+j*.134,[.636,.578,.447][j]).rotateX([-.22,-.47,-.84][j]);
          this.leaf(0,0,0,.136-j*.021,.142,0,j%2?brass:copper,edge);
          b.pop();
        }
        b.pop();
      }
    }
    for(let j=0;j<3;j++)this.leaf(.29+j*.14,.57-.098*j,.346+j*.062,.163,.39,-1.04-j*.49,j===1?sea:blue,edge);
    this.bead(.13,.665,.326,.092,edge);
  }

  bell(large:boolean){
    const b=this.b,m=large?brass:silver,l=large?edge:pearl;
    // A flared mouth with a real return lip, clapper and yoke.
    b.push().scale(large?1:.81,1,large?1:.81);
    b.lathe([[.084,.722],[.27,.654],[.428,.479],[.504,.236],[.553,-.14],[.633,-.376],[.802,-.568],[.805,-.648],
      [.726,-.676],[.681,-.554],[.49,-.19],[.342,.366],[0,.486],[0,.722],[.084,.722]],this.n,m);
    b.cyl(.043,.064,1.24,7,black,0,-.813);
    this.bead(0,-.769,0,.189,large?blue:brass,1);
    this.band(.78,-.6,l,.072);
    this.band(.491,.28,oldGold,.045);
    this.band(.527,.15,l,.028);
    if(this.fine)this.band(.654,-.421,large?plum:blue,.033);
    for(let j=0;j<8;j++){
      b.push().rotateY(j*PI/4).rotateX(-.186);
      this.leaf(0,-.034,.592,.13,.222,0,large?blue:plum,l);
      this.bead(0,-.04,.65,.049,l);
      b.pop();
    }
    b.pop();
    if(!large){
      for(const s of [-1,1]){
        b.push().translate(0,.605,.19).rotateZ(s*1.27).scale(.78,1.47,.75);
        this.rim(.217,0,blood,.053,0,.231);
        b.pop();
      }
      this.bead(0,.58,.24,.114,brass);
    }else this.band(.278,.65,blue);
  }

  clasp(){
    const b=this.b;
    b.push().rotateZ(-.14);
    for(const s of [-1,1]){
      b.box(.128,1.29,.2,brass,.682*s);
      b.box(1.354,.13,.20,edge,0,.64*s);
      for(const t of [-1,1]){
        this.bead(s*.668,t*.624,0,.129,copper,1);
        this.bead(s*.668,t*.624,.119,.055,edge);
      }
      if(this.fine)for(let j=0;j<5;j++)b.box(.144,.021,.207,oldGold,.68*s,(j-2)*.143);
    }
    b.box(.111,1.23,.16,copper);
    b.box(1.524,.305,.106,leather(0x69352d),-.14,.012,-.09);
    b.box(.849,.109,.144,edge,.369,0,.119);
    this.bead(0,0,.156,.159,oldGold);
    this.bead(0,0,.249,.107,sea);
    b.pop();
    this.strand(.581,-.667,.11,.41,blood);
  }

  horn(){
    const b=this.b;
    for(const s of [-1,1]){
      sweep(b,[v(s*.037,.736,0),v(s*.119,.534,.059),v(s*.159,.338,.148)],.053,s>0?blood:brass,6);
    }
    const arc=(t:number)=>{
      const a=t*3.89-.12;
      return v(-.18+.765*cos(a),.264-.704*sin(a),.092*sin(2*a));
    };
    sweep(b,list(this.fine?26:13,arc),t=>({w:.326*(1-t)**.75+.016,d:.248*(1-t)**.75+.023}),enamel(0xffdc9d),this.fine?14:8);
    for(let i=0;i<4;i++){
      const p=arc(.014+.058*i);
      b.push().translate(p.x,p.y,p.z).rotateZ(.13-i*.213).scale(1,1,.876);
      this.band(.32-.017*i,0,i%2?edge:oldGold,i===0?.09:.049);
      b.pop();
    }
    for(const s of [-1,1]){
      b.push().rotateZ(s*.48).translate(0,.263,.16);
      this.rim(.267,0,s===1?blood:cloth(0xe65a2d),.083);
      b.pop();
    }
    this.bead(0,.137,.274,.137,brass);
    this.strand(.03,.022,.15,.694,blood);
  }

  /** A compass, a broken lookout glass and the wide horizon gem are
   * turned on the same lathe but have different bezels and optics. */
  lens(style:'compass'|'horizon'|'spyglass'){
    const b=this.b,compass=style==='compass',wide=style==='horizon';
    this.disk(.773,0,wide?silver:oldGold,.209);
    this.rim(.734,-.098,wide?sky:brass,.052);
    this.rim(.743,.094,wide?pearl:edge,.071);
    this.mill(.775,.012,36,wide?blue:copper);
    this.disk(.675,.113,compass?ink:wide?plum:blue);
    // A recessed wind rose, set even on the reverse of the glass.
    b.push().rotateY(PI);
    for(let j=0;j<8;j++){
      b.push().rotateZ(j*PI/4);
      this.leaf(0,.318,.116,j%2?.068:.127,j%2?.21:.33,0,j%2?copper:brass,edge);
      b.pop();
    }
    this.bead(0,0,.138,.123,wide?blue:pearl);
    b.pop();
    if(compass){
      this.rim(.56,.146,brass,.016);
      for(let j=0;j<(this.fine?32:8);j++){
        b.push().rotateZ(this.fine?j*PI/16:j*PI/4);
        b.box(j%4?.026:.048,j%4?.087:.143,.047,j%4?brass:edge,0,.552,.152);
        b.pop();
      }
      b.push().rotateZ(-.54);
      for(const s of [-1,1])this.leaf(0,.294*s,.193,.121,.339,0,s>0?enamel(0xea3b2b):pearl,edge);
      this.bead(0,0,.242,.124,brass);
      this.bead(0,0,.337,.056,sun);
      b.pop();
    }else{
      ellipse(b,0,0,.139,.655,.655,.15,wide?enamel(0x5551c8):enamel(0x1aa1ae),this.n,this.fine?13:6);
      const glass=(x:number,y:number)=>v(x,y,.143+Math.sqrt(Math.max(0,.43-x*x-y*y))*.23);
      if(wide){
        for(let i=0;i<4;i++){
          const r=.22+.076*i;
          sweep(b,list(this.fine?23:11,t=>glass(.092+r*cos(.05+t*2.74),-.104+r*sin(.05+t*2.74))),.019,i%2?edge:sky,5);
        }
        this.bead(.086,.042,.312,.171,sun,.33);
        for(const s of [-1,1]){
          sweep(b,list(12,t=>glass(.604*(t-.5)*2,-.097-.1*(1+s)*.5+.035*sin(t*PI*4+s))),.03,s>0?pearl:sky,5);
          this.leaf(.537*s,.452,.16,.107,.304,-.81*s,silver,edge);
        }
        this.strand(0,-.772,.01,.465,cloth(0x7253c9));
      }else{
        sweep(b,[glass(-.42,.477),glass(-.104,.103),glass(-.309,.094),glass(.216,-.483)],.025,pearl,4);
        sweep(b,[glass(-.104,.103),glass(.197,.067),glass(.507,.288)],.018,silver,4);
        this.bead(-.098,.109,.317,.058,star);
        for(const s of [-1,1]){
          this.bead(.636*s,.42,.168,.047,oldGold);
          this.bead(.636*s,-.42,.168,.047,oldGold);
        }
      }
      sweep(b,list(8,t=>glass(.47*cos(t*.96+.76),.47*sin(t*.96+.76))),.029,star,5);
    }
  }

  lamp(){
    const b=this.b;
    b.lathe([[0,.48],[.201,.489],[.374,.254],[.441,-.134],[.299,-.52],[0,-.534]],this.fine?12:8,shine(0xfa6521,.37));
    b.lathe([[.042,.764],[.298,.646],[.392,.472],[.592,.373],[.601,.317],[.058,.323],[0,.66]],8,brass);
    b.lathe([[0,-.729],[.226,-.671],[.476,-.518],[.478,-.433],[0,-.443]],8,copper);
    for(let j=0;j<6;j++){
      b.push().rotateY(j*PI/3+PI/6);
      piping(b,v(0,.37,.50),v(.08,0,.607),v(0,-.489,.43),.046,oldGold,5);
      this.bead(0,.121,.524,.066,edge);
      this.leaf(0,-.372,.449,.122,.173,0,brass,edge);
      b.pop();
    }
    this.band(.46,-.493,edge,.042);
    this.band(.305,.61,black);
    this.strand(0,-.776,0,.403,blood);
  }

  /** Fan shell. Nine ridges rise from one hinge, with a scalloped lip. */
  shell(){
    const b=this.b;
    b.push().translate(0,.639,0);
    for(let j=-4;j<=4;j++){
      b.push().rotateZ(j*.2);
      const l=1.385-j*j*.022;
      ellipse(b,0,-l*.502,0,.186,l*.51,.242,[pearl,silver,sky][Math.abs(j)%3],this.fine?12:7,this.fine?9:5);
      if(this.fine)piping(b,v(0,-.134,.126),v(.051,-l*.57,.371),v(0,-l,.035),.021,edge);
      this.bead(0,-l*.94,.106,.047,j%2?blue:brass);
      b.pop();
    }
    this.rim(.192,.211,edge,.052,0,-.141);
    this.bead(0,-.141,.236,.139,sea);
    b.pop();
  }

  vial(){
    const b=this.b;
    b.lathe([[0,-.801],[.318,-.737],[.447,-.571],[.472,-.113],[.41,.216],[.211,.388],[.197,.572],[0,.572]],10,metal(0x513687));
    b.cyl(.19,.168,.279,10,leather(0xc4764c),0,.496);
    this.band(.208,.536,edge,.076);
    this.band(.184,.673,copper);
    this.band(.37,-.683,brass,.063);
    this.band(.39,.211,blue,.046);
    for(let j=0;j<3;j++){
      b.push().rotateY(tau*j/3);
      sweep(b,list(this.fine?24:12,t=>v(.49*cos(4.14*t),.218-.832*t,.49*sin(4.14*t))),t=>({w:.04-.026*t}),j===0?star:sky,5);
      for(let i=0;i<(this.fine?9:3);i++){
        const a=.761*i+.23;
        this.bead(.483*cos(a),.171-.691*((3*i+j)%10)/10,.482*sin(a),.039+.026*(i%2),i%3?edge:star);
      }
      b.pop();
    }
    this.strand(.251,.387,0,.574,cloth(0x7040a3));
  }

  keel(){
    const b=this.b;
    b.push().translate(0,-.073,0);
    for(const s of [-1,1]){
      b.push().rotateZ(s*.486);
      b.blob(.446,.83,.381,1,iron,.127*s,.098);
      b.pop();
      this.leaf(.397*s,.239,.29,.162,.478,-.415*s,s>0?copper:oldGold,edge);
      sweep(b,[v(.668*s,.313,.199),v(.442*s,-.222,.361),v(0,-.777,.143)],.052,brass,6);
    }
    this.leaf(0,.06,.346,.296,.561,0,black,brass);
    this.leaf(0,.06,.45,.167,.371,0,shine(0xff551e,.41),sun);
    this.bead(0,.066,.505,.083,sun);
    b.pop();
    this.rim(.117,0,brass,.039,0,.648);
  }

  feather(){
    const b=this.b;
    const spine=(t:number)=>v(.42*sin(PI*t)-.065*t,.768-1.99*t,.135*sin(PI*t));
    const n=this.fine?19:10;
    for(let j=0;j<n;j++){
      const t=.113+.794*j/n,p=spine(t);
      const w=Math.pow(sin((t-.086)*PI*1.082),.63)*.454;
      for(const s of [-1,1]){
        if(s===1&&j===Math.floor(n*.63))continue;
        const reach=w*(s>0?.698:1.15);
        const a=v(p.x+s*reach,p.y-.35*(.48+t),p.z-.062);
        const fill=j%5===2?sky:s>0?blue:plum;
        sweep(b,[p,p.clone().lerp(a,.52).add(v(0,-.035,.028)),a],
          q=>({w:(1-q*.94)*1.67/n,d:.029}),fill,4,v(0,1,0));
        if(j%4===2)this.bead(a.x,a.y,a.z,.046,star);
      }
    }
    sweep(b,list(this.fine?24:12,spine),t=>({w:.072-.054*t}),edge,6);
    this.b.push().translate(.072,.691,.016);
    this.band(.115,0,brass,.055);
    this.b.pop();
    this.strand(-.127,.519,0,.534,cloth(0x468ed1));
  }

  knot(){
    const b=this.b;
    b.blob(.566,.553,.558,1,leather(0x743f2c));
    for(let j=0;j<3;j++){
      b.push().rotateY(j===2?PI*.5:0).rotateX(j===1?PI*.5:0);
      for(let k=-1;k<=1;k++){
        const z=k*.228,r=.608-.046*Math.abs(k);
        const loop=(t:number)=>{
          const a=tau*t;
          const d=r+.098*cos(2*a);
          return v(d*sin(a),d*cos(a),z);
        };
        sweep(b,list(this.fine?40:16,loop),.126,k===0?cloth(0xea9c54):cloth(0xcf7832),this.fine?9:5);
        if(this.fine)for(let i=0;i<23;i++){
          const t=i/23;
          sweep(b,[-1,0,1].map(u=>{
            const q=t+u*.009,p=loop(q),a=tau*q;
            return p.add(v(.128*sin(a)*cos(u*1.06),.128*cos(a)*cos(u*1.06),.118*u));
          }),.014,cloth(0xffd78f),4);
        }
      }
      b.pop();
    }
    this.strand(.418,-.521,-.09,.478,cloth(0x126b7b));
  }

  tide(){
    const b=this.b;
    b.blob(.711,.708,.384,1,blue);
    const cup=(x:number,y:number,r:number,lift:number)=>{
      b.push().translate(x,y,lift).rotateY(.52*x).rotateX(PI/2-.48*y);
      b.lathe([[.39*r,.66*r],[.72*r,.77*r],[r,0],[.19*r,0],[.39*r,.66*r]],9,metal(0xc0b387));
      this.band(.61*r,.716*r,pearl,.104*r);
      this.bead(0,.57*r,0,.407*r,sky,1);
      b.pop();
    };
    cup(-.12,-.036,.398,.343);
    for(let i=0;i<7;i++){
      const a=tau*i/7;
      cup(.499*sin(a),.49*cos(a),i%2?.21:.247,.209);
      this.bead(.63*sin(a+.45),.62*cos(a+.45),.191,.069,sea);
    }
    b.push().rotateY(PI);
    for(const s of [-1,1])this.leaf(.21*s,.025,.366,.133,.324,.746*s,silver,star);
    b.pop();
    this.strand(.185,-.612,.012,.52,cloth(0x57a886));
  }

  valve(){
    this.disk(.75,0,iron,.235);
    this.mill(.73,.055,26,brass);
    this.rim(.642,.15,copper,.083);
    this.disk(.567,.12,black,.073);
    const b=this.b;
    for(let i=0;i<6;i++){
      b.push().rotateZ(i*PI/3);
      b.box(.124,.64,.087,iron,0,.303,.18);
      this.bead(0,.665,.219,.081,edge);
      b.push().translate(0,.339,.147).rotateZ(.51);
      b.box(.032,.322,.028,shine(0xff682b,.36),.139,0,.041);
      b.pop().pop();
    }
    b.push().rotateX(PI/2);
    b.cyl(.17,.23,.205,6,brass,0,.164);
    b.pop();
    this.bead(0,0,.361,.131,iron);
    this.bead(0,0,.462,.082,sun);
    this.rim(.507,-.135,oldGold,.062);
  }

  choir(){
    const b=this.b;
    // The same interval of five pipes appears on the wind organs.
    b.push().rotateZ(.21);
    b.box(1.55,.115,.14,brass,0,.462,0);
    for(let j=-2;j<=2;j++){
      const x=j*.316,h=1.267-.136*j-.073*j*j;
      this.rim(.098,.038,edge,.028,x,.415);
      b.push().translate(x,.316,0);
      b.cyl(.104,.105,h,this.fine?16:8,j%2?sky:blue,0,-h);
      this.band(.104,-h,edge,.031);
      this.band(.102,-.06,silver,.031);
      if(this.fine)this.band(.104,-h+.12,brass,.016);
      this.bead(0,-h-.091,0,.067,star);
      b.pop();
    }
    for(const s of [-1,1]){
      sweep(b,[v(0,.746,0),v(.54*s,.46,0)],.034,edge,6);
      this.leaf(s*.681,.23,0,.153,.34,.316*s,plum,silver);
    }
    b.pop();
  }

  key(){
    const b=this.b;
    b.push().translate(-.257,-.069,0).rotateZ(-.351);
    this.rim(.357,0,brass,.113,0,.459);
    for(const s of [-1,1]){
      this.rim(.194,0,edge,.046,.302*s,.547);
      this.bead(.312*s,.533,0,.076,sea);
    }
    this.leaf(0,.483,0,.179,.285,0,sea,edge);
    b.cyl(.103,.098,1.276,10,brass,0,-1.134);
    for(const y of [-.089,-.271,-.659,-1.044])this.band(.122,y,edge,.034);
    b.box(.493,.357,.114,copper,.245,-.855);
    for(const z of [-.069,.069])b.box(.305,.051,.025,edge,.294,-.806,z);
    for(const y of [-.971,-.731])b.box(.213,.105,.147,brass,.516,y);
    this.bead(.027,-1.138,0,.116,edge,1);
    b.pop();
  }

  scale(){
    const b=this.b;
    // Overlapping vanes turn from violet at the hinge to the bright
    // blue of the liberated guardian's underside.
    for(let j=0;j<3;j++)for(const s of [-1,1]){
      b.push().translate(.051*s,.448-j*.353,.057*j).rotateZ(-.046*s);
      const w=.801-j*.119;
      const path=list(this.fine?15:6,t=>v(s*w*(1-t)**.724,-.864*t+.167*sin(PI*t),.124*sin(t*PI*.79)));
      sweep(b,path,t=>({w:.013+.273*sin(t*PI)**.62,d:.082,twist:.21*s*t}),[plum,blue,metal(0x50b8f4)][j],this.fine?10:6,v(0,1,0));
      sweep(b,path.map(p=>p.clone().add(v(0,-.049,.106))),.024,j===2?star:edge,5);
      this.bead(s*w,0,0,.067,silver);
      b.pop();
    }
    this.leaf(0,.104,.227,.291,.68,0,silver,edge);
    this.leaf(0,.104,.311,.206,.493,0,blue,star);
    this.bead(0,.026,.401,.124,star);
    this.rim(.111,.058,edge,.041,0,.713);
  }
}

/** The setting has one draw call even when several strands cross. */
export function makeCharm(id:string,fine:boolean){
  const w=new Bench(fine);
  w.mount();
  switch(id){
    case 'charm_acorn': w.acorn();break;
    case 'charm_pocket_bell': w.bell(false);break;
    case 'charm_basket_clasp': w.clasp();break;
    case 'charm_hornknot': w.horn();break;
    case 'charm_spyglass': w.lens('spyglass');break;
    case 'charm_lantern': w.lamp();break;
    case 'charm_compass': w.lens('compass');break;
    case 'charm_cloudshell': w.shell();break;
    case 'charm_bell': w.bell(true);break;
    case 'charm_gloomdust': w.vial();break;
    case 'charm_keelheart': w.keel();break;
    case 'charm_feather': w.feather();break;
    case 'charm_rope': w.knot();break;
    case 'charm_mossback': w.tide();break;
    case 'charm_ironlung': w.valve();break;
    case 'charm_windsong': w.choir();break;
    case 'charm_horizon': w.lens('horizon');break;
    case 'charm_hoard': w.key();break;
    case 'charm_zephra': w.scale();break;
    case 'charm_watch': w.watch();break;
    default:throw new Error('Missing charm model for '+id);
  }
  const root=new Group();
  root.name=id;
  part(root,w.b,'setting',fine?'display':undefined);
  return root;
}

/** Use the outside eye of the dispatch bag. A pendant on the central
 * clasp disappears behind the folded fan when seen from the road. */
export function wearCharm(hero:Humanoid,id:string){
  const item=makeCharm(id,false);
  hero.rig.bone('hips').add(item);
  item.position.set(-.242,.006,-.178);
  item.rotation.set(-.214,-2.604,.085,'YXZ');
  item.scale.setScalar(1.137);
  return item;
}

/** A short pendulum on the bag. The hinge responds to the acceleration
 * of the pin, including the gait and moving decks. Two soft stops keep
 * it out of the leather and limit the travel when the rider tumbles. */
export class CharmSwing {
  private last=new Vector3();
  private speed=new Vector3();
  private now=new Vector3();
  private force=new Vector3();
  private q=new Quaternion();
  private samples=0;
  private side=0;
  private lift=0;
  reset(){
    this.side=this.lift=this.samples=0;
  }
  update(item:Group,dt:number){
    if(dt<=0)return;
    item.getWorldPosition(this.now);
    if(dt>.1||this.now.distanceToSquared(this.last)>3)this.reset();
    this.force.subVectors(this.now,this.last).divideScalar(dt);
    this.last.copy(this.now);
    this.now.copy(this.force);
    this.force.sub(this.speed).multiplyScalar(-1/dt);
    this.speed.copy(this.now);
    if(this.samples<2){this.samples++;return}
    item.parent!.getWorldQuaternion(this.q).invert();
    this.force.clampLength(0,23);
    this.force.y-=9.81;
    this.force.applyQuaternion(this.q);
    const {rotation:r}=item;
    const across=this.force.x*cos(r.y)-this.force.z*sin(r.y);
    const out=this.force.x*sin(r.y)+this.force.z*cos(r.y);
    const gravity=Math.max(3,-this.force.y);
    // The ring catches at the outer cheek of the pouch. Substep if
    // a long frame includes more than a hundredth of a second of swing.
    const steps=Math.ceil(dt*100),h=dt/steps;
    for(let i=0;i<steps;i++){
      this.side+=h*(6.4*(across*cos(r.z)-gravity*sin(r.z))+5.2-5.1*this.side);
      this.lift+=h*(6.4*(-out*cos(r.x)-gravity*sin(r.x))-11-6.3*this.lift);
      r.z+=this.side*h;r.x+=this.lift*h;
      if(Math.abs(r.z)>.76){r.z=.76*Math.sign(r.z);this.side*=-.21}
      if(r.x>-.092||r.x<-.94){r.x=Math.max(-.94,Math.min(-.092,r.x));this.lift*=-.27}
    }
  }
}
