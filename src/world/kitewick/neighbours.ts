import type { HumanLook } from '../../entities/humanoid';

const flax=0xffdf9f;
const wine=0x793052;
const teal=0x117c81;
const blue=0x35578e;
const sole=0x653c33;

export const neighbours:HumanLook[]=[
  // Four counters. Bera's wide brim and Nelo's postal blue are easy
  // to pick out from the far end of the square, even at the blue hour.
  {id:'bera', height:1.09,bulk:1.12,skin:0xbb7049,hair:0x542f39,hairStyle:'tail',hat:'straw',top:0x778539,
    trim:flax,pants:0x624735,boots:sole,apron:0xa7493d,scarf:0xe49138},
  {id:'nelo',height:1.07,bulk:.92,skin:0xf2bd98,hair:0x85473b,hairStyle:'short',hat:'cap',hatColor:blue,beard:0x83473a,
    top:blue,trim:0xf4bc53,pants:0x363b58,boots:sole,coat:blue,bandolier:0xb67335,gloves:flax},
  {id:'lin',height:1.01,bulk:1,skin:0xf2c5a1,hair:0x382535,hairStyle:'bun',top:wine,trim:0xffb35c,
    pants:0x492d52,coat:0xb7485f,scarf:teal,boots:0x4e3631},
  {id:'mal',height:1.1,bulk:1.2,skin:0x9c593e,hair:0x4a3242,hairStyle:'tuft',hat:'bandana',hatColor:0xff9d49,
    top:teal,trim:flax,pants:0x384364,boots:sole,apron:flax,belly:.27},
  // Customers in the square. On each visit one of these neighbours
  // brings something the next trade needs.
  {id:'pipit',height:.89,skin:0xf2af89,hair:0x8e3930,hairStyle:'bun',hat:'bandana',hatColor:0xf1a633,
    top:0xe0a437,trim:flax,apron:0x225f73,pants:blue,boots:sole},
  {id:'arde',height:1.12,bulk:1.27,skin:0x925235,hair:0x341f29,hairStyle:'bald',beard:0x382534,
    top:0xbb5433,trim:flax,pants:0x425057,boots:sole,belly:.54,bandolier:sole},
  {id:'vivi',height:.98,bulk:.87,skin:0xc18258,hair:0x32273c,hairStyle:'tail',hat:'aviator',hatColor:0x6f3943,
    top:0x2b9b9f,trim:flax,pants:0x433d67,boots:0x7b4733,scarf:0xeb6841,goggles:true},
  {id:'ellis',height:1.02,bulk:.9,skin:0xffc798,hair:0xffce6c,hairStyle:'short',hat:'cap',hatColor:0x718b58,
    top:0x6b8958,trim:flax,pants:0x5b4a6a,boots:sole,coat:0x52673d,scarf:0x6d3258},
  // Two siblings and two of the kitchen crew.
  {id:'teg',height:.78,skin:0xbb7049,hair:0x71342b,hairStyle:'tuft',top:0xe89b33,trim:flax,pants:wine,
    boots:sole,scarf:teal},
  {id:'nima',height:.81,skin:0xc17b54,hair:0x53292e,hairStyle:'tail',hat:'cap',hatColor:wine,
    top:teal,trim:flax,pants:0x35425e,boots:sole,scarf:0xec7447},
  {id:'adit',height:1.06,bulk:1.1,skin:0xb67349,hair:0x3b2835,hairStyle:'bun',top:0x8d4b82,trim:flax,
    pants:0x403451,boots:sole,apron:0xe39e40,gloves:0xb96b3b},
  {id:'cress',height:.94,bulk:1.15,skin:0xf1b588,hair:0xe7d5c9,hairStyle:'short',hat:'bandana',hatColor:0xd63f37,
    top:0xebcc88,trim:0x8b3742,pants:teal,boots:sole,apron:0xf9e3b3,belly:.36},
];
