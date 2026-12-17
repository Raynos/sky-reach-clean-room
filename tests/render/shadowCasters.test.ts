import { BoxGeometry, Group, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ShadowCasters } from '../../src/render/shadowCasters';

const layer = 1;

function setup() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.25, 150);
  camera.position.y = 2;
  camera.updateMatrixWorld();
  const light = new Vector3(1, 0.2, 0.12).normalize();
  const casters = new ShadowCasters(layer);
  const geometry = new BoxGeometry(0.5, 0.5, 0.5);
  geometry.computeBoundingBox();
  function caster(x: number, y: number, z: number) {
    const mesh = new Mesh(geometry);
    mesh.position.set(x, y, z);
    mesh.layers.enable(layer);
    scene.add(mesh);
    return mesh;
  }
  const inShadowPass = (mesh: Mesh) => mesh.layers.isEnabled(layer);
  function sweep(padding = 0) {
    scene.updateMatrixWorld();
    casters.filter(scene, camera, light, padding);
  }
  return { caster, casters, inShadowPass, light, scene, sweep };
}

describe('directional shadow submissions', () => {
  it('keeps an offscreen caster that can reach the view from the direction of the light', () => {
    const { caster, casters, inShadowPass, light, sweep } = setup();
    const casterAt = new Vector3(0, 2, -10).addScaledVector(light, 15);
    const upstream = caster(casterAt.x, casterAt.y, casterAt.z);
    const downstream = caster(-15, 2, -10);
    const visible = caster(0, 2, -10);
    sweep();
    expect(inShadowPass(upstream)).toBe(true);
    expect(inShadowPass(downstream)).toBe(false);
    expect(inShadowPass(visible)).toBe(true);
    expect(downstream.layers.isEnabled(0)).toBe(true);
    casters.restore();
    expect(inShadowPass(downstream)).toBe(true);
  });

  it('keeps filter padding and checks the actual pose of a rigid moving caster', () => {
    const { caster, casters, inShadowPass, scene, sweep } = setup();
    const edge = caster(-5.65, 2, -10);
    const animated = caster(-15, 2, -10);
    animated.geometry = animated.geometry.clone();
    animated.geometry.attributes.position.needsUpdate = true;
    const anchor = new Group();
    const cargo = caster(0, 0, 0);
    anchor.add(cargo);
    scene.add(anchor);
    anchor.position.set(-15, 2, -10);
    sweep();
    expect(inShadowPass(edge)).toBe(false);
    expect(inShadowPass(cargo)).toBe(false);
    expect(inShadowPass(animated)).toBe(true);
    casters.restore();

    anchor.position.set(0, 2, -10);
    sweep(1.5);
    expect(inShadowPass(edge)).toBe(true);
    expect(inShadowPass(cargo)).toBe(true);
    casters.restore();
  });
});
