import { DoubleSide, Group, Mesh, type BufferGeometry, type Object3D } from 'three';
import type { BoardFitting, BoardPatch } from '../../game/data/journey';
import { LAYER_SHADOW } from '../../render/engine';
import { makePropMaterial } from '../../render/materials';
import type { MeshBuilder } from '../../util/meshBuilder';
import { makeDeck } from './deck';
import { fittings, pennants } from './fins';
import { mountKeel, turbine } from './keel';
import { BOARD_STYLES, boardProfile, type BoardStyle } from './profile';
export { BOARD_STYLES, type BoardStyle } from './profile';

/** Only a geometry per cut of cloth and style, never one per rider.
 * A private pose for the windmill keeps a passing courier independent. */
const parts=new WeakMap<BoardStyle,Map<string,BufferGeometry>>();
const mills=new WeakMap<Object3D,Mesh>();
let shared:ReturnType<typeof makePropMaterial>|undefined;
export function makeBoard(style:BoardStyle=BOARD_STYLES.board_plank,patch:BoardPatch|null=null,fit:BoardFitting|null=null){
  const g=new Group();
  let geos=parts.get(style);
  if(!geos){geos=new Map();parts.set(style,geos)}
  const p=boardProfile(style);
  g.name='Tam • '+p.hull;
  function add(key:string,bake:()=>MeshBuilder){
    let geo=geos!.get(key);
    if(!geo){
      geo=bake().build();
      geos!.set(key,geo);
    }
    const mesh=new Mesh(geo,shared??=makePropMaterial({side:DoubleSide}));
    mesh.name=key;
    mesh.layers.enable(LAYER_SHADOW);
    g.add(mesh);
    return mesh;
  }
  add('Hull',()=>{const b=makeDeck(p);mountKeel(b,p);return b});
  add('Cloth • '+(patch??'original'),()=>pennants(p,patch));
  if(fit)add('Fitting • '+fit,()=>fittings(p,fit));
  const wheel=add('Windglass',()=>turbine(p));
  wheel.position.set(0,-.106,-.826);
  mills.set(g,wheel);
  return g;
}

export function turnBoard(board:Object3D,dt:number,speed:number,boosting=false){
  const wheel=mills.get(board);
  if(!wheel)return;
  wheel.rotation.z=(wheel.rotation.z+dt*(1.3+8*speed+(boosting?9:0)))%(2*Math.PI);
  const size=boosting?1.17:1;
  wheel.scale.setScalar(size+(wheel.scale.x-size)*Math.exp(-dt*12));
}
