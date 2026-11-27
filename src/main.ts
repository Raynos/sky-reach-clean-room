import { Vector3 } from 'three';
import { Engine, QUALITY } from './render/engine';
import { Sky } from './render/sky';
import { World } from './world/world';
import { ZONE } from './world/layout';
import { shared } from './render/shared';

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const coarse = matchMedia('(pointer: coarse)').matches;
const engine = new Engine(canvas, coarse ? QUALITY.mid : QUALITY.high);
const sky = new Sky(engine.scene, { cloudY: ZONE.cloudY });
const t0 = performance.now();
const world = new World(engine.scene, { grassDensity: engine.quality.grassDensity });
world.dress();
console.log(`world built in ${(performance.now() - t0).toFixed(0)}ms, islands=${world.islands.length}, rocks=${world.layout.rocks.length}`);

// temporary debug camera
const cam = { pos: new Vector3(-236, 256, 2), yaw: 0, pitch: -0.06 };
const dbg = {
  engine,
  world,
  cam,
  look(x: number, y: number, z: number, yawDeg: number, pitchDeg: number) {
    cam.pos.set(x, y, z);
    cam.yaw = (yawDeg * Math.PI) / 180;
    cam.pitch = (pitchDeg * Math.PI) / 180;
  },
  stats() {
    const i = engine.renderer.info;
    return { calls: i.render.calls, tris: i.render.triangles, w: engine.pixelW, h: engine.pixelH, fps: Math.round(fps) };
  },
};
(window as any).__dbg = dbg;

let last = performance.now();
let fps = 60;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
  engine.resize();
  // yaw 0 looks east (+x), toward the sun
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  engine.camera.position.copy(cam.pos);
  engine.camera.lookAt(cam.pos.x + cy * cp, cam.pos.y + sp, cam.pos.z + sy * cp);
  engine.shadowFocus.copy(cam.pos).add(new Vector3(cy * 30, -4, sy * 30));
  sky.update(engine.camera.position);
  world.update(engine.camera.position);
  shared.uPlayerPos.value.copy(cam.pos);
  engine.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
