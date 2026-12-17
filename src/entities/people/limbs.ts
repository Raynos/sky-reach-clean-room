import type { MeshBuilder } from '../../util/meshBuilder';
import type { HumanLook } from '../humanoid';
import { marshalSleeve } from './marshal';
import { shoulder, pilotBoots, pilotCuffs } from './pilotDress';
import type { Features } from './profile';
import { type BoneSetter, type Section, cloth, ellipse, leather, loft, metal, mix, patch, piping, skin, strap, stud, sweep, tint, v } from './shape';

export function arms(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean){
  const f=(1+(k.stock-1)*.76)*(k.lashes?.92:1),r=close?16:9;
  const trim=metal(mix(L.trim,0xefad60,.46));
  const sleeve=L.coat??L.top;
  const rolled=L.apron!==undefined||L.outfit==='courier'||L.id==='deckhand'||L.id==='brisa';
  const glove=L.gloves?leather(L.gloves):skin(L.skin);
  const hand=L.gloves??L.skin;
  const guard=leather(L.gloves??L.boots);
  for(const s of [1,-1]){
    const left=s>0;
    bone(left?'armL':'armR');
    const cap=L.pauldron!==undefined&&(left||k.stock>=1.35);
    const pin=k.name==='oda'&&left;
    const sx=.206+(k.shoulder-.19)*.63;
    const x=sx*s,xx=s*.235,w=s*.245;
    const top:Section[]=[
      [1.109,.042*f,.043*f,xx,-.008,.002,.65],[1.13,.061*f,.057*f,xx,-.006,.006,.86],
      [1.15,.059*f,.057*f,xx,-.003,.005],[1.178,.061*f,.062*f,xx,0,.007,.81],
      [1.199,.067*f,.069*f,xx,.004,.004],
      [1.232,.068*f,.072*f,x*.35+xx*.65,.002,.004],
      [1.29,.070*f,.076*f,x*.58+xx*.42,-.002,.002],
      [1.344,.075*f,.082*f,x,-.002,.003],
      [1.395,.079*f,.084*f,x,0,.003],
      [1.421,.063*f,.065*f,x-s*.016,0,.002],
      [1.445,.034*f,.032*f,x-s*.027,0,.002],
      [1.448,.002,.002,x-s*.039,0],
    ];
    const fold=pin?top.slice(3):top;
    loft(b,fold,r,cloth(sleeve),(p,a,_t,j)=>{
      if(k.name==='warden'&&j>6){
        p.x=x+(p.x-x)*.865;
        p.z*=.864;
        p.y-=.014*(j-6)/5;
      }
      if(j<4)p.y+=.014*Math.sin(a*s+.64*j);
      if(pin&&j<=3){p.x-=s*.042*(1-j/4);p.z+=.064*(1-j/4);}
      const lit=.86+.14*Math.sin(s*a)-.11*Math.cos(j*3.1)*Number(j<5);
      return {color:tint(sleeve,lit)};
    });
    if(k.name==='warden'){
      shoulder(b,L,s,x,close);
    }else if(cap){
      const br=L.pauldron!;
      const dark=mix(br,0x301d28,.43);
      loft(b,[[1.297,.079*f,.090*f,x],[1.303,.086*f,.098*f,x],[1.317,.089*f,.10*f,x],
        [1.324,.084*f,.095*f,x],[1.344,.085*f,.095*f,x],[1.358,.091*f,.102*f,x],
        [1.368,.095*f,.101*f,x],[1.406,.091*f,.1*f,x],[1.452,.067*f,.078*f,x-.022*s],
        [1.468,.025*f,.049*f,x-.044*s],[1.473,.001,.002,x-.044*s]],r,metal(br),(p,a,t,j)=>{
          p.y+=.027*Math.sin(a*s)*(1-t);
          return {color:j===1||j===5||j===7?L.trim:j===4||j===2?dark:br};
        });
      if(close)for(let j=-1;j<=1;j++){
        const a=j*.51;
        stud(b,x+.081*f*Math.sin(a),1.389+.013*s*j,.101*f*Math.cos(a),.0081,trim,.93);
      }
    }else{
      const band=mix(L.trim,sleeve,.20);
      loft(b,[[1.288,.071*f,.079*f,x*.58+xx*.42],[1.296,.076*f,.081*f,x*.58+xx*.42],[1.314,.076*f,.082*f,x],[1.319,.072*f,.080*f,x]],
        r,cloth(band),(p,a,_t,j)=>{
          p.y+=.024*Math.sin(a*s);
          return {color:j===1?band:tint(sleeve,.66)};
        });
    }
    if(k.name==='oda')marshalSleeve(b,x,f,pin,close);
    if(pin){
      // Oda's sleeve folds back under a hammered clasp.
      loft(b,[[1.168,.008,.004,.186,.066],[1.193,.043,.018,.184,.059,.006],[1.234,.060,.031,.194,.05,.004],[1.273,.069,.037,.201,.036,.003]],r,cloth(tint(L.top,.68)));
      piping(b,v(.151,1.26,.082),v(.20,1.197,.11),v(.24,1.272,.073),.006,trim);
      stud(b,.19,1.239,.094,.013,trim);
      continue;
    }

    bone(left?'foreL':'foreR');
    const bare=rolled||k.name==='suli';
    const skinOrCuff=bare?skin(L.skin):cloth(tint(sleeve,.69));
    loft(b,[[.882,.030*f,.031*f,w],[.917,.032*f,.035*f,w],[.956,.036*f,.038*f,w],
      [1.016,.044*f,.050*f,w,0,bare?0:.003],[1.067,.052*f,.057*f,xx,.008,bare?0:.004],
      [1.105,.054*f,.054*f,xx,.004,bare?0:.003],[1.141,.051*f,.051*f,xx,-.004],[1.174,.039*f,.034*f,xx]],
      r,skinOrCuff);
    if(rolled||!L.gloves){
      const y=rolled?1.138:.96;
      const size=rolled?.065:.048;
      const c=rolled?xx:w;
      loft(b,[[y-.027,size*.87*f,size*.90*f,c],[y-.021,size*f,size*1.04*f,c,0,.003],[y+.009,size*1.06*f,size*1.04*f,c,0,.003],
        [y+.015,size*f,size*1.02*f,c],[y+.026,size*1.04*f,size*1.08*f,c,0,.004],[y+.033,size*.96*f,size*1.05*f,c]],
        r,cloth(mix(sleeve,L.trim,.26)),(p,a,_t,j)=>{p.y+=.008*Math.cos(a+.5*j);return {ao:j===3?.76:.99}});
      stud(b,c,y,size*f,.0063,trim);
    }
    if(L.gloves||k.name==='hesk'){
      const high=rolled?.992:1.066;
      const span=rolled?.046:.064;
      loft(b,[[.889,.033*f,.036*f,w],[.90,.04*f,.043*f,w],[.924,.042*f,.044*f,w],
        [high-.027,(span-.008)*f,(span-.005)*f,xx],[high-.016,span*f,span*1.02*f,xx],[high,span*f,span*1.025*f,xx],
        [high+.004,(span-.006)*f,(span-.005)*f,xx]],r,guard,(p,a,_t,j)=>{
          p.y+=.006*Math.cos(a);
          return {color:j===4?mix(L.trim,L.boots,.29):j===2?tint(L.boots,.7):L.gloves??L.boots};
        });
      if(close){
        for(const y of [.914,high-.017]){
          const c=y<.93?w:xx;
          stud(b,c,y,y<.93?.043*f:span*1.045*f,.0066,trim);
        }
        if(!rolled)for(const t of [-1,1]){
          piping(b,v(w+.015*t,.938,.04*f),v(w,.977,.056*f),v(xx-.016*t,1.027,.058*f),.0034,leather(mix(L.trim,L.boots,.5)));
        }
      }
    }

    bone(left?'handL':'handR');
    // Thumbs oppose the curved finger fan. The index and the little finger
    // sit at different heights and their knuckles stay below the glove hem.
    const broad=f*(L.gloves?1.13:1);
    loft(b,[[.795,.015*broad,.020*broad,w,.018],[.810,.021*broad,.034*broad,w,.010],
      [.834,.025*broad,.041*broad,w,.004],[.873,.027*broad,.038*broad,w],[.902,.027*broad,.032*broad,w],
      [.912,.029*broad,.030*broad,w]],close?12:7,glove);
    if(close){
      for(let j=0;j<4;j++){
        const z=(.031-.018*j)*broad;
        const pilot=k.name==='warden';
        const end=(pilot?[.761,.755,.763,.778]:[.757,.75,.756,.768])[j],curl=(pilot?.024:.016)+.004*j;
        const path=[v(w+.006*s,.832-.002*j,z),v(w+.006*s,.812-.001*j,z+.004),
          v(w-s*.002,end+.027,z+.008),v(w-s*curl,end+.004,z+.012),v(w-s*(curl+.012),end+.006,z+.013),v(w-s*(curl+.014),end+.009,z+.013)];
        if(L.gloves&&k.name==='warden'){
          // Fingerless flight gloves. Continue the bent fingers below the
          // stitched edge of the glove; exposed knuckles are one surface.
          const seam=path[1].clone().lerp(path[2],.51);
          sweep(b,[path[0],path[1],seam, seam.clone().lerp(path[2],.24)],t=>({w:.0119*broad*(1-.15*t),color:t>.56?mix(hand,L.trim,.31):hand}),glove,9);
          sweep(b,[path[1],seam,...path.slice(2)],t=>({w:.0094*broad*(1-.27*t-.69*t**8)}),skin(L.skin),9);
        }else sweep(b,path,t=>({w:.0117*broad*(1-.37*t-.56*t**10),color:k.name==='ilse'?mix(hand,0x302246,.67*t):tint(hand,.90+.10*t)}),glove,7);
      }
    }else ellipse(b,w-.009*s,.80,.010,.021*f,.046,.037*f,glove,7,5);
    sweep(b,[v(w,.872,.024),v(w-s*.014,.854,.036),v(w-s*.027,.824,.049),v(w-s*.035,.807,.049),v(w-s*.037,.805,.048)],
      t=>({w:.019*(1-.41*t-.5*t**6)*broad}),glove,close?8:5);
    if(close&&k.name==='warden')pilotCuffs(b,bone,L,s);
  }
}

export function legs(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean){
  const f=(1+(k.stock-1)*.52)*(k.name==='tam'?.93:1),r=close?16:9;
  const trim=metal(mix(L.trim,0xe3a85a,.48));
  for(const s of [1,-1]){
    const left=s>0,x=.105*s,xx=.098*s;
    bone(left?'legL':'legR');
    const trousers=cloth(L.pants);
    const wide=k.name==='oda'||k.name==='ora'||k.name==='hesk'||k.name.startsWith('brute');
    const padded=wide?f*1.13:f;
    loft(b,[[.363,.052*f,.057*f,x],[.397,.066*f,.069*f,x,0,.002,.67],
      [.421,.074*f,.077*f,x,-.010,.007],[.449,.067*f,.068*f,x,-.004,.0035],
      [.469,.075*f,.072*f,x,0,.005],[.498,.068*f,.072*f,x,.006,.002],[.533,.067*f,.069*f,x,.008,.002],
      [.559,.075*padded,.083*padded,x,.008,.004],[.6,.076*padded,.084*padded,x,.009,.002],
      [.683,.083*padded,.10*padded,xx,.005,.002],[.731,.091*padded,.107*padded,xx,.002,.002],
      [.802,.094*padded,.111*padded,xx,-.010,.003,.85],[.872,.091*f,.106*f,xx,-.01,.002,.57],
      [.922,.074*f,.087*f,xx,-.01,.002,.60]],r,trousers,
      (p,a,t,j)=>{
        if(j>1&&j<9)p.y+=.011*Math.sin(a*2+j*1.43);
        return {color:tint(L.pants,.87+.12*Math.sin(a*s)+.03*Math.cos(23*t))};
      });
    if(close){
      const path=[v(x+s*.065*f,.44,-.008),v(x+s*.069*f,.503,.008),v(x+s*.069*padded,.536,.008),v(x+s*.078*padded,.609,.008),
        v(xx+s*.085*padded,.681,.005),v(xx+s*.091*padded,.735,.002),v(xx+s*.096*padded,.815,-.006)];
      sweep(b,path,.004,leather(mix(L.pants,L.trim,.26)),5);
    }
    bone(left?'shinL':'shinR');
    const boot=leather(L.boots),edge=leather(mix(L.boots,L.trim,.29)),sole=leather(tint(L.boots,.53));
    loft(b,[[.082,.054*f,.061*f,x],[.109,.055*f,.069*f,x,.003],[.149,.052*f,.056*f,x,0,.003],
      [.17,.057*f,.057*f,x,0,.003],[.195,.053*f,.058*f,x,-.002,.002],[.235,.055*f,.060*f,x,-.005],
      [.281,.063*f,.067*f,x,-.011],[.341,.071*f,.076*f,x,-.012],[.375,.071*f,.077*f,x,-.011],
      [.397,.072*f,.079*f,x,-.008],[.412,.061*f,.071*f,x,-.005]],r,boot,(_p,a,t)=>{
        return {color:tint(L.boots,.81+.22*Math.cos(a)+.14*t)};
      });
    const tall=k.name==='warden'||k.name==='brisa'||L.coat;
    loft(b,[[.342,.070*f,.074*f,x,-.01],[.353,.079*f,.083*f,x,-.009],
      [.383,.080*f,.084*f,x,-.007],[.395,.080*f,.084*f,x,-.006],[.402,.074*f,.081*f,x,-.005]],r,edge,
      (p,a,t,j)=>{p.y+=.014*Math.sin(a*s+.42)+(tall?.042:0)*Math.max(0,Math.cos(a))**4*t;return {color:j===3?mix(L.boots,L.trim,.63):tint(L.boots,1.12)};});
    if(close){
      for(const y of [.179,.361]) {
        const breadth=(y<.26?.058:.081)*f;
        const front=(y<.26?.062:.086)*f;
        const z=y<.26?0:-.009;
        loft(b,[[y-.014,breadth,front,x,z],[y-.011,breadth+.004,front+.005,x,z],[y+.010,breadth+.004,front+.005,x,z],
          [y+.013,breadth,front,x,z]],r,leather(tint(L.boots,.73)),(p,a)=>{p.y+=.012*Math.sin(a*s-.14)});
        b.push().translate(x+s*breadth*.75,y+.006,z+front*.77).rotateY(.78*s)
          .box(.038,.032,.008,trim).box(.026,.017,.008,boot,0,0,.003).pop();
      }
      for(const side of [-1,1]){
        piping(b,v(x+side*.025,.137,.056),v(x+side*.042,.239,.048),v(x+side*.042,.375,.067),.0032,edge);
      }
      for(let j=0;j<4;j++){
        const y=.197+.033*j;
        for(const side of [-1,1]){
          const z=(.052+j*.00086)*f;
          piping(b,v(x+side*.024,y,z),v(x,y+.012,z+.009),v(x-side*.024,y+.021,z),.0029,leather(mix(L.boots,L.trim,.48)),3);
        }
      }
    }
    bone(left?'footL':'footR');
    // Sculpted instep, rising toe and two layered welts over a heel block.
    const shape:Section[]=[
      [.007,.064*f,.132,x,.054],[.014,.072*f,.140,x,.054],[.032,.072*f,.14,x,.054],
      [.04,.070*f,.139,x,.054],[.044,.069*f,.136,x,.054],[.062,.068*f,.132,x,.053],
      [.078,.064*f,.122,x,.047],[.087,.060*f,.095,x,.028],[.115,.057*f,.076,x,.013],
      [.15,.05*f,.054,x,.002],[.164,.044*f,.050,x],
    ];
    loft(b,shape,close?22:11,boot,(p,a,t,j)=>{
      const z=Math.cos(a);
      p.x+=s*(.009*z-.003*Math.sin(a));
      p.y+=Math.max(0,z)**6*.01-.009*Math.sin(t*Math.PI)*z;
      const shade= j<3?tint(L.boots,.48):j===3?mix(L.boots,L.trim,.31):j===4?tint(L.boots,.79):L.boots;
      return {color:shade};
    });
    b.box(.107*f,.028,.095,sole,x,.014,-.021);
    if(close){
      const p=[v(x-.062*f,.043,.104),v(x-.048*f,.066,.109),v(x-.021*f,.078,.116),v(x+.021*f,.078,.116),v(x+.051*f,.066,.111),v(x+.065*f,.043,.104)];
      sweep(b,p,.0035,edge,5,v(0,0,1));
      if(k.name==='warden')pilotBoots(b,bone,L,s);
    }
  }
}
