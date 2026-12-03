// מצייר איור תלת־ממדי לכל מאמר ומחזיר אותו כתמונה. רץ בזמן הבנייה בלבד (tools/make-covers.cjs).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COVERS, C } from '../src/models.js';

const PALETTES = { blue: ['#d6e6ff', '#f6f9ff', '#a9c8ff'], warm: ['#ffecc0', '#fffaf0', '#ffd66e'], mint: ['#d2f1e3', '#f5fbf8', '#9fdcc0'], peach: ['#ffdfd0', '#fff7f2', '#ffb896'], lilac: ['#e2deff', '#f8f7ff', '#bcb2ff'] };
window.coverIds = Object.keys(COVERS);
window.renderCover = (id, paletteName) => {
  const W = 1200, Hh = 600, SS = 2;
  const glc = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W * SS, Hh * SS, false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.7;
  const cam = new THREE.PerspectiveCamera(25, W / Hh, 0.1, 100); cam.position.set(3.0, 3.0, 8.4); cam.lookAt(0, 1.16, 0);
  const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-3.5, 6.5, 4.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 }); key.shadow.radius = 9; key.shadow.bias = -0.0004; scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.7); fill.position.set(4, 2, 2); scene.add(fill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const obj = COVERS[id](); obj.rotation.y = -0.42;
  let b = new THREE.Box3().setFromObject(obj); const size = b.getSize(new THREE.Vector3());
  obj.scale.multiplyScalar(2.85 / Math.max(size.y, size.x * 0.7, size.z * 0.7));
  b = new THREE.Box3().setFromObject(obj); const c = b.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b.min.y;
  obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = !m.material.transparent; } });
  scene.add(obj);
  // כדורים קטנים שמרחפים ברקע ונותנים עומק
  const pal = PALETTES[paletteName] || PALETTES.blue;
  [[-3.5, 2.3, -1.5, 0.2, C.sun], [3.5, 0.26, -0.4, 0.26, pal[2]], [-3.0, 0.14, 1.5, 0.14, C.paper], [3.2, 2.6, -2, 0.13, C.orange]].forEach(([x, y, z, r, col]) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4, clearcoat: 0.5 })); s.position.set(x, y, z); s.castShadow = true; scene.add(s);
  });
  renderer.render(scene, cam);

  const out = document.createElement('canvas'); out.width = W; out.height = Hh; const g = out.getContext('2d');
  const lg = g.createLinearGradient(0, 0, W, Hh); lg.addColorStop(0, pal[0]); lg.addColorStop(1, pal[1]); g.fillStyle = lg; g.fillRect(0, 0, W, Hh);
  const blob = (x, y, r, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, pal[2]); rg.addColorStop(1, pal[2] + '00'); g.globalAlpha = a; g.fillStyle = rg; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1; };
  blob(W * 0.5, Hh * 0.55, 420, 0.55); blob(W * 0.08, Hh * 0.1, 300, 0.4); blob(W * 0.95, Hh * 0.95, 320, 0.35);
  g.imageSmoothingQuality = 'high'; g.drawImage(glc, 0, 0, W, Hh);
  renderer.dispose();
  return out.toDataURL('image/webp', 0.9);
};
