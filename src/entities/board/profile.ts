import { KIND, type Paint } from '../../util/meshBuilder';
import { mix, v } from '../people/shape';

export type Hull = 'plank' | 'swift' | 'kite' | 'gale';
export interface BoardStyle {
  deck:[number,number];
  trim:number;
  glow:number;
  sail:number;
  hull?:Hull;
}
export const BOARD_STYLES:Record<string,BoardStyle>={
  board_plank:{hull:'plank',deck:[0x86422b,0xf2ac58],trim:0xedb74d,glow:0x78faff,sail:0xf9dfad},
  board_swift:{hull:'swift',deck:[0x164157,0x41bcbd],trim:0xf7bd46,glow:0x88fbff,sail:0xe33638},
  board_kite:{hull:'kite',deck:[0x702140,0xef6651],trim:0xf7cb83,glow:0x95ffe8,sail:0xffedbb},
  board_gale:{hull:'gale',deck:[0x36275d,0x878dea],trim:0xffdb81,glow:0xa0faff,sail:0xfff4cf},
};
export const enamel=(color:number):Paint=>({color,finish:23});
export const lamp=(color:number,emissive=1):Paint=>({color,kind:KIND.glow,emissive});
export const ivory=0xffe9b9;
export const brassDark=0x864936;
export const sides=[-1,1] as const;
export const lin=(a:number,b:number,t:number)=>a+(b-a)*t;

/** One keel line, separate sheer and plan curves. The toe and heel pads
 * always sit on the flat part, even on the high-pitched Kitewing. */
export function boardProfile(style:BoardStyle){
  const hull=style.hull??'plank';
  const plank=hull==='plank',kite=hull==='kite',gale=hull==='gale',swift=hull==='swift';
  const fore=kite?1.13:gale?1.09:swift?1.025:.975;
  const aft=plank?-.872:gale?-.932:swift?-.917:-.865;
  const dark=mix(style.deck[0],0x1c1230,.48);
  const rise=(z:number)=> (kite?.253:swift?.133:.19)*(Math.max(z-.48,0)/(fore-.48))**2
    +(plank?.054:.082)*(Math.max(-.462-z,0)/(-.462-aft))**2;
  const w=(z:number)=>{
    const nose=Math.max(0,z-.25)/(fore-.25);
    const heel=Math.max(0,-z-.29)/(-aft-.29);
    const scallop=Math.exp(-(((z-.617)/.17)**2));
    return .235-(swift?.014:0)+.021*Math.sin(Math.PI*z)**2
      -(plank?.176:.22)*nose**(kite?2.32:1.88)
      -(plank?.085:gale?.19:.15)*heel**2 + (kite?.069:gale?.029:swift?-.016:0)*scallop;
  };
  const point=(u:number,z:number,y=0)=>v(w(z)*u,rise(z)+y,z);
  return {style,hull,plank,kite,gale,swift,dark,fore,aft,w,rise,point};
}
export type Profile=ReturnType<typeof boardProfile>;

