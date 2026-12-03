// סצנת התלת־מימד של הדף הראשי: קסדת בטיחות, סרט אזהרה, קונוס, שלט ומגן.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildHelmet, buildCone, buildWarningSign, buildShield } from './models.js';

const YELLOW = 0xffc61a;
const INK = 0x14181f;
const ORANGE = 0xff6a13;
const BLUE = 0x0b5cad;

function hazardTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffc61a'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#14181f';
  for (let x = -64; x < 576; x += 64) {
    g.beginPath();
    g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0);
    g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(6, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function initHero3D(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // מעבד גרפי תוכנתי (בלי האצת חומרה) מקבל תמונה סטטית במקום אנימציה רציפה
  let softwareGpu = false;
  try {
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    softwareGpu = /swiftshader|llvmpipe|software|basic render/i.test(dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '');
  } catch (e) {}
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0.55, 7.9);
  camera.lookAt(0, 0.1, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd76a, 0.9);
  rim.position.set(-4, 1.5, -3);
  scene.add(rim);

  const rig = new THREE.Group();      // מגיב לעכבר ולגלילה
  scene.add(rig);
  const helmetSpin = new THREE.Group(); // מגיב לגרירה
  rig.add(helmetSpin);

  const helmet = buildHelmet();
  helmet.scale.setScalar(1.38);
  helmet.rotation.set(0.2, -0.6, 0.06);
  helmetSpin.add(helmet);

  // טבעת סרט אזהרה
  const tapeTex = hazardTexture();
  const tape = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.0, 0.18, 96, 1, true),
    new THREE.MeshStandardMaterial({ map: tapeTex, side: THREE.DoubleSide, roughness: 0.5 })
  );
  tape.rotation.set(0.42, 0, -0.2);
  tape.position.y = -0.1;
  rig.add(tape);

  // עצמים מרחפים סביב הקסדה
  const orbiters = [
    { obj: buildCone(), r: 1.95, speed: 0.22, phase: 0.4, y: -0.9, scale: 0.95, spin: 0.5 },
    { obj: buildWarningSign(), r: 1.95, speed: 0.22, phase: 0.4 + (Math.PI * 2) / 3, y: 1.0, scale: 0.9, spin: 0.9 },
    { obj: buildShield(), r: 1.95, speed: 0.22, phase: 0.4 + (Math.PI * 4) / 3, y: 0.15, scale: 0.92, spin: 0.8 },
  ];
  orbiters.forEach((o) => { o.obj.scale.setScalar(o.scale); rig.add(o.obj); });

  // צל רך מתחת
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const sg = shadowCanvas.getContext('2d');
  const grad = sg.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.38)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = grad; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.9;
  scene.add(shadow);

  // מצב
  const state = { px: 0, py: 0, dragging: false, lastX: 0, lastY: 0, velY: 0, velX: 0, spinY: 0, spinX: 0, visible: true, still: false, low: false, scroll: 0 };
  const paused = () => state.still || state.low;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // במסך צר מרחיקים מעט את המצלמה כדי שהכול ייכנס
    camera.position.z = camera.aspect < 1 ? 7.9 / Math.max(camera.aspect, 0.62) * 0.9 : 7.9;
    camera.updateProjectionMatrix();
    if (paused()) renderFrame(performance.now());
  }

  const hero = canvas.closest('[data-hero]') || canvas;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    state.px = ((e.clientX - r.left) / r.width) * 2 - 1;
    state.py = ((e.clientY - r.top) / r.height) * 2 - 1;
  });

  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true; state.lastX = e.clientX; state.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX, dy = e.clientY - state.lastY;
    state.lastX = e.clientX; state.lastY = e.clientY;
    state.velY = dx * 0.012; state.velX = dy * 0.008;
    state.spinY += state.velY; state.spinX += state.velX;
    state.spinX = Math.max(-0.7, Math.min(0.7, state.spinX));
    if (paused()) renderFrame(performance.now());
  });
  const endDrag = () => { state.dragging = false; canvas.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { state.spinY -= 0.25; e.preventDefault(); }
    if (e.key === 'ArrowRight') { state.spinY += 0.25; e.preventDefault(); }
    if (paused()) renderFrame(performance.now());
  });

  window.addEventListener('scroll', () => {
    const r = hero.getBoundingClientRect();
    state.scroll = Math.max(0, Math.min(1, -r.top / Math.max(r.height, 1)));
  }, { passive: true });

  let rx = 0, ry = 0, t0 = performance.now(), elapsed = 0;

  function renderFrame(now) {
    const dt = Math.min((now - t0) / 1000, 0.05); t0 = now;
    if (!paused()) elapsed += dt;
    const t = elapsed;

    // הקלה לעבר מיקום העכבר
    rx += (state.py * 0.16 - rx) * 0.06;
    ry += (state.px * 0.3 - ry) * 0.06;
    rig.rotation.x = rx + state.scroll * 0.5;
    rig.rotation.y = ry;
    rig.position.y = Math.sin(t * 0.9) * 0.07 - state.scroll * 0.6;

    // אינרציה של גרירה
    if (!state.dragging) {
      state.spinY += state.velY; state.velY *= 0.94;
      state.spinX += state.velX; state.velX *= 0.9;
      state.spinX *= 0.97;
      if (!paused()) state.spinY += dt * 0.28;
    }
    helmetSpin.rotation.y = state.spinY;
    helmetSpin.rotation.x = state.spinX;

    tapeTex.offset.x = t * 0.03;
    tape.rotation.y = t * 0.12;

    orbiters.forEach((o) => {
      const a = t * o.speed + o.phase;
      o.obj.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.8 + o.phase) * 0.14, Math.sin(a) * o.r * 0.7);
      o.obj.rotation.y = t * o.spin + o.phase;
      o.obj.rotation.z = Math.sin(t * 0.6 + o.phase) * 0.18;
    });

    renderer.render(scene, camera);
  }

  // התאמה למכשירים חלשים: רק אחרי חימום, ורק אם האיטיות נמשכת, מורידים רזולוציה. האנימציה עצמה לא נעצרת.
  let raf = 0, lastFrame = 0, frames = 0, slowSum = 0, slowWindows = 0, lowered = false;
  const startedAt = performance.now();
  function loop(now) {
    raf = 0;
    if (!state.visible || paused()) { lastFrame = 0; return; }
    if (lastFrame && !lowered && now - startedAt > 4000) {
      frames += 1; slowSum += Math.min(now - lastFrame, 250);
      if (frames === 40) {
        slowWindows = slowSum / 40 > 50 ? slowWindows + 1 : 0;
        if (slowWindows >= 3) { lowered = true; renderer.setPixelRatio(1); resize(); }
        frames = 0; slowSum = 0;
      }
    }
    lastFrame = now;
    renderFrame(now);
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf && state.visible && !paused()) { t0 = performance.now(); raf = requestAnimationFrame(loop); } }

  new IntersectionObserver((entries) => {
    state.visible = entries[0].isIntersecting;
    start();
  }, { threshold: 0.02 }).observe(canvas);
  document.addEventListener('visibilitychange', () => { state.visible = !document.hidden; start(); });
  new ResizeObserver(resize).observe(canvas);

  function setStill(v) {
    state.still = v;
    if (v) renderFrame(performance.now()); else start();
  }

  state.low = softwareGpu;
  resize();
  renderFrame(performance.now());
  canvas.classList.add('is-ready');
  start();
  return { setStill };
}

// הפעלה אוטומטית
(function boot() {
  const canvas = document.querySelector('[data-hero-canvas]');
  if (!canvas) return;
  const api = initHero3D(canvas);
  if (!api) { document.documentElement.classList.add('no-webgl'); return; }
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => api.setStill(mq.matches || document.documentElement.classList.contains('a11y-still'));
  mq.addEventListener('change', sync);
  window.addEventListener('a11y:change', sync);
  sync();
})();
