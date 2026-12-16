import type { HumanLook } from '../humanoid';

export interface Features {
  name:string;
  broad:number;
  jaw:number;
  eye:number;
  iris:number;
  shape:number;
  nose:number;
  lips:number;
  brow:number;
  smile:number;
  age:number;
  freckles:number;
  lashes:boolean;
  // Body fit, independent of standing height.
  waist:number;
  shoulder:number;
  hip:number;
  stock:number;
  bust:number;
}
export function fitLook(l:HumanLook):Features{
  const id=l.id??'visitor';
  const lady=['warden','maren','brisa','oda','ilse','ora','nan','suli','vane','gunner','gunner_rare'].includes(id);
  const stock=l.bulk??1;
  const base:Features={
    name:id,broad:1+(stock-1)*.42,jaw:lady?.92:1.1,eye:lady?1:.88,iris:0x493326,
    shape:lady?.08:-.035,nose:lady?.93:1.16,lips:lady?1:.84,brow:lady?.96:1.27,smile:.14,age:.15,freckles:0,lashes:lady,
    waist:(lady?.124:.144)*stock,shoulder:(lady?.181:.195)*(1+(stock-1)*.68),hip:(lady?.166:.157)*(1+(stock-1)*.63),stock,bust:lady?1:0,
  };
  const cast:Record<string,Partial<Features>>={
    warden:{broad:.99,jaw:.86,eye:1.05,shape:.07,iris:0x246064,freckles:.49,smile:.33,age:.08},
    oda:{jaw:1.11,broad:1.07,nose:1.18,eye:.83,iris:0x436370,brow:1.38,age:.85,shape:-.13,smile:-.1},
    maren:{jaw:.97,broad:1.045,eye:.9,age:1,shape:-.16,smile:.64,iris:0x7b4933,nose:1.08},
    tam:{broad:.94,jaw:.98,eye:.96,nose:1.15,smile:.36,freckles:.87,iris:0x436042,age:.07},
    ilse:{broad:.92,jaw:.83,nose:1.05,shape:.26,lips:.83,eye:.94,iris:0x603d44,smile:-.04,age:.26},
    corwin:{broad:1.18,jaw:1.14,brow:1.65,iris:0x335664,age:.83,eye:.8,shape:-.19,nose:1.32},
    wick:{broad:.93,eye:1.08,nose:1.32,jaw:.89,shape:-.02,age:.56,brow:1.2},
    ora:{broad:1.16,jaw:1.1,nose:1.01,shape:-.11,smile:.72,age:.52,iris:0x573323,lips:1.18},
    pim:{broad:1.12,jaw:.86,eye:1.21,nose:.77,smile:.75,freckles:.91,brow:.9,age:0,iris:0x654524},
    dell:{broad:1.08,jaw:1.25,nose:1.23,age:.39,smile:.25,freckles:.28},
    nan:{jaw:1.04,broad:1.03,eye:.89,age:.96,smile:.44,nose:1.23,iris:0x425448},
    suli:{broad:.91,jaw:.88,nose:.87,eye:.95,iris:0x386e9a,smile:.04,age:.3},
    hesk:{broad:1.02,jaw:1.04,brow:1.2,shape:.16,nose:1.11,eye:.8,age:.41},
    fenn:{broad:.96,eye:.89,brow:1.26,nose:1.25,age:.88,shape:-.18,smile:.6},
    brisa:{broad:.96,jaw:.94,eye:.97,shape:.17,iris:0x78402b,smile:.49,age:.13,freckles:.38},
    jory:{broad:.96,jaw:.89,eye:.89,shape:.24,nose:1.08,smile:.69,iris:0x413342,age:.35},
    bartleby:{broad:1.16,jaw:1.17,eye:.96,nose:1.23,age:.55,smile:.64},
    grask:{broad:1.24,jaw:1.27,eye:.78,brow:1.72,nose:1.36,age:.72,smile:-.48},
    vane:{broad:.96,jaw:.88,eye:.94,shape:.29,iris:0x9b392c,brow:1.11,age:.32,smile:.21,lips:1.16},
  };
  return Object.assign(base,cast[id]);
}
