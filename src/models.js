// מודלים תלת־ממדיים שנבנים מצורות פשוטות. משמשים את ההדמיה בדף הבית ואת איורי הבלוג.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const YELLOW = 0xffc61a;
const INK = 0x14181f;
const ORANGE = 0xff6a13;
const BLUE = 0x0b5cad;

export function buildHelmet(shell = 0xffb800) {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: shell, roughness: 0.38, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.3,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x232a34, roughness: 0.8 });

  // כיפת הקסדה
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 40, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
  dome.scale.set(1, 0.86, 1.16);
  g.add(dome);

  // פנים הקסדה (נראה מלמטה)
  const inner = new THREE.Mesh(
    new THREE.SphereGeometry(0.96, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2b323d, roughness: 0.9, side: THREE.BackSide })
  );
  inner.scale.set(1, 0.84, 1.16);
  g.add(inner);

  // צלעות חיזוק לאורך הקסדה
  [[0, 0.06, 1.0], [0.36, 0.04, 0.94], [-0.36, 0.04, 0.94]].forEach(([x, tube, r]) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 64, Math.PI), shellMat);
    rib.rotation.y = Math.PI / 2;
    rib.scale.set(1.16, 0.86 * (x === 0 ? 1 : 0.985), 1);
    rib.position.x = x;
    g.add(rib);
  });

  // שוליים ומצחייה
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.13, 0.075, 72), shellMat);
  brim.scale.set(1, 1, 1.17);
  brim.position.y = 0.02;
  g.add(brim);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.93, 0.07, 64), shellMat);
  visor.scale.set(1, 1, 0.9);
  visor.position.set(0, 0.015, 0.62);
  g.add(visor);

  // רצועת ראש פנימית
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 10, 64), darkMat);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1, 1.14, 1);
  band.position.y = -0.03;
  g.add(band);

  return g;
}

export function buildCone() {
  const g = new THREE.Group();
  const orange = new THREE.MeshPhysicalMaterial({ color: ORANGE, roughness: 0.45, clearcoat: 0.3 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.27, 0.8, 40), orange);
  body.position.y = 0.44;
  g.add(body);
  // פסים מחזירי אור: רדיוס הקונוס בגובה y הוא 0.27 - 0.275*y
  [[0.34, 0.12], [0.58, 0.09]].forEach(([y, h]) => {
    const rTop = 0.27 - 0.275 * (y + h / 2 - 0.04) + 0.006;
    const rBot = 0.27 - 0.275 * (y - h / 2 - 0.04) + 0.006;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 40), white);
    s.position.y = y;
    g.add(s);
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.72), new THREE.MeshStandardMaterial({ color: 0x1c2129, roughness: 0.7 }));
  base.position.y = 0.03;
  g.add(base);
  return g;
}

export function buildWarningSign() {
  const g = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5 });
  const yellow = new THREE.MeshPhysicalMaterial({ color: YELLOW, roughness: 0.35, clearcoat: 0.5 });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 3, 1, false, Math.PI), black);
  back.rotation.x = Math.PI / 2;
  g.add(back);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 3, 1, false, Math.PI), yellow);
  front.rotation.x = Math.PI / 2;
  front.position.set(0, 0.005, 0);
  g.add(front);
  [1, -1].forEach((side) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.02), black);
    bar.position.set(0, -0.02, 0.04 * side);
    g.add(bar);
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 20), black);
    dot.rotation.x = Math.PI / 2;
    dot.position.set(0, -0.2, 0.04 * side);
    g.add(dot);
  });
  return g;
}

export function buildShield(color = BLUE, mark = 0xffffff) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0.5);
  s.bezierCurveTo(0.2, 0.42, 0.34, 0.4, 0.42, 0.36);
  s.bezierCurveTo(0.44, 0.02, 0.3, -0.32, 0, -0.5);
  s.bezierCurveTo(-0.3, -0.32, -0.44, 0.02, -0.42, 0.36);
  s.bezierCurveTo(-0.34, 0.4, -0.2, 0.42, 0, 0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 24 });
  geo.center();
  g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6 })));
  const white = new THREE.MeshStandardMaterial({ color: mark, roughness: 0.35 });
  [1, -1].forEach((side) => {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.2, 0.02), white);
    a.position.set(-0.11, -0.06, 0.075 * side);
    a.rotation.z = Math.PI / 4;
    g.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.38, 0.02), white);
    b.position.set(0.075, 0.015, 0.075 * side);
    b.rotation.z = -Math.PI / 4.6;
    g.add(b);
  });
  return g;
}


/* ---------- אבני בניין לאיורים ---------- */
export const C = { sun: 0xffc533, orange: 0xff7a1a, white: 0xf6f8fc, navy: 0x1b2c47, ink: 0x14181f, blue: 0x2f6fd6, sky: 0x8fb8f2, green: 0x22a06b, red: 0xe5484d, grey: 0xa3afc0, steel: 0x8a96a8, wood: 0xd9a05b, skin: 0xf2c9a5, paper: 0xffffff, line: 0xc9d3e0 };
const clay = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.45, ...o });
const metal = { metalness: 0.75, roughness: 0.32, clearcoat: 0 };
const M = (geo, color, o) => new THREE.Mesh(geo, clay(color, o));
const box = (w, h, d, color, r = 0.06, o) => M(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), color, o);
const cyl = (rt, rb, h, color, o, seg = 40) => M(new THREE.CylinderGeometry(rt, rb, h, seg), color, o);
const sph = (r, color, o) => M(new THREE.SphereGeometry(r, 40, 28), color, o);
const cap = (r, len, color, o) => M(new THREE.CapsuleGeometry(r, len, 10, 28), color, o);
const tor = (R, r, color, arc = Math.PI * 2, o) => M(new THREE.TorusGeometry(R, r, 18, 72, arc), color, o);
const put = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
const G = (...xs) => { const g = new THREE.Group(); xs.forEach((x) => g.add(x)); return g; };
const scaled = (m, s) => { m.scale.multiplyScalar(s); return m; };
const H = Math.PI / 2;

function training() {
  const board = G(
    box(2.4, 1.56, 0.1, C.navy, 0.1),
    put(box(2.18, 1.34, 0.06, C.paper, 0.05), 0, 0, 0.04),
    put(box(1.25, 0.11, 0.03, C.blue, 0.05), 0.3, 0.4, 0.08),
    put(box(1.55, 0.09, 0.03, C.line, 0.04), 0.15, 0.14, 0.08),
    put(box(1.0, 0.09, 0.03, C.line, 0.04), 0.42, -0.08, 0.08),
    put(box(1.3, 0.09, 0.03, C.line, 0.04), 0.27, -0.3, 0.08),
    put(cyl(0.26, 0.26, 0.04, C.sun), -0.68, -0.22, 0.08, H),
    put(box(0.07, 0.2, 0.03, C.navy, 0.02), -0.68, -0.19, 0.11),
    put(sph(0.045, C.navy), -0.68, -0.35, 0.1)
  );
  put(board, 0, 1.95, 0, -0.1);
  return G(board,
    put(cyl(0.045, 0.045, 2.3, C.wood), -0.8, 1.05, 0.05, 0, 0, -0.12),
    put(cyl(0.045, 0.045, 2.3, C.wood), 0.8, 1.05, 0.05, 0, 0, 0.12),
    put(cyl(0.045, 0.045, 2.4, C.wood), 0, 1.05, -0.55, 0.42),
    put(box(1.9, 0.09, 0.2, C.wood, 0.04), 0, 1.12, 0.12)
  );
}

function building() {
  const windows = (g, w, h, cols, rows, color, x0, y0, z) => { for (let i = 0; i < cols; i += 1) for (let j = 0; j < rows; j += 1) g.add(put(box(0.17, 0.2, 0.04, color, 0.03), x0 + (i - (cols - 1) / 2) * (w / cols), y0 + j * (h / rows), z)); };
  const g = G(put(box(1.0, 1.9, 1.0, C.white, 0.08), -0.55, 0.95, 0), put(box(0.9, 1.15, 0.9, C.sky, 0.08), 0.5, 0.575, 0.3));
  windows(g, 0.8, 1.6, 2, 4, C.sky, -0.55, 0.32, 0.51);
  windows(g, 0.7, 0.9, 2, 2, C.white, 0.5, 0.36, 0.76);
  g.add(put(box(0.13, 2.9, 0.13, C.sun, 0.03), 1.35, 1.45, -0.45), put(box(2.3, 0.11, 0.11, C.sun, 0.03), 0.5, 2.85, -0.45), put(box(0.34, 0.3, 0.24, C.navy, 0.05), 1.72, 2.76, -0.45),
    put(cyl(0.013, 0.013, 0.75, C.ink), -0.4, 2.44, -0.45), put(box(0.2, 0.16, 0.2, C.orange, 0.04), -0.4, 2.02, -0.45), put(box(0.5, 0.1, 0.5, C.navy, 0.03), 1.35, 0.05, -0.45));
  g.add(put(scaled(buildCone(), 0.75), 1.25, 0, 0.95));
  return g;
}

function ladder() {
  const lad = G(put(box(0.11, 2.9, 0.11, C.sun, 0.04), -0.38, 1.45, 0), put(box(0.11, 2.9, 0.11, C.sun, 0.04), 0.38, 1.45, 0));
  for (let i = 0; i < 7; i += 1) lad.add(put(cyl(0.04, 0.04, 0.76, C.steel, metal), 0, 0.3 + i * 0.4, 0, 0, 0, H));
  put(lad, 0.15, 0, 0.75, -0.3);
  return G(put(box(2.2, 2.5, 0.35, C.white, 0.06), 0, 1.25, -0.4), put(box(2.3, 0.14, 0.5, C.sky, 0.05), 0, 2.57, -0.4), lad,
    put(scaled(buildHelmet(), 0.3), -0.65, 2.66, -0.4, 0, 0.6), put(tor(0.17, 0.04, C.orange), 0.75, 2.2, -0.2, 0, 0.3));
}

function plan() {
  const sheet = G(box(1.6, 2.1, 0.1, C.navy, 0.1), put(box(1.4, 1.84, 0.04, C.paper, 0.04), 0, -0.06, 0.06), put(box(0.66, 0.24, 0.14, C.steel, 0.06, metal), 0, 1.0, 0.08));
  for (let i = 0; i < 4; i += 1) {
    const y = 0.48 - i * 0.37;
    sheet.add(put(cyl(0.1, 0.1, 0.03, i < 3 ? C.green : C.sun), -0.46, y, 0.09, H), put(box(0.74, 0.08, 0.02, C.line, 0.03), 0.14, y + 0.05, 0.09), put(box(0.5, 0.06, 0.02, C.line, 0.03), 0.02, y - 0.08, 0.09));
  }
  put(sheet, -0.15, 1.12, 0, -0.32, 0.12);
  const pencil = G(put(cyl(0.065, 0.065, 1.2, C.sun, undefined, 6), 0, 0, 0), put(cyl(0, 0.065, 0.2, C.wood, undefined, 6), 0, 0.7, 0), put(cyl(0.065, 0.065, 0.14, C.orange), 0, -0.67, 0));
  put(pencil, 0.75, 0.07, 1.05, H, 0, 0.9);
  return G(sheet, pencil);
}

function survey() {
  const sign = G(put(scaled(buildWarningSign(), 1.75), 0, 1.75, 0), put(cyl(0.055, 0.055, 1.3, C.steel, metal), 0, 0.65, -0.03), put(cyl(0.3, 0.34, 0.1, C.navy), 0, 0.05, -0.03));
  const glass = G(tor(0.6, 0.08, C.navy), put(cyl(0.55, 0.55, 0.03, 0xcfe6ff, { transparent: true, opacity: 0.38, roughness: 0.08, clearcoat: 1 }), 0, 0, 0, H), put(cyl(0.075, 0.09, 0.85, C.orange), 0.74, -0.74, 0, 0, 0, Math.PI / 4));
  put(glass, 1.05, 1.0, 0.9, 0, -0.3, 0);
  return G(put(sign, -0.6, 0, -0.2), glass);
}

function folder() {
  return G(
    put(box(2.1, 1.45, 0.12, C.blue, 0.08), 0, 0.75, 0), put(box(0.8, 0.22, 0.12, C.blue, 0.06), -0.6, 1.52, 0),
    put(box(1.9, 1.35, 0.04, C.paper, 0.03), 0.04, 0.86, 0.07, 0, 0, 0.035), put(box(1.9, 1.35, 0.04, 0xeef2f8, 0.03), -0.03, 0.82, 0.11, 0, 0, -0.03),
    put(box(2.1, 1.22, 0.1, 0x4b86e8, 0.08), 0, 0.63, 0.24, 0.14),
    put(scaled(buildShield(C.sun, C.navy), 0.95), 0.6, 0.72, 0.52, 0.14, -0.1)
  );
}

function firstAid() {
  return G(
    put(box(1.95, 1.3, 0.85, C.red, 0.16), 0, 0.65, 0), put(box(1.97, 0.05, 0.87, 0xc23a3e, 0.02), 0, 0.93, 0),
    put(box(0.66, 0.22, 0.06, C.paper, 0.04), 0, 0.52, 0.43), put(box(0.22, 0.66, 0.06, C.paper, 0.04), 0, 0.52, 0.43),
    put(box(0.18, 0.2, 0.08, C.steel, 0.03, metal), -0.6, 0.94, 0.43), put(box(0.18, 0.2, 0.08, C.steel, 0.03, metal), 0.6, 0.94, 0.43),
    put(tor(0.34, 0.055, C.paper, Math.PI), 0, 1.3, 0),
    put(scaled(buildCone(), 0.85), 1.55, 0, 0.45)
  );
}

function ppe() {
  const lens = () => G(tor(0.26, 0.04, C.navy), put(cyl(0.24, 0.24, 0.03, 0xbfe2ff, { transparent: true, opacity: 0.8, roughness: 0.08, clearcoat: 1 }), 0, 0, 0, H));
  const goggles = G(put(lens(), -0.3, 0, 0), put(lens(), 0.3, 0, 0), box(0.16, 0.07, 0.07, C.navy, 0.03), put(box(0.14, 0.09, 0.3, C.orange, 0.04), -0.6, 0, -0.14), put(box(0.14, 0.09, 0.3, C.orange, 0.04), 0.6, 0, -0.14));
  const muff = (x) => G(put(cyl(0.3, 0.3, 0.22, C.orange), x, 0, 0, 0, 0, H), put(cyl(0.24, 0.24, 0.26, C.navy), x, 0, 0, 0, 0, H));
  const muffs = G(muff(-0.42), muff(0.42), put(tor(0.46, 0.045, C.navy, Math.PI), 0, 0.05, 0));
  return G(put(scaled(buildHelmet(), 1.05), -0.45, 0.05, -0.35, 0, 0.55), put(goggles, 0.55, 0.32, 1.0, -0.12, -0.25), put(scaled(muffs, 0.9), 1.25, 0.3, -0.35, 0, 0.5));
}

function people() {
  const person = (body, hat, s = 1) => scaled(G(put(cap(0.3, 0.55, body), 0, 0.6, 0), put(sph(0.25, C.skin), 0, 1.38, 0),
    put(M(new THREE.SphereGeometry(0.28, 36, 18, 0, Math.PI * 2, 0, H), hat), 0, 1.42, 0), put(cyl(0.33, 0.33, 0.04, hat), 0, 1.43, 0.04)), s);
  const bubble = G(box(1.0, 0.56, 0.14, C.paper, 0.24), put(sph(0.055, C.blue), -0.24, 0, 0.08), put(sph(0.055, C.blue), 0, 0, 0.08), put(sph(0.055, C.blue), 0.24, 0, 0.08), put(cyl(0, 0.11, 0.2, C.paper), -0.25, -0.34, 0, 0, 0, Math.PI));
  return G(put(person(C.blue, C.paper), -1.1, 0, 0.3, 0, 0.3), put(person(C.navy, C.sun, 1.14), -0.1, 0, -0.75), put(person(C.orange, C.paper), 1.2, 0, 0.75, 0, -0.3), put(bubble, 0.7, 2.5, -0.75));
}

function hook() {
  const g = G(put(box(0.8, 0.9, 0.46, C.sun, 0.14), 0, 2.2, 0), put(cyl(0.24, 0.24, 0.5, C.navy), 0, 2.26, 0, H), put(cyl(0.08, 0.08, 0.5, C.steel, metal), 0, 1.55, 0));
  g.add(put(tor(0.46, 0.11, C.steel, Math.PI * 1.55, metal), 0.02, 0.92, 0, 0, 0, H - 0.25), put(sph(0.11, C.steel, metal), 0.47, 1.02, 0));
  for (let i = 0; i < 4; i += 1) g.add(put(tor(0.15, 0.045, C.steel, Math.PI * 2, metal), 0, 2.8 + i * 0.25, 0, 0, i % 2 ? H : 0));
  const tag = G(box(0.42, 0.66, 0.04, C.paper, 0.06), put(cyl(0.12, 0.12, 0.03, C.green), 0, -0.08, 0.03, H), put(cyl(0.035, 0.035, 0.05, C.line), 0, 0.24, 0, H));
  g.add(put(tag, 0.78, 1.72, 0.26, 0, -0.2, -0.22), put(cyl(0.012, 0.012, 0.5, C.ink), 0.6, 2.05, 0.24, 0, 0, 0.75));
  return g;
}

function heat() {
  const sun = G(sph(0.62, C.sun, { emissive: 0xff9d00, emissiveIntensity: 0.35 }));
  for (let i = 0; i < 10; i += 1) { const a = (i / 10) * Math.PI * 2; sun.add(put(cap(0.065, 0.2, C.orange), Math.cos(a) * 0.98, Math.sin(a) * 0.98, 0, 0, 0, a - H)); }
  const thermo = G(put(cap(0.13, 1.35, C.paper), 0, 1.15, 0), put(sph(0.24, C.red), 0, 0.3, 0), put(box(0.08, 1.0, 0.04, C.red, 0.03), 0, 0.95, 0.12));
  for (let i = 0; i < 5; i += 1) thermo.add(put(box(0.1, 0.022, 0.02, C.steel, 0.01), 0.12, 0.75 + i * 0.22, 0.1));
  const bottle = G(put(cyl(0.28, 0.28, 0.95, 0x6db7ff, { transparent: true, opacity: 0.78, roughness: 0.1, clearcoat: 1 }), 0, 0.48, 0), put(cyl(0.13, 0.26, 0.2, 0x6db7ff, { transparent: true, opacity: 0.78, roughness: 0.1 }), 0, 1.05, 0), put(cyl(0.15, 0.15, 0.14, C.blue), 0, 1.2, 0), put(box(0.58, 0.3, 0.58, C.paper, 0.28), 0, 0.5, 0));
  return G(put(sun, -0.75, 2.2, -0.3), put(thermo, 0.95, 0, 0), put(bottle, 0, 0, 0.75));
}

function helmetScene() {
  return G(put(scaled(buildHelmet(), 1.25), -0.15, 0.06, 0, 0, 0.5), put(scaled(buildCone(), 0.9), 1.6, 0, 0.7), put(scaled(buildWarningSign(), 0.9), -1.55, 0.48, 0.75, 0, 0.5));
}

function forklift() {
  const g = G(put(box(1.25, 0.72, 0.95, C.orange, 0.14), 0.2, 0.62, 0), put(box(0.55, 0.66, 0.97, C.navy, 0.14), 0.98, 0.58, 0), put(box(0.42, 0.14, 0.5, C.navy, 0.06), 0.35, 1.04, 0), put(box(0.12, 0.5, 0.5, C.navy, 0.05), 0.6, 1.25, 0),
    put(box(1.2, 0.07, 1.0, C.navy, 0.03), 0.25, 1.95, 0), put(box(0.09, 2.3, 0.09, C.steel, 0.02, metal), -0.55, 1.2, 0.32), put(box(0.09, 2.3, 0.09, C.steel, 0.02, metal), -0.55, 1.2, -0.32), put(box(0.09, 0.09, 0.72, C.steel, 0.02, metal), -0.55, 2.3, 0), put(box(0.1, 0.55, 0.78, C.navy, 0.03), -0.64, 0.7, 0),
    put(box(0.95, 0.06, 0.15, C.steel, 0.02, metal), -1.15, 0.34, 0.24), put(box(0.95, 0.06, 0.15, C.steel, 0.02, metal), -1.15, 0.34, -0.24), put(box(0.85, 0.1, 0.85, C.wood, 0.02), -1.15, 0.43, 0), put(box(0.74, 0.62, 0.74, 0xe9c08a, 0.05), -1.15, 0.79, 0), put(box(0.76, 0.08, 0.2, C.navy, 0.02), -1.15, 0.79, 0));
  [[-0.3, 0.3], [0.9, 0.24]].forEach(([x, r]) => [0.52, -0.52].forEach((z) => g.add(put(cyl(r, r, 0.22, C.ink), x, r, z, H), put(cyl(r * 0.45, r * 0.45, 0.24, C.sun), x, r, z, H))));
  [[-0.3, 0.42], [-0.3, -0.42], [0.78, 0.42], [0.78, -0.42]].forEach(([x, z]) => g.add(put(box(0.07, 1.0, 0.07, C.navy, 0.02), x, 1.45, z)));
  return g;
}

function barrel() {
  const drum = G(put(cyl(0.6, 0.6, 1.6, C.blue), 0, 0.8, 0), put(cyl(0.56, 0.56, 0.06, 0x1f56b3), 0, 1.61, 0), put(cyl(0.09, 0.09, 0.08, C.sun), 0.25, 1.67, 0.1));
  [0.38, 0.8, 1.22].forEach((y) => drum.add(put(tor(0.61, 0.035, 0x1f56b3), 0, y, 0, H)));
  drum.add(put(box(0.56, 0.56, 0.04, C.orange, 0.05), 0, 0.82, 0.61, 0, 0, Math.PI / 4), put(box(0.07, 0.22, 0.03, C.ink, 0.02), 0, 0.87, 0.64), put(sph(0.045, C.ink), 0, 0.69, 0.64));
  const can = G(put(box(0.7, 0.9, 0.5, C.sun, 0.12), 0, 0.45, 0), put(cyl(0.1, 0.1, 0.12, C.navy), -0.18, 0.95, 0), put(tor(0.16, 0.04, C.navy, Math.PI), 0.12, 0.9, 0), put(box(0.36, 0.36, 0.03, C.red, 0.04), 0, 0.45, 0.26, 0, 0, Math.PI / 4));
  const sheet = G(box(0.8, 1.05, 0.04, C.paper, 0.04), put(box(0.24, 0.24, 0.02, C.red, 0.03), -0.2, 0.3, 0.03, 0, 0, Math.PI / 4), put(box(0.3, 0.06, 0.02, C.line, 0.02), 0.15, 0.34, 0.03), put(box(0.3, 0.06, 0.02, C.line, 0.02), 0.15, 0.22, 0.03));
  for (let i = 0; i < 4; i += 1) sheet.add(put(box(0.6, 0.055, 0.02, C.line, 0.02), 0, 0.02 - i * 0.13, 0.03));
  return G(put(drum, -0.2, 0, -0.2), put(can, 1.05, 0, 0.55, 0, -0.3), put(sheet, -1.25, 0.56, 0.6, -0.3, 0.35));
}

function medkit() {
  const kit = G(put(box(1.8, 1.2, 0.75, C.green, 0.15), 0, 0.6, 0), put(box(1.82, 0.05, 0.77, 0x1b8658, 0.02), 0, 0.87, 0), put(box(0.6, 0.2, 0.06, C.paper, 0.04), 0, 0.48, 0.38), put(box(0.2, 0.6, 0.06, C.paper, 0.04), 0, 0.48, 0.38), put(tor(0.3, 0.05, C.paper, Math.PI), 0, 1.2, 0));
  const roll = G(put(cyl(0.26, 0.26, 0.4, C.paper), 0, 0.26, 0, H), put(cyl(0.09, 0.09, 0.42, C.line), 0, 0.26, 0, H), put(box(0.5, 0.02, 0.4, C.paper, 0.01), 0.3, 0.02, 0));
  const bottle = G(put(cyl(0.2, 0.2, 0.5, 0xffa94d), 0, 0.25, 0), put(cyl(0.21, 0.21, 0.14, C.paper), 0, 0.57, 0), put(box(0.3, 0.2, 0.02, C.paper, 0.02), 0, 0.25, 0.2));
  return G(put(kit, -0.2, 0, -0.2), put(roll, 1.2, 0, 0.7, 0, 0.5), put(bottle, -1.35, 0, 0.6));
}

function earmuffs() {
  const cup = (x) => G(put(cyl(0.5, 0.5, 0.34, C.orange), x, 0, 0, 0, 0, H), put(cyl(0.42, 0.42, 0.42, C.navy), x * 0.93, 0, 0, 0, 0, H));
  const muffs = G(cup(-0.78), cup(0.78), put(tor(0.82, 0.075, C.navy, Math.PI), 0, 0.1, 0), put(box(0.5, 0.12, 0.22, C.orange, 0.05), 0, 0.92, 0));
  const speaker = G(put(box(0.7, 1.0, 0.5, C.navy, 0.1), 0, 0.5, 0), put(cyl(0.24, 0.24, 0.06, C.steel, metal), 0, 0.38, 0.26, H), put(cyl(0.11, 0.11, 0.06, C.steel, metal), 0, 0.78, 0.26, H));
  const waves = G(); [0.35, 0.6, 0.85].forEach((r, i) => waves.add(put(tor(r, 0.04, [C.sun, C.orange, C.red][i], Math.PI / 2), 0, 0, 0, 0, 0, -Math.PI / 4)));
  return G(put(muffs, 0.75, 0.55, 0.2, 0, -0.25), put(speaker, -1.75, 0, -0.1, 0, 0.5), put(waves, -1.25, 0.6, 0.25));
}

function bolt() {
  const sh = new THREE.Shape(); [[0.18, 1.25], [-0.5, 0.02], [-0.06, 0.02], [-0.24, -1.1], [0.55, 0.28], [0.1, 0.28], [0.45, 1.25]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4 }); geo.center();
  const flash = M(geo, C.sun, { emissive: 0xff9d00, emissiveIntensity: 0.2 });
  const plate = G(box(1.0, 1.0, 0.14, C.paper, 0.14), put(cyl(0.3, 0.3, 0.05, 0xe7ecf3), 0, 0, 0.07, H), put(cyl(0.05, 0.05, 0.08, C.navy), -0.12, 0.02, 0.09, H), put(cyl(0.05, 0.05, 0.08, C.navy), 0.12, 0.02, 0.09, H));
  const plug = G(put(box(0.42, 0.42, 0.5, C.navy, 0.12), 0, 0.21, 0), put(cyl(0.035, 0.035, 0.22, C.steel, metal), -0.1, 0.21, 0.34, H), put(cyl(0.035, 0.035, 0.22, C.steel, metal), 0.1, 0.21, 0.34, H), put(tor(0.45, 0.05, C.navy, Math.PI * 0.8), 0, 0.05, -0.65, H, 0, 0.3));
  const rcd = G(put(box(0.55, 0.9, 0.4, C.paper, 0.06), 0, 0.45, 0), put(box(0.16, 0.3, 0.1, C.blue, 0.03), 0, 0.55, 0.22), put(cyl(0.05, 0.05, 0.05, C.sun), 0, 0.22, 0.21, H));
  return G(put(flash, -0.1, 1.3, 0), put(plate, 1.25, 0.62, -0.3, -0.15, -0.3), put(plug, 0.95, 0, 0.85, 0, 2.4), put(rcd, -1.35, 0, 0.25, 0, 0.35));
}

function tank() {
  const g = G(put(cyl(0.85, 0.85, 2.2, C.sky), 0, 1.05, 0, 0, 0, H), put(scaled(sph(0.85, C.sky), 1), -1.1, 1.05, 0), put(sph(0.85, C.sky), 1.1, 1.05, 0));
  g.children[1].scale.set(0.45, 1, 1); g.children[2].scale.set(0.45, 1, 1);
  [-0.7, 0.7].forEach((x) => g.add(put(box(0.2, 0.5, 1.3, C.navy, 0.05), x, 0.25, 0), put(tor(0.86, 0.04, 0x6f9fe6), x, 1.05, 0, 0, H)));
  g.add(put(cyl(0.34, 0.34, 0.3, C.navy), 0.3, 1.95, 0), put(tor(0.34, 0.05, C.sun), 0.3, 2.1, 0, H), put(cyl(0.3, 0.3, 0.04, C.ink), 0.3, 2.1, 0));
  const lad = G(put(box(0.07, 2.3, 0.07, C.sun, 0.02), -0.25, 1.15, 0), put(box(0.07, 2.3, 0.07, C.sun, 0.02), 0.25, 1.15, 0)); for (let i = 0; i < 6; i += 1) lad.add(put(cyl(0.03, 0.03, 0.5, C.steel, metal), 0, 0.3 + i * 0.36, 0, 0, 0, H));
  const meter = G(put(box(0.34, 0.56, 0.16, C.sun, 0.06), 0, 0.28, 0), put(box(0.24, 0.18, 0.02, C.navy, 0.02), 0, 0.38, 0.09), put(cyl(0.04, 0.04, 0.03, C.red), 0, 0.16, 0.09, H));
  return G(g, put(lad, 0.3, 0, 1.05, -0.2), put(meter, -1.55, 0, 0.9, 0, 0.4), put(scaled(buildWarningSign(), 0.8), 1.75, 0.42, 0.9, 0, -0.4));
}

function scaffold() {
  const g = G(); const pole = (x, z) => g.add(put(cyl(0.045, 0.045, 3.0, C.steel, metal), x, 1.5, z), put(cyl(0.12, 0.12, 0.05, C.navy), x, 0.025, z));
  [[-0.9, 0.4], [0.9, 0.4], [-0.9, -0.4], [0.9, -0.4]].forEach(([x, z]) => pole(x, z));
  [1.0, 2.0].forEach((y) => { g.add(put(box(1.95, 0.08, 0.86, C.wood, 0.02), 0, y, 0), put(box(1.95, 0.16, 0.03, C.sun, 0.01), 0, y + 0.12, 0.42)); [0.4, -0.4].forEach((z) => g.add(put(cyl(0.035, 0.035, 1.8, C.steel, metal), 0, y - 0.07, z, 0, 0, H))); });
  [0.4, -0.4].forEach((z) => g.add(put(cyl(0.035, 0.035, 1.8, C.sun), 0, 2.95, z, 0, 0, H), put(cyl(0.03, 0.03, 1.8, C.sun), 0, 2.5, z, 0, 0, H)));
  [-0.9, 0.9].forEach((x) => g.add(put(cyl(0.03, 0.03, 0.8, C.sun), x, 2.95, 0, H), put(cyl(0.03, 0.03, 0.8, C.steel, metal), x, 0.93, 0, H)));
  g.add(put(cyl(0.03, 0.03, 2.1, C.steel, metal), 0, 0.5, -0.4, 0, 0, 1.08), put(scaled(buildHelmet(), 0.26), 0.45, 2.06, 0, 0, 0.5), put(scaled(buildCone(), 0.7), 1.5, 0, 0.8));
  return g;
}

function gavel() {
  const WD = 0x9b6a35, WD2 = 0x7d5226;
  const mallet = G(put(cyl(0.27, 0.27, 0.9, WD), 0, 0, 0, 0, 0, H), put(tor(0.275, 0.03, C.sun), -0.3, 0, 0, 0, H), put(tor(0.275, 0.03, C.sun), 0.3, 0, 0, 0, H), put(cyl(0.055, 0.065, 1.5, WD2), 0, -0.8, 0));
  put(mallet, 0.1, 1.05, 0.1, 0.25, 0.3, -0.75);
  const doc = G(box(0.9, 1.2, 0.04, C.paper, 0.04), put(cyl(0.16, 0.16, 0.03, C.red), 0.2, -0.35, 0.03, H)); for (let i = 0; i < 4; i += 1) doc.add(put(box(0.62, 0.055, 0.02, C.line, 0.02), 0, 0.38 - i * 0.15, 0.03));
  return G(put(cyl(0.6, 0.66, 0.2, WD2), -0.55, 0.1, 0.1), put(cyl(0.5, 0.5, 0.04, WD), -0.55, 0.22, 0.1), mallet, put(scaled(buildHelmet(), 0.62), 1.35, 0.03, 0.55, 0, -0.5), put(doc, -1.5, 0.64, -0.5, -0.25, 0.4));
}

function medical() {
  const mon = G(put(box(1.6, 1.1, 0.22, C.navy, 0.12), 0, 1.05, 0), put(box(1.4, 0.9, 0.04, 0x25405f, 0.06), 0, 1.05, 0.11), put(box(0.3, 0.45, 0.16, C.navy, 0.04), 0, 0.3, 0), put(box(0.8, 0.08, 0.4, C.navy, 0.04), 0, 0.04, 0));
  [[-0.55, 0, 0.3, 0], [-0.33, 0.12, 0.3, 0.9], [-0.15, -0.02, 0.42, -1.05], [0.05, 0.06, 0.34, 1.1], [0.22, 0, 0.16, -0.9], [0.45, -0.07, 0.34, 0]].forEach(([x, y, w, rz]) => mon.add(put(box(w, 0.05, 0.03, C.sun, 0.02), x, 1.05 + y, 0.14, 0, 0, rz)));
  const cross = G(box(0.9, 0.3, 0.3, C.green, 0.08), box(0.3, 0.9, 0.3, C.green, 0.08));
  const rack = G(put(box(1.0, 0.12, 0.36, C.paper, 0.04), 0, 0.06, 0), put(box(1.0, 0.08, 0.36, C.paper, 0.03), 0, 0.5, 0));
  [C.red, C.sun, C.blue].forEach((col, i) => rack.add(put(cyl(0.1, 0.1, 0.8, 0xdff0ff, { transparent: true, opacity: 0.5, roughness: 0.05 }), -0.3 + i * 0.3, 0.5, 0), put(cyl(0.085, 0.085, 0.3 + i * 0.1, col), -0.3 + i * 0.3, 0.25 + i * 0.05, 0)));
  return G(put(mon, -0.45, 0, -0.35, 0, 0.25), put(cross, 1.25, 0.55, 0.5, 0, -0.4), put(rack, -0.9, 0, 1.0, 0, 0.3));
}

function twoHelmets() {
  const badge = G(box(0.62, 0.86, 0.05, C.paper, 0.06), put(box(0.62, 0.2, 0.06, C.blue, 0.04), 0, 0.33, 0), put(sph(0.12, C.skin), 0, 0.02, 0.04), put(cap(0.13, 0.1, C.navy), 0, -0.22, 0.03), put(tor(0.3, 0.025, C.orange, Math.PI), 0, 0.43, 0));
  return G(put(scaled(buildHelmet(), 1.0), -0.95, 0.05, -0.1, 0, 0.6), put(scaled(buildHelmet(0xf4f6fa), 1.0), 1.1, 0.05, 0.35, 0, -0.2), put(badge, 0.05, 0.6, 1.25, -0.3, 0.1));
}

function youth() {
  const pack = G(put(box(1.1, 1.35, 0.6, C.sky, 0.28), 0, 0.68, 0), put(box(0.8, 0.5, 0.2, C.blue, 0.14), 0, 0.42, 0.34), put(box(0.3, 0.06, 0.04, C.paper, 0.02), 0, 0.5, 0.45), put(tor(0.2, 0.045, C.navy, Math.PI), 0, 1.36, 0));
  const clock = G(put(cyl(0.6, 0.6, 0.12, C.paper), 0, 0, 0, H), put(tor(0.6, 0.06, C.navy), 0, 0, 0), put(box(0.06, 0.38, 0.03, C.navy, 0.02), 0, 0.16, 0.08), put(box(0.3, 0.06, 0.03, C.orange, 0.02), 0.13, 0, 0.08), put(sph(0.05, C.navy), 0, 0, 0.08));
  return G(put(pack, -0.75, 0, -0.2, 0, 0.35), put(clock, 0.95, 0.75, -0.3, -0.1, -0.3), put(cyl(0.3, 0.36, 0.14, C.navy), 0.95, 0.07, -0.3), put(scaled(buildHelmet(), 0.6), 0.75, 0.03, 0.95, 0, -0.4));
}

function harness() {
  const carabiner = G(tor(0.42, 0.075, C.steel, Math.PI * 2, metal), put(box(0.11, 0.62, 0.11, C.orange, 0.05), 0.42, 0, 0));
  carabiner.scale.set(0.72, 1.25, 1);
  const rope = G();
  for (let i = 0; i < 5; i += 1) rope.add(put(tor(0.52 - (i % 2) * 0.03, 0.075, C.orange), 0, 0.08 + i * 0.13, 0, H));
  rope.add(put(cap(0.075, 0.9, C.orange), 0.62, 0.68, 0, 0, 0, 0.35));
  const anchor = G(put(box(0.5, 0.12, 0.5, C.navy, 0.04), 0, 0.06, 0), put(cyl(0.07, 0.07, 1.5, C.steel, metal), 0, 0.8, 0), put(tor(0.16, 0.05, C.steel, Math.PI * 2, metal), 0, 1.62, 0));
  return G(put(scaled(buildHelmet(), 0.95), -1.0, 0.05, 0.1, 0, 0.5), put(rope, 0.75, 0, 0.75), put(anchor, 0.55, 0, -0.75), put(carabiner, 0.95, 1.62, -0.75, 0, 0.5));
}

function extinguisher() {
  const body = G(put(cyl(0.36, 0.36, 1.25, C.red), 0, 0.72, 0), put(sph(0.36, C.red), 0, 1.34, 0), put(cyl(0.38, 0.38, 0.08, 0xc23a3e), 0, 0.1, 0), put(box(0.5, 0.34, 0.02, C.paper, 0.03), 0, 0.85, 0.36), put(box(0.3, 0.06, 0.02, C.line, 0.02), 0, 0.9, 0.375), put(box(0.3, 0.06, 0.02, C.line, 0.02), 0, 0.8, 0.375),
    put(cyl(0.11, 0.13, 0.22, C.steel, metal), 0, 1.72, 0), put(box(0.5, 0.07, 0.12, C.ink, 0.03), 0.16, 1.9, 0, 0, 0, 0.18), put(box(0.42, 0.06, 0.12, C.ink, 0.03), 0.14, 1.76, 0, 0, 0, -0.08), put(cyl(0.07, 0.07, 0.04, C.paper), -0.12, 1.74, 0.1, H), put(cyl(0.05, 0.05, 0.05, C.green), -0.12, 1.74, 0.11, H),
    put(tor(0.42, 0.045, C.ink, Math.PI * 0.75), -0.3, 1.36, 0.02, 0, 0, Math.PI * 0.62), put(cyl(0.05, 0.085, 0.3, C.ink), -0.62, 0.86, 0.02));
  const sign = G(box(1.0, 0.56, 0.08, C.green, 0.08), put(box(0.36, 0.1, 0.03, C.paper, 0.03), -0.05, 0, 0.05), put(M(new THREE.ConeGeometry(0.16, 0.24, 3), C.paper), 0.26, 0, 0.05, 0, 0, -H));
  const detector = G(put(cyl(0.3, 0.34, 0.1, C.paper), 0, 0.05, 0), put(cyl(0.12, 0.12, 0.06, C.line), 0, 0.12, 0), put(sph(0.035, C.red), 0.2, 0.11, 0));
  return G(put(body, -0.2, 0, 0), put(sign, 1.15, 1.75, -0.4, 0, -0.35), put(cyl(0.035, 0.035, 1.5, C.steel, metal), 1.15, 0.75, -0.4), put(cyl(0.22, 0.26, 0.08, C.navy), 1.15, 0.04, -0.4), put(detector, 1.0, 0, 0.9, 0, 0.4));
}

function desk() {
  const top = G(put(box(2.5, 0.09, 1.15, C.wood, 0.04), 0, 1.05, 0));
  [[-1.1, 0.45], [1.1, 0.45], [-1.1, -0.45], [1.1, -0.45]].forEach(([x, z]) => top.add(put(box(0.09, 1.0, 0.09, C.navy, 0.03), x, 0.5, z)));
  const monitor = G(put(box(1.15, 0.72, 0.07, C.navy, 0.05), 0, 0.62, 0), put(box(1.03, 0.6, 0.02, 0x9fc8ff, 0.03), 0, 0.62, 0.04), put(box(0.5, 0.05, 0.02, C.paper, 0.02), -0.15, 0.74, 0.055), put(box(0.7, 0.05, 0.02, C.paper, 0.02), -0.05, 0.62, 0.055), put(box(0.4, 0.05, 0.02, C.sun, 0.02), -0.2, 0.5, 0.055), put(box(0.1, 0.3, 0.07, C.steel, 0.03, metal), 0, 0.15, -0.02), put(box(0.46, 0.04, 0.26, C.steel, 0.02, metal), 0, 0.02, 0));
  const chair = G(put(box(0.72, 0.12, 0.7, C.blue, 0.06), 0, 0.72, 0), put(box(0.7, 0.85, 0.11, C.blue, 0.1), 0, 1.25, -0.34, -0.1), put(cyl(0.05, 0.05, 0.5, C.steel, metal), 0, 0.42, 0), put(cyl(0.42, 0.42, 0.05, C.navy, undefined, 5), 0, 0.14, 0));
  [0, 1, 2, 3, 4].forEach((i) => { const a = (i / 5) * Math.PI * 2; chair.add(put(sph(0.07, C.ink), Math.cos(a) * 0.4, 0.07, Math.sin(a) * 0.4)); });
  const plant = G(put(cyl(0.14, 0.11, 0.22, C.paper), 0, 0.11, 0), put(sph(0.2, C.green), 0, 0.38, 0), put(sph(0.14, 0x2fb37a), 0.12, 0.5, 0.05), put(sph(0.13, 0x1b8658), -0.12, 0.48, -0.04));
  return G(top, put(monitor, 0.15, 1.1, -0.25), put(box(0.8, 0.04, 0.28, C.paper, 0.02), 0.15, 1.12, 0.25), put(box(0.14, 0.05, 0.22, C.paper, 0.04), 0.78, 1.12, 0.25), put(plant, -0.9, 1.1, -0.2), put(cyl(0.09, 0.08, 0.2, C.sun), -0.6, 1.2, 0.3), put(chair, 0.2, 0, 1.25, 0, Math.PI + 0.35));
}

function racks() {
  const g = G();
  [[-1.2, 0.45], [1.2, 0.45], [-1.2, -0.45], [1.2, -0.45], [0, 0.45], [0, -0.45]].forEach(([x, z]) => g.add(put(box(0.1, 3.0, 0.1, C.blue, 0.02), x, 1.5, z)));
  [0.85, 1.85, 2.85].forEach((y) => { [0.45, -0.45].forEach((z) => g.add(put(box(2.5, 0.12, 0.08, C.orange, 0.02), 0, y, z))); g.add(put(box(2.45, 0.04, 0.95, 0xdfe6ef, 0.01), 0, y + 0.07, 0)); });
  const crate = (w, h, d, x, y, z, col = 0xe2b47a) => g.add(put(box(w, h, d, col, 0.03), x, y + h / 2, z), put(box(w + 0.01, 0.07, 0.12, C.wood, 0.01), x, y + h / 2, z));
  crate(0.9, 0.62, 0.8, -0.62, 0.12, 0); crate(0.95, 0.5, 0.8, 0.6, 0.12, 0, 0xd9a05b);
  crate(0.7, 0.5, 0.75, -0.7, 0.96, 0, 0xd9a05b); crate(0.55, 0.42, 0.7, 0.05, 0.96, 0); crate(0.7, 0.55, 0.75, 0.75, 0.96, 0);
  crate(0.5, 0.36, 0.6, -0.75, 1.96, 0); crate(0.55, 0.4, 0.65, 0.65, 1.96, 0, 0xd9a05b);
  [-0.62, 0.6].forEach((x) => g.add(put(box(1.0, 0.1, 0.9, C.wood, 0.02), x, 0.06, 0)));
  g.add(put(box(0.16, 0.5, 0.16, C.sun, 0.05), -1.42, 0.25, 0.62), put(box(0.16, 0.5, 0.16, C.sun, 0.05), 1.42, 0.25, 0.62), put(scaled(buildCone(), 0.6), 1.75, 0, 1.15));
  return g;
}

function siren() {
  const beacon = G(put(cyl(0.36, 0.42, 0.3, C.navy), 0, 0.15, 0), put(cyl(0.3, 0.3, 0.5, C.orange, { transparent: true, opacity: 0.85, emissive: 0xff5a00, emissiveIntensity: 0.45, roughness: 0.15 }), 0, 0.55, 0), put(sph(0.3, C.orange, { transparent: true, opacity: 0.85, emissive: 0xff5a00, emissiveIntensity: 0.45, roughness: 0.15 }), 0, 0.8, 0), put(cyl(0.12, 0.12, 0.34, C.sun, { emissive: 0xffc533, emissiveIntensity: 0.7 }), 0, 0.55, 0));
  const horn = G(put(M(new THREE.CylinderGeometry(0.42, 0.12, 0.8, 40, 1, true), C.paper, { side: THREE.DoubleSide }), 0, 0, 0, 0, 0, H), put(cyl(0.13, 0.13, 0.4, C.navy), 0.55, 0, 0, 0, 0, H), put(box(0.12, 0.36, 0.14, C.navy, 0.04), 0.5, -0.24, 0), put(tor(0.42, 0.03, C.red), -0.4, 0, 0, 0, H));
  const board = G(box(1.0, 1.3, 0.07, C.navy, 0.07), put(box(0.86, 1.12, 0.03, C.paper, 0.03), 0, -0.03, 0.04), put(box(0.4, 0.14, 0.09, C.steel, 0.04, metal), 0, 0.62, 0.05));
  [0.28, 0.02, -0.24].forEach((y, i) => board.add(put(cyl(0.07, 0.07, 0.02, [C.green, C.green, C.sun][i]), -0.27, y, 0.065, H), put(box(0.42, 0.055, 0.02, C.line, 0.02), 0.1, y, 0.065)));
  return G(put(beacon, -0.9, 0, -0.2), put(horn, 0.75, 1.25, -0.5, 0, -0.5, 0.25), put(cyl(0.04, 0.04, 1.1, C.steel, metal), 0.95, 0.55, -0.55), put(cyl(0.24, 0.28, 0.08, C.navy), 0.95, 0.04, -0.55), put(board, 0.35, 0.68, 0.95, -0.3, 0.2));
}

// שם האיור כפי שמופיע בשדה icon של כל מאמר
export const COVERS = { helmet: helmetScene, training, building, ladder, plan, survey, folder, alert: firstAid, shield: ppe, users: people, hook, sun: heat, forklift, barrel, medkit, earmuffs, bolt, tank, scaffold, gavel, medical, contractors: twoHelmets, youth, harness, extinguisher, desk, racks, siren };
