// Entry for the vendored Three.js bundle (see tools/vendor-three.mjs).
// Only what src/walk3d.js uses, so the bundle stays small. Exposed as window.FPSThree.
export {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Fog, Vector2, Vector3, Box3, Euler, Quaternion, Clock, Raycaster,
  BoxGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, EdgesGeometry, CylinderGeometry,
  Mesh, Group, LineSegments, InstancedMesh, Object3D, Matrix4,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, LineBasicMaterial,
  HemisphereLight, DirectionalLight, AmbientLight,
  PCFSoftShadowMap, SRGBColorSpace, ACESFilmicToneMapping, DoubleSide, MathUtils, REVISION
} from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
export { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
