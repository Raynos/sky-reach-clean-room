import { Frustum, Matrix4, Plane, Vector3, type Camera, type Mesh, type Object3D, type Scene } from 'three';

const FRUSTUM_EDGES = [
  [0, 1], [0, 2], [1, 3], [2, 3], [4, 5], [4, 6], [5, 7], [6, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
] as const;

/** Limits shadow submissions to objects that can shade the current view. */
export class ShadowCasters {
  private readonly hidden: Mesh[] = [];
  private readonly projection = new Matrix4();
  private readonly frustum = new Frustum();
  private readonly corners = Array.from({ length: 8 }, () => new Vector3());
  private readonly edgePlanes = FRUSTUM_EDGES.map(() => new Plane());
  private readonly planes: Plane[] = [];
  private readonly normal = new Vector3();
  private readonly shadowMask: number;
  private padding = 0;

  constructor(layer: number) {
    this.shadowMask = 1 << layer;
  }

  filter(scene: Scene, camera: Camera, sun: Vector3, padding: number): void {
    this.padding = padding;
    this.extrude(camera, sun);
    scene.traverseVisible(this.check);
  }

  restore(): void {
    for (const mesh of this.hidden) mesh.layers.mask |= this.shadowMask;
    this.hidden.length = 0;
  }

  private extrude(camera: Camera, sun: Vector3): void {
    const { corners, planes, frustum, projection, edgePlanes, normal } = this;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    planes.length = 0;
    // Extend the visible receiver volume toward the sun. Retain the faces
    // where going toward the sun can only keep a point inside the plane.
    for (const plane of frustum.planes) {
      if (plane.normal.dot(sun) >= 0) planes.push(plane);
    }

    for (let i = 0; i < 8; i++) {
      corners[i].set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).unproject(camera);
    }
    // A plane through a silhouette edge, parallel to the light, is also
    // a support plane of the extruded volume.
    for (let i = 0; i < FRUSTUM_EDGES.length; i++) {
      const [a, b] = FRUSTUM_EDGES[i];
      normal.subVectors(corners[b], corners[a]).cross(sun);
      if (normal.lengthSq() < 1e-8) continue;
      const plane = edgePlanes[i];
      plane.setFromNormalAndCoplanarPoint(normal.normalize(), corners[a]);
      let front = false, back = false;
      for (const corner of corners) {
        const distance = plane.distanceToPoint(corner);
        if (distance > 0.0001) front = true;
        else if (distance < -0.0001) back = true;
        if (front && back) break;
      }
      if (front && back) continue;
      if (back) plane.negate();
      planes.push(plane);
    }
  }

  private readonly check = (object: Object3D): void => {
    const mesh = object as Mesh;
    if (!(mesh.layers.mask & this.shadowMask) || !mesh.isMesh || !mesh.frustumCulled ||
        'skeleton' in mesh || 'instanceMatrix' in mesh) return;
    const { boundingBox, boundingSphere, attributes } = mesh.geometry;
    const position = attributes.position;
    // The depth pass skins and instances vertices. Keep live silhouettes
    // whose bound is controlled by an animator or an instance transform.
    if ((!boundingBox && !boundingSphere) || !position || !('version' in position) ||
        position.version > 0 || 'isInstancedBufferGeometry' in mesh.geometry) return;
    const matrix = mesh.matrixWorld.elements;
    for (const plane of this.planes) {
      const { x, y, z } = plane.normal;
      const base = plane.constant + x * matrix[12] + y * matrix[13] + z * matrix[14];
      // Evaluate the plane in the mesh's local frame to use its original
      // box, including on a turning deck or when the geometry is very flat.
      const a = x * matrix[0] + y * matrix[1] + z * matrix[2];
      const b = x * matrix[4] + y * matrix[5] + z * matrix[6];
      const c = x * matrix[8] + y * matrix[9] + z * matrix[10];
      let reach: number;
      if (boundingBox) {
        const { min, max } = boundingBox;
        reach = a * (a >= 0 ? max.x : min.x) + b * (b >= 0 ? max.y : min.y) + c * (c >= 0 ? max.z : min.z);
      } else {
        const { center, radius } = boundingSphere!;
        reach = a * center.x + b * center.y + c * center.z + radius * Math.hypot(a, b, c);
      }
      if (base + reach >= -this.padding) continue;
      mesh.layers.mask &= ~this.shadowMask;
      this.hidden.push(mesh);
      break;
    }
  };
}
