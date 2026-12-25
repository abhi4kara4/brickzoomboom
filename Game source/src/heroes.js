// The Boom Crew: three brick-built heroes made for this game.
//   Bix  the armadillo   super speed      curls into a ball and rolls
//   Nim  the narwhal     super sound      shows how to make each sound with her mouth, and listens
//   Lug  the moose       super strength   lifts anything
// They live on their own layer in front of the 3D world, so they can pop up anywhere in any mode.
import { THREE, V, clamp, lerp, damp, ease, pick, envTex } from './core/engine.js';
import { C, BRIGHT, mats, build, letters, Bursts } from './core/bricks.js';
import { voice } from './core/audio.js';

const D = Math.PI / 180, S = Math.sin;
const mir = (...ps) => ps.flatMap((p) => { const q = p.slice(); q[1] = -p[1]; if (p[8]) { q[8] = { ...p[8] }; if (p[8].ry) q[8].ry = -p[8].ry; if (p[8].rz) q[8].rz = -p[8].rz; } return [p, q]; });
const G = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };
const add = (g, parts, mat) => { const m = build(parts, mat || mats.plastic, false); g.add(m); return m; };

// ---- mouths: one picture per mouth shape, so a child can copy it ----------------------------------------
export const MOUTH = ['smile', 'grin', 'closed', 'open', 'mid', 'wide', 'round', 'teeth', 'lip', 'tongue', 'up'];
// which mouth shape goes with which letter sound
export const SHAPE = { a: 'open', e: 'mid', i: 'wide', o: 'open', u: 'mid', m: 'closed', b: 'closed', p: 'closed', s: 'teeth', z: 'teeth', x: 'teeth', j: 'teeth', ch: 'teeth', sh: 'round', w: 'round', q: 'round', r: 'round', f: 'lip', v: 'lip', th: 'tongue', l: 'up', n: 'up', t: 'up', d: 'up', k: 'mid', g: 'mid', ng: 'mid', y: 'wide', h: 'mid' };
const mouthTex = new Map();
function mouthMat(kind) {
  if (mouthTex.has(kind)) return mouthTex.get(kind);
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'); x.translate(128, 92); x.lineCap = x.lineJoin = 'round';
  const DARK = '#5a1026', LIP = '#c2354f', TNG = '#ff7d8f', INK = '#3a1a2a';
  const blob = (w, h, y = 0, r = 0.5) => { x.beginPath(); x.moveTo(-w, y - h * r); x.bezierCurveTo(-w * 0.6, y - h * 1.05, w * 0.6, y - h * 1.05, w, y - h * r); x.bezierCurveTo(w * 1.12, y + h * 0.7, w * 0.55, y + h, 0, y + h); x.bezierCurveTo(-w * 0.55, y + h, -w * 1.12, y + h * 0.7, -w, y - h * r); x.closePath(); };
  const cave = (w, h, y, { teeth = true, tongue = 0.55, r = 0.5, bottom = false } = {}) => { blob(w, h, y, r); x.fillStyle = DARK; x.fill(); x.save(); x.clip(); if (tongue) { x.fillStyle = TNG; x.beginPath(); x.ellipse(0, y + h * (1.35 - tongue * 0.55), w * 0.72, h * 0.7, 0, 0, 7); x.fill(); } if (teeth) { x.fillStyle = '#fff'; x.fillRect(-w * 1.2, y - h * 1.1, w * 2.4, h * 0.52); } if (bottom) { x.fillStyle = '#fff'; x.fillRect(-w * 1.2, y + h * 0.62, w * 2.4, h * 0.6); } x.restore(); blob(w, h, y, r); x.lineWidth = 9; x.strokeStyle = LIP; x.stroke(); };
  if (kind === 'smile') { x.lineWidth = 13; x.strokeStyle = INK; x.beginPath(); x.arc(0, -42, 62, 0.42, Math.PI - 0.42); x.stroke(); }
  else if (kind === 'grin') { x.beginPath(); x.moveTo(-74, -30); x.quadraticCurveTo(0, -8, 74, -30); x.bezierCurveTo(66, 60, -66, 60, -74, -30); x.closePath(); x.fillStyle = DARK; x.fill(); x.save(); x.clip(); x.fillStyle = TNG; x.beginPath(); x.ellipse(0, 52, 44, 34, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-84, -40); x.quadraticCurveTo(0, -18, 84, -40); x.lineTo(84, -14); x.quadraticCurveTo(0, 12, -84, -14); x.fill(); x.restore(); x.lineWidth = 8; x.strokeStyle = INK; x.beginPath(); x.moveTo(-74, -30); x.quadraticCurveTo(0, -8, 74, -30); x.bezierCurveTo(66, 60, -66, 60, -74, -30); x.stroke(); }
  else if (kind === 'closed') { x.lineWidth = 17; x.strokeStyle = LIP; x.beginPath(); x.moveTo(-46, -4); x.quadraticCurveTo(-20, -14, 0, -5); x.quadraticCurveTo(20, -14, 46, -4); x.stroke(); x.lineWidth = 14; x.beginPath(); x.moveTo(-40, 6); x.quadraticCurveTo(0, 20, 40, 6); x.stroke(); x.lineWidth = 6; x.strokeStyle = DARK; x.beginPath(); x.moveTo(-50, 0); x.quadraticCurveTo(0, 6, 50, 0); x.stroke(); }
  else if (kind === 'open') cave(56, 66, 8, { tongue: 0.4 });
  else if (kind === 'mid') cave(54, 38, 4, { tongue: 0.5 });
  else if (kind === 'wide') { cave(74, 28, 0, { tongue: 0.35, r: 0.62 }); }
  else if (kind === 'round') { x.beginPath(); x.ellipse(0, 4, 30, 34, 0, 0, 7); x.fillStyle = DARK; x.fill(); x.lineWidth = 19; x.strokeStyle = LIP; x.stroke(); }
  else if (kind === 'teeth') { blob(66, 34, 2, 0.6); x.fillStyle = '#fff'; x.fill(); x.save(); x.clip(); x.strokeStyle = '#c9ced8'; x.lineWidth = 4; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 21, -50); x.lineTo(i * 21, 50); x.stroke(); } x.strokeStyle = '#8a93a5'; x.lineWidth = 6; x.beginPath(); x.moveTo(-80, 4); x.quadraticCurveTo(0, 12, 80, 4); x.stroke(); x.restore(); blob(66, 34, 2, 0.6); x.lineWidth = 10; x.strokeStyle = LIP; x.stroke(); }
  else if (kind === 'lip') { blob(56, 30, -4, 0.6); x.fillStyle = DARK; x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(-70, -40, 140, 44); x.strokeStyle = '#c9ced8'; x.lineWidth = 4; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 20, -40); x.lineTo(i * 20, 4); x.stroke(); } x.restore(); x.lineWidth = 9; x.strokeStyle = LIP; blob(56, 30, -4, 0.6); x.stroke(); x.lineWidth = 22; x.beginPath(); x.moveTo(-40, 16); x.quadraticCurveTo(0, 26, 40, 16); x.stroke(); }
  else if (kind === 'tongue') { cave(56, 34, 0, { tongue: 0 }); x.fillStyle = TNG; x.beginPath(); x.ellipse(0, 20, 30, 24, 0, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#e0566d'; x.beginPath(); x.moveTo(0, 8); x.lineTo(0, 30); x.stroke(); x.fillStyle = '#fff'; blob(56, 34, 0); x.save(); x.clip(); x.fillRect(-70, -44, 140, 34); x.restore(); }
  else if (kind === 'up') { cave(54, 42, 4, { tongue: 0 }); blob(54, 42, 4); x.save(); x.clip(); x.fillStyle = TNG; x.beginPath(); x.moveTo(-40, 60); x.quadraticCurveTo(-34, -14, 0, -20); x.quadraticCurveTo(34, -14, 40, 60); x.fill(); x.strokeStyle = '#e0566d'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -8); x.lineTo(0, 40); x.stroke(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }); mouthTex.set(kind, m); return m;
}
const quad = new THREE.PlaneGeometry(1, 0.75);

// ---- eyes that look around and blink --------------------------------------------------------------------
function eye(x, y, z, r = 0.62, white = C.white) { const g = G(x, y, z), w = add(g, [['o', 0, 0, 0, r, 0, 0, white, { seg: 22, sz: 0.55, sy: 1.12 }]]), p = G(0, 0, r * 0.36); add(p, [['o', 0, 0, 0, r * 0.56, 0, 0, 0x1a1c2b, { seg: 18, sz: 0.55, sy: 1.1 }]]); const s = add(p, [['o', r * 0.2, r * 0.24, r * 0.26, r * 0.17, 0, 0, 0xffffff, { seg: 10, sz: 0.5 }], ['o', -r * 0.16, -r * 0.2, r * 0.27, r * 0.08, 0, 0, 0xffffff, { seg: 8, sz: 0.5 }]], mats.glow); void s; void w; g.add(p); g.userData = { p, r }; return g; }

// ---- cape: a soft sheet of cloth that ripples ------------------------------------------------------------
function cape(w, h, color, inner) {
  const nx = 6, ny = 9, g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, -h / 2, 0), n = g.attributes.position.count, col = new Float32Array(n * 3), a = new THREE.Color(color), b = new THREE.Color(inner ?? color); for (let i = 0; i < n; i++) { const t = -g.attributes.position.getY(i) / h, q = a.clone().lerp(b, t); q.toArray(col, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 })); m.userData = { base: g.attributes.position.array.slice(), w, h }; m.frustumCulled = false; return m;
}
function ripple(m, t, wind) { const { base, h } = m.userData, p = m.geometry.attributes.position, a = p.array; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], k = -y / h, fl = 0.72 + k * 0.62, out = -k * k * (0.7 + wind * 1.1) - Math.abs(x) * 0.12; a[i * 3] = x * fl + S(t * 3 + k * 4) * 0.08 * k + wind * k * k * h * 0.62; a[i * 3 + 1] = y * (1 - wind * 0.42 * k); a[i * 3 + 2] = out + S(t * (4 + wind * 7) - k * 5 + x * 1.4) * (0.10 + wind * 0.2) * k; } p.needsUpdate = true; m.geometry.computeVertexNormals(); }

const badge = (t, color, ring) => { const g = G(); add(g, [['c', 0, 0, 0, 0.72, 0.16, 0, ring, { rx: 90, seg: 28 }], ['c', 0, 0, 0.06, 0.58, 0.16, 0, color, { rx: 90, seg: 28 }]]); const l = letters(t, { size: 0.68, depth: 0.08, face: C.white }); l.position.z = 0.2; l.castShadow = false; g.add(l); return g; };

// Every hero is a little puppet with the same joints, so they can all share the same moves.
function rig() { const root = G(), body = G(), head = G(), aL = G(), aR = G(), lL = G(), lR = G(); root.add(body); body.add(head, aL, aR); root.add(lL, lR); return { root, body, head, aL, aR, lL, lR, eyes: [], capes: [], extra: [] }; }
function face(r, z, y, s) { const m = new THREE.Mesh(quad, mouthMat('smile')); m.position.set(0, y, z); m.scale.setScalar(s); m.renderOrder = 2; r.head.add(m); r.mouth = m; }

const MAKE = {
  bix() {
    const r = rig(), T = 0x86d11f, T2 = 0x2f9e44, F = 0xffe6bd, F2 = 0xf6c98d, O = 0xff7a1a; r.tall = 5.9; const band = (y, z, w, h, d, c, st) => ['r', 0, y, z, w, d, h, c, { r: 0.3, studs: st }];
    // cream tummy in front, armour bands on the back
    add(r.body, [['r', 0, 1.2, 0.15, 2.2, 1.8, 2.1, F, { r: 0.62 }], band(1.05, -0.45, 2.95, 1.0, 1.9, T2), band(1.55, -0.62, 3.2, 1.0, 1.9, T), band(2.1, -0.62, 3.2, 1.05, 1.9, T2), ...[1.5, 1.85, 2.2].map((y) => ['r', 0, y, 1.0, 1.35, 0.14, 0.1, F2, { r: 0.05 }])]);
    const b = badge('B', C.blue, C.white); b.position.set(0, 2.42, 1.1); b.scale.setScalar(0.8); r.body.add(b);
    // head: a hood of three armour bands with studs, small round ears and a long snout
    r.head.position.set(0, 3.3, 0.15); add(r.head, [['r', 0, 0, 0.1, 2.5, 2.2, 2.1, F, { r: 0.8 }], band(0.55, 0.12, 2.86, 1.72, 1.0, T, [[-0.7, 0.1], [0, 0.1], [0.7, 0.1]]), band(0.35, -0.42, 3.0, 2.2, 0.95, T2, [[-0.45, 0], [0.45, 0]]), band(0.1, -0.95, 2.8, 2.1, 0.95, T), ['k', 0, 1.0, 0.95, 0.6, 0.34, 1.0, F2, { rx: 88, seg: 24 }], ['o', 0, 1.03, 1.95, 0.34, 0, 0, F2, { seg: 18 }], ['o', 0, 1.2, 2.16, 0.24, 0, 0, 0x5a3440, { sy: 0.8, seg: 16 }]]);
    for (const s of [-1, 1]) { const e = G(s * 1.35, 1.75, -0.25); add(e, [['o', 0, 0.42, 0, 0.56, 0, 0, T, { sz: 0.42, sy: 1.15, seg: 20 }], ['o', 0, 0.42, 0.13, 0.36, 0, 0, 0xffb3a1, { sz: 0.42, sy: 1.15, seg: 18 }]]); e.rotation.z = -s * 0.75; r.head.add(e); r.extra.push([e, 'ear', s]); }
    // racing goggles are his hero mask
    add(r.head, [['r', 0, 1.0, 0.42, 2.98, 1.4, 0.4, 0x2b3240, { r: 0.18 }], ...mir(['c', 0.7, 1.24, 0.95, 0.76, 0.36, 0, O, { rx: 90, seg: 30 }])]);
    for (const s of [-1, 1]) { const e = eye(s * 0.7, 1.24, 1.3, 0.58); r.head.add(e); r.eyes.push(e); } face(r, 1.24, 0.3, 1.02);
    for (const [a, s] of [[r.aL, -1], [r.aR, 1]]) { a.position.set(s * 1.3, 2.9, 0.1); add(a, [['r', 0, -1.35, 0, 0.7, 0.7, 1.5, F, { r: 0.3 }], ['r', s * 0.06, -0.62, 0, 0.92, 0.95, 0.85, T, { r: 0.32 }], ['r', 0, -2.0, 0.05, 0.95, 0.95, 0.85, C.white, { r: 0.36 }], ['c', 0, -1.35, 0, 0.48, 0.22, 0, O, { seg: 20 }]]); }
    for (const [l, s] of [[r.lL, -1], [r.lR, 1]]) { l.position.set(s * 0.72, 1.4, 0); add(l, [['r', 0, -0.9, 0, 0.8, 0.8, 1.0, F, { r: 0.3 }], ['r', 0, -1.4, 0.22, 1.05, 1.5, 0.66, C.blue, { r: 0.28 }], ['r', 0, -1.4, 0.22, 1.1, 1.55, 0.2, C.white, { r: 0.09 }]]); }
    add(r.body, [['c', 0, 3.12, 0.05, 1.16, 0.4, 0, O, { seg: 28 }], ['r', 0.62, 2.96, 0.92, 0.6, 0.42, 0.55, O, { r: 0.18 }]]); const k = cape(2.7, 3.2, O, 0xffc14d); k.position.set(0, 3.4, -1.2); r.body.add(k); r.capes.push(k);
    const tl = G(0, 1.4, -1.0); add(tl, [['k', 0, 0, 0, 0.55, 0.14, 2.1, T, { rx: -112, seg: 18 }], ['c', 0, -0.18, -0.45, 0.5, 0.24, 0, T2, { rx: -112, seg: 18 }], ['c', 0, -0.4, -1.0, 0.39, 0.22, 0, T2, { rx: -112, seg: 18 }]]); r.body.add(tl); r.extra.push([tl, 'tail', 1]);
    // rolled up into a ball
    const bl = G(0, 1.7, 0); add(bl, [['o', 0, 0, 0, 1.62, 0, 0, T, { seg: 30 }], ...[-1.05, -0.35, 0.35, 1.05].map((x) => ['c', x - 0.15, 0, 0, Math.sqrt(1.74 * 1.74 - x * x), 0.3, 0, T2, { rz: -90, seg: 34 }]), ...mir(['c', 1.42, 0, 0, 0.62, 0.3, 0, O, { rz: -90, seg: 24 }])]); bl.visible = false; r.root.add(bl); r.ball = bl; return r;
  },
  nim() {
    const r = rig(), P = 0x9a6bf2, P2 = 0x7c4be0, W = 0xfbf7ff; r.tall = 6.4; r.float = 0.75; r.lL.visible = r.lR.visible = false;
    add(r.body, [['r', 0, 0.55, -0.15, 3.0, 2.5, 2.7, P, { r: 1.05, seg: 5 }], ['r', 0, 0.5, 0.35, 2.3, 1.85, 2.3, W, { r: 0.85, seg: 5 }]]);
    const b = badge('N', C.pink, C.yellow); b.position.set(0, 1.5, 1.32); b.scale.setScalar(0.8); r.body.add(b);
    r.head.position.set(0, 2.55, 0); add(r.head, [['r', 0, 0, 0, 3.7, 2.9, 2.85, P, { r: 1.15, seg: 6 }], ['r', 0, -0.06, 0.55, 2.95, 2.05, 1.5, W, { r: 0.72, seg: 5 }], ...mir(['o', 1.28, 0.78, 1.3, 0.34, 0, 0, 0xff9ec4, { sz: 0.35, sy: 0.7 }]), ['o', 0.9, 2.2, 0.72, 0.17, 0, 0, P2, { sz: 0.5 }], ['o', 1.2, 1.95, 0.72, 0.12, 0, 0, P2, { sz: 0.5 }], ['o', -1.1, 2.15, 0.7, 0.15, 0, 0, P2, { sz: 0.5 }]]);
    // striped horn that glows when it hears you
    const h = G(0, 2.65, 0.55), cs = [C.yellow, C.pink, C.sky, C.yellow, C.pink, C.sky, C.white]; let y = 0; const seg = []; cs.forEach((c, i) => { const r1 = 0.44 - i * 0.06, hh = 0.42; const m = add(h, [['k', 0, y, 0, r1, r1 - 0.045, hh, c, { seg: 22 }]]); y += hh - 0.02; seg.push(m); }); h.rotation.x = 0.42; r.head.add(h); r.horn = h; r.hornSeg = seg;
    const gl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); gl.position.y = 2.8; h.add(gl); r.glow = gl;
    // headphones
    add(r.head, [['r', 0, 2.66, -0.15, 2.9, 0.5, 0.36, C.yellow, { r: 0.16 }], ...mir(['r', 1.66, 1.7, -0.15, 0.36, 0.5, 1.25, C.yellow, { r: 0.16, rz: 18 }], ['c', 1.72, 1.2, -0.1, 0.78, 0.5, 0, C.yellow, { rz: -90, seg: 28 }], ['c', 1.6, 1.2, -0.1, 0.62, 0.3, 0, C.pink, { rz: -90, seg: 28 }], ['c', 2.12, 1.2, -0.1, 0.4, 0.16, 0, C.white, { rz: -90, seg: 24 }])]);
    for (const s of [-1, 1]) { const e = eye(s * 0.78, 1.72, 1.38, 0.56); r.head.add(e); r.eyes.push(e); } face(r, 1.62, 0.66, 1.5);
    for (const [a, s] of [[r.aL, -1], [r.aR, 1]]) { a.position.set(s * 1.4, 2.35, 0.1); add(a, [['r', s * 0.1, -1.75, 0, 0.95, 0.5, 1.9, P, { r: 0.24, rz: s * 6 }], ['r', s * 0.18, -1.9, 0, 1.05, 0.56, 0.7, P2, { r: 0.26, rz: s * 6 }]]); }
    const tl = G(0, 0.9, -0.6); add(tl, [['r', 0, -0.95, -0.55, 1.5, 1.3, 1.5, P, { r: 0.55, rx: 32 }], ...mir(['r', 0.75, -1.35, -0.95, 1.5, 0.95, 0.42, P2, { r: 0.2, ry: 24, rz: 12 }])]); r.body.add(tl); r.extra.push([tl, 'fluke', 1]);
    const k = cape(3.4, 3.1, C.pink, 0xffa8d0); k.position.set(0, 2.75, -1.25); r.body.add(k); r.capes.push(k); add(r.body, [['c', 0, 2.42, 0, 1.36, 0.3, 0, C.pink, { seg: 30 }]]); return r;
  },
  lug() {
    const r = rig(), B = 0x9a5a2e, B2 = 0x7b431f, M = 0xefcfa0, O = 0xff7a1a; r.tall = 7.2;
    add(r.body, [['r', 0, 1.35, 0, 3.6, 2.3, 2.6, B, { r: 0.75 }], ['r', 0, 1.3, 0.02, 3.72, 2.42, 1.75, O, { r: 0.5 }], ['r', 0, 1.85, 0.02, 3.76, 2.46, 0.3, 0xfdf6d8, { r: 0.12 }], ...mir(['r', 1.05, 2.4, 0.02, 0.72, 2.46, 1.5, O, { r: 0.3 }], ['c', 1.05, 2.75, 1.22, 0.2, 0.12, 0, C.yellow, { rx: 90, seg: 18 }])]);
    const b = badge('L', C.blue, C.yellow); b.position.set(0, 2.35, 1.28); b.scale.setScalar(0.9); r.body.add(b);
    r.head.position.set(0, 3.85, 0.1); add(r.head, [['r', 0, 0, -0.1, 2.5, 2.1, 2.3, B, { r: 0.7 }], ['r', 0, -0.25, 0.75, 2.75, 1.7, 1.45, M, { r: 0.62, seg: 5 }], ...mir(['o', 0.52, 0.92, 1.55, 0.2, 0, 0, B2, { sz: 0.5, sx: 1.25 }], ['r', 1.5, 1.05, -0.2, 0.95, 0.4, 0.55, B, { r: 0.2, rz: -14 }])]);
    // white hard hat with brick antlers
    add(r.head, [['r', 0, 1.95, -0.1, 2.75, 2.4, 0.85, C.white, { r: 0.4, seg: 5 }], ['r', 0, 1.92, 0.25, 2.95, 2.7, 0.24, C.white, { r: 0.1 }], ['r', 0, 2.62, -0.1, 0.6, 2.1, 0.32, C.sky, { r: 0.12 }], ...mir(['b', 1.75, 2.3, -0.2, 1.0, 0.8, 0.5, C.yellow, { sk: () => 0 }], ['b', 2.35, 2.62, -0.2, 1.5, 0.9, 0.55, C.yellow, { rz: 16 }], ['b', 2.85, 3.05, -0.2, 0.8, 0.8, 1.05, C.yellow, { rz: 8 }], ['b', 1.98, 3.0, -0.2, 0.7, 0.8, 0.9, C.yellow, { rz: 4 }])]);
    for (const s of [-1, 1]) { const e = eye(s * 0.58, 1.55, 0.98, 0.5); r.head.add(e); r.eyes.push(e); } add(r.head, mir(['r', 0.62, 2.0, 1.12, 0.95, 0.24, 0.24, B2, { r: 0.1, rz: -8 }])); face(r, 1.62, 0.42, 1.45);
    for (const [a, s] of [[r.aL, -1], [r.aR, 1]]) { a.position.set(s * 1.95, 3.55, 0); add(a, [['r', 0, -1.7, 0, 1.15, 1.15, 1.9, B, { r: 0.45 }], ['r', 0, -2.65, 0.05, 1.55, 1.5, 1.25, B2, { r: 0.5 }], ['c', 0, -1.62, 0, 0.72, 0.36, 0, C.blue, { seg: 22 }]]); }
    for (const [l, s] of [[r.lL, -1], [r.lR, 1]]) { l.position.set(s * 0.95, 1.6, 0); add(l, [['r', 0, -1.0, 0, 1.25, 1.2, 1.1, C.blue, { r: 0.4 }], ['r', 0, -1.6, 0.18, 1.45, 1.75, 0.8, 0x6b4a2b, { r: 0.32 }], ['r', 0, -1.6, 0.18, 1.52, 1.82, 0.22, C.yellow, { r: 0.1 }]]); }
    const k = cape(4.3, 3.7, C.blue, 0x4e93ff); k.position.set(0, 3.9, -1.2); r.body.add(k); r.capes.push(k); return r;
  },
};

// ---- moves ------------------------------------------------------------------------------------------------
// Each move returns joint targets for time t. y = height, sq = squash, rx/ry/rz = whole body, hx/hy/hz = head, a** = arms, l* = legs
const POSE = {
  idle: (t, h) => ({ y: S(t * 2.2 + h.ph) * 0.05, hz: S(t * 1.1 + h.ph) * 0.05, hy: S(t * 0.7 + h.ph) * 0.12, aLz: -0.18 - S(t * 2.2) * 0.05, aRz: 0.18 + S(t * 2.2) * 0.05 }),
  wave: (t, h) => ({ y: S(t * 4) * 0.06, hz: 0.12, aRz: 2.55 + S(t * 11) * 0.32, aLz: -0.25, mouth: 'grin' }),
  talk: (t, h) => ({ y: S(t * 5) * 0.05, hx: S(t * 6.3) * 0.05, hz: S(t * 2.3) * 0.07, aRz: 0.55 + S(t * 3.1) * 0.22, aRx: -0.5 - S(t * 4.1) * 0.2, aLz: -0.3 }),
  listen: (t, h) => ({ y: S(t * 2) * 0.03, rx: 0.10, hz: 0.24 + S(t * 1.6) * 0.03, hy: -0.18, aRz: 2.25, aRx: -0.28, aLz: -0.2, eye: 1.12, mouth: 'smile' }),
  think: (t, h) => ({ hz: -0.16, hx: -0.08, aRx: -1.9, aRz: -0.25, aLz: -0.2, py: 0.6, px: 0.4, mouth: 'closed' }),
  oops: (t, h) => ({ hz: S(t * 7) * 0.08, hy: S(t * 5) * 0.2, aLz: -0.75, aRz: 0.75, aLx: -0.35, aRx: -0.35, mouth: 'smile' }),
  point: (t, h) => ({ y: Math.abs(S(t * 5)) * 0.12, ry: -0.35, aRz: 1.5 + S(t * 8) * 0.08, aRx: -0.4, aLz: -0.3, hy: 0.25, mouth: 'grin' }),
  cheer: (t, h) => { const k = (t * 1.75) % 1, j = Math.max(0, S(k * Math.PI)); return { y: j * 1.5, sq: k < 0.12 || k > 0.9 ? 0.86 : 1 + j * 0.08, aLz: -2.6 + S(t * 14) * 0.18, aRz: 2.6 - S(t * 14) * 0.18, hx: -0.12, lL: j * 0.5, lR: -j * 0.3, mouth: 'grin' }; },
  clap: (t, h) => ({ y: Math.abs(S(t * 7)) * 0.16, aLx: -1.35, aRx: -1.35, aLz: 0.18 + Math.max(0, S(t * 14)) * 0.4, aRz: -0.18 - Math.max(0, S(t * 14)) * 0.4, hz: S(t * 7) * 0.08, mouth: 'grin' }),
  dance: (t, h) => { const b = t * 6.2 + h.ph; return { y: Math.abs(S(b)) * 0.45, rz: S(b) * 0.13, ry: S(b * 0.5) * 0.35, aLz: -1.4 - S(b) * 1.0, aRz: 1.4 - S(b) * 1.0, hz: -S(b) * 0.14, lL: Math.max(0, S(b)) * 0.7, lR: Math.max(0, -S(b)) * 0.7, mouth: 'grin' }; },
  spin: (t, h) => ({ y: 0.5 + S(Math.min(1, t) * Math.PI) * 1.1, spin: ease.io(clamp(t / 0.85)) * Math.PI * 2, aLz: -1.7, aRz: 1.7, mouth: 'grin' }),
  fly: (t, h) => ({ y: 0.6 + S(t * 3) * 0.25, rx: 0.5, rz: S(t * 2) * 0.08, aRz: 0.25, aRx: -2.9, aLz: -0.35, aLx: 0.35, hx: -0.4, lL: 0.35, lR: 0.55, wind: 1, mouth: 'grin' }),
  hero: (t, h) => ({ y: S(t * 2) * 0.04, aLz: -0.95, aRz: 0.95, aLx: 0.25, aRx: 0.25, elbow: 1, hx: -0.1, hy: 0.12, wind: 0.75, mouth: 'grin' }),
  power: (t, h) => ({ y: 0.12 + S(t * 26) * 0.03, aLz: -2.75, aRz: 2.75, hx: -0.22, sq: 1.05, wind: 0.9, mouth: 'open' }),
  lift: (t, h) => ({ y: S(t * 5) * 0.05, aLz: -2.85, aRz: 2.85, sq: 0.97 + S(t * 5) * 0.02, hx: -0.25, mouth: 'grin' }),
  fist: (t, h) => { const k = clamp(t / 0.28); return { y: Math.max(0, S(k * 3.14)) * 0.9, aRz: 2.75, aRx: -0.35 - S(t * 13) * 0.18 * (1 - clamp(t - 0.3)), aLz: -0.7, aLx: 0.2, hz: -0.1, hx: -0.15, sq: 1 + S(k * 3.14) * 0.06, mouth: 'grin' }; },
};

export class Hero {
  constructor(id) { const r = MAKE[id](); Object.assign(this, r); this.id = id; this.k = {}; this.act = 'idle'; this.t = 0; this.ph = Math.random() * 6; this.blinkT = 1 + Math.random() * 3; this.look = { x: 0, y: 0 }; this.mouthK = 'smile'; this.shape = null; this.level = 0; this.wind = 0; this.roll = 0; this.holder = new THREE.Group(); this.holder.add(this.root); this.flip = 1; }
  do(name, dur = 0) { this.act = name; this.t = 0; this.until = dur || 1e9; return this; }
  setMouth(k) { if (k !== this.mouthK) { this.mouthK = k; this.mouth.material = mouthMat(k); } }
  curl(on) { if (!this.ball) return; this.ball.visible = on; this.body.visible = !on; this.lL.visible = this.lR.visible = !on; }
  update(dt, talking) {
    this.t += dt; if (this.t > this.until) this.do('idle'); const T = this.t, P = { y: 0, sq: 1, rx: 0, ry: 0, rz: 0, spin: 0, hx: 0, hy: 0, hz: 0, aLx: 0, aLz: -0.15, aRx: 0, aRz: 0.15, lL: 0, lR: 0, wind: 0.12, eye: 1, px: 0, py: 0, ...POSE[this.act](T, this) }, k = this.k, q = ['spin', 'fist', 'cheer', 'dance'].includes(this.act) ? 22 : 11; for (const n in P) if (typeof P[n] === 'number') k[n] = k[n] === undefined || n === 'spin' ? P[n] : damp(k[n], P[n], q, dt);
    const fl = this.float ? this.float + S(T * 1.9 + this.ph) * 0.16 : 0; this.root.position.y = k.y + fl; this.root.rotation.set(k.rx, (k.ry + (P.spin || 0)) , k.rz); const sx = 1 / Math.sqrt(k.sq); this.root.scale.set(sx, k.sq, sx); this.head.rotation.set(k.hx, k.hy, k.hz); this.aL.rotation.set(k.aLx, 0, k.aLz); this.aR.rotation.set(k.aRx, 0, k.aRz); this.lL.rotation.x = -k.lL; this.lR.rotation.x = -k.lR; this.lL.position.y = this.lL.userData.y ??= this.lL.position.y;
    // eyes
    this.blinkT -= dt; const bl = this.blinkT < 0.13 ? 0.12 : 1; if (this.blinkT < 0) this.blinkT = 1.6 + Math.random() * 3.4; const lx = this.look.x + k.px, ly = this.look.y + k.py; for (const e of this.eyes) { e.scale.set(k.eye, k.eye * bl, 1); const p = e.userData.p, R = e.userData.r; p.position.x = damp(p.position.x, clamp(lx, -1, 1) * R * 0.34, 9, dt); p.position.y = damp(p.position.y, clamp(ly, -1, 1) * R * 0.36, 9, dt); }
    // mouth: a shown letter shape wins, then talking, then the move's own mouth
    let m = this.shape || P.mouth || 'smile'; if (!this.shape && talking > 0.02) m = talking > 0.42 ? 'open' : talking > 0.2 ? 'mid' : talking > 0.09 ? 'wide' : 'closed'; this.setMouth(m); const pop = this.shape ? 1 + S(T * 9) * 0.03 : 1; this.mouth.userData.s ??= this.mouth.scale.x; this.mouth.scale.setScalar(this.mouth.userData.s * pop);
    for (const [g, kind, s] of this.extra) { if (kind === 'ear') { g.rotation.z = -s * (0.28 + S(T * 2.6 + s) * 0.07 + k.wind * 0.3); g.rotation.x = -k.wind * 0.5; } else if (kind === 'tail') g.rotation.y = S(T * 5) * 0.4; else { g.rotation.x = S(T * 3.2) * 0.25; g.rotation.y = S(T * 1.6) * 0.15; } }
    this.wind = damp(this.wind, k.wind, 5, dt); for (const c of this.capes) ripple(c, T + this.ph, this.wind);
    if (this.horn) { const g = Math.max(this.level, this.act === 'power' ? 0.8 : 0); this.g = damp(this.g || 0, g, 14, dt); this.glow.material.opacity = this.g * 0.55; this.glow.scale.setScalar(0.5 + this.g * 1.25); this.horn.scale.setScalar(1 + this.g * 0.12); this.horn.rotation.z = S(T * 30) * 0.02 * this.g; }
    if (this.ball?.visible) this.ball.rotation.x += dt * 13;
  }
}

// ---- the layer they live on ----------------------------------------------------------------------------------
const H = 20, FOV = 26;
export const crew = {
  scene: null, cam: null, on: [], pool: {}, tw: [], word: null,
  init() { if (this.scene) return; const s = this.scene = new THREE.Scene(); s.environment = envTex; s.environmentIntensity = 0.85; const l = new THREE.DirectionalLight(0xfff3dc, 2.5); l.position.set(5, 9, 12); s.add(l, new THREE.HemisphereLight(0xdfeeff, 0xa08a78, 0.75)); const b = new THREE.DirectionalLight(0xbfd8ff, 1.2); b.position.set(-8, 5, -6); s.add(b); this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 200); this.bursts = new Bursts(s, 260, mats.plastic); this.bursts.m.castShadow = false; this.dimM = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ color: 0x0c1446, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); this.dimM.position.z = -14; this.dimM.renderOrder = -5; this.dimM.visible = false; s.add(this.dimM); this.layout(); },
  // darkens the game a little so a hero or a word stands out
  shade(k) { this.init(); this.dimTo = k; }, dimTo: 0, dim: 0, timers: [],
  later(id, t, to = 'bottom') { this.timers = this.timers.filter((x) => x.id !== id); this.timers.push({ id, t, to }); },
  layout() { if (!this.cam) return; const d = H / 2 / Math.tan((FOV * D) / 2); this.cam.aspect = V.w / V.h; this.cam.position.set(0, 0, d); this.cam.updateProjectionMatrix(); for (const h of this.on) if (h.at) this.put(h, h.at.x, h.at.y, h.at.px); },
  // screen position (pixels, feet) and height in pixels -> place in the layer
  put(h, x, y, px) { h.at = { x, y, px }; h.holder.position.set((x / V.w - 0.5) * H * (V.w / V.h), (0.5 - y / V.h) * H, 0); h.holder.scale.setScalar(((px / V.h) * H) / h.tall); },
  get(id) { return (this.pool[id] ||= new Hero(id)); },
  // bring a hero in. from: 'left' 'right' 'bottom' 'top' 'roll' 'fly'
  enter(id, { x, y, px, from = 'bottom', act = 'idle', dur = 0.45, delay = 0, turn = 0 }) {
    this.init(); const h = this.get(id); if (!this.on.includes(h)) { this.on.push(h); this.scene.add(h.holder); } h.curl(false); h.shape = null; h.level = 0; h.look = { x: 0, y: 0 }; this.timers = this.timers.filter((x) => x.id !== id); h.leaving = false; h.holder.rotation.set(0, turn, 0); this.tw = this.tw.filter((w) => w.h !== h); const sx = from === 'left' || from === 'roll' ? -px * 0.9 : from === 'right' ? V.w + px * 0.9 : from === 'fly' ? (x < V.w / 2 ? V.w + px : -px) : x, sy = from === 'bottom' ? V.h + px * 1.15 : from === 'top' ? -px * 0.4 : from === 'fly' ? y - V.h * 0.42 : y, d = from === 'roll' || from === 'fly' ? Math.max(dur, 0.8) : dur;
    this.put(h, sx, sy, px); if (from === 'roll') h.curl(true); h.do(from === 'fly' ? 'fly' : act); if (from === 'fly') h.holder.rotation.z = (x < sx ? 1 : -1) * 0.35;
    this.tw.push({ h, t: -delay, d, f: (k) => { const e = from === 'bottom' ? ease.back(k) : ease.out(k); this.put(h, lerp(sx, x, e), lerp(sy, y, e) - (from === 'fly' ? S(k * 3.14) * -V.h * 0.1 : 0), px); if (from === 'fly') h.holder.rotation.z = (x < sx ? 1 : -1) * 0.35 * (1 - k); }, end: () => { if (from === 'roll') { h.curl(false); } h.do(act); } }); return h; },
  leave(id, to = 'bottom', dur = 0.35) { const h = this.pool[id]; if (!h || !this.on.includes(h) || h.leaving) return; h.leaving = true; h.shape = null; const a = { ...h.at }; if (to === 'roll') h.curl(true); this.tw = this.tw.filter((w) => w.h !== h); this.tw.push({ h, t: 0, d: dur, f: (k) => { const e = ease.in(k); this.put(h, a.x + (to === 'left' ? -1 : to === 'right' || to === 'roll' ? 1 : 0) * e * (V.w * 0.75 + a.px), a.y + (to === 'bottom' ? 1 : to === 'top' ? -1.6 : 0) * e * (a.px * 1.3 + V.h - a.y), a.px); }, end: () => { this.drop(h); } }); },
  drop(h) { this.scene.remove(h.holder); this.on = this.on.filter((x) => x !== h); h.leaving = false; h.curl(false); },
  move(id, x, y, px, dur = 0.5, act) { const h = this.get(id), a = { ...h.at }; this.tw = this.tw.filter((w) => w.h !== h); this.tw.push({ h, t: 0, d: dur, f: (k) => { const e = ease.io(k); this.put(h, lerp(a.x, x, e), lerp(a.y, y, e), lerp(a.px, px, e)); }, end: () => { if (act) h.do(act); } }); },
  clear() { for (const h of [...this.on]) this.drop(h); this.tw = []; this.timers = []; this.dimTo = this.dim = 0; if (this.bursts) { for (const q of this.bursts.p) q.life = 0; } },
  has(id) { const h = this.pool[id]; return !!h && this.on.includes(h) && !h.leaving; },
  confetti(x, y, o = {}) { this.init(); const wx = (x / V.w - 0.5) * H * (V.w / V.h), wy = (0.5 - y / V.h) * H; this.bursts.burst(wx, wy, 1, { n: 46, speed: 7, up: 9, size: 0.85, life: 1.9, g: 13, flat: true, ...o }); },
  // who was tapped? (home screen)
  hit(x, y) { for (const h of [...this.on].reverse()) if (h.at && !h.leaving && Math.abs(x - h.at.x) < h.at.px * 0.36 && y < h.at.y + 6 && y > h.at.y - h.at.px * 1.05) return h; return null; },
  update(dt) { if (!this.scene) return; for (const w of this.tw) { w.t += dt; if (w.t < 0) continue; const k = clamp(w.t / w.d); w.f(k); if (k >= 1) { w.done = true; w.end?.(); } } this.tw = this.tw.filter((w) => !w.done); for (const x of this.timers) { x.t -= dt; if (x.t <= 0) { x.done = true; this.leave(x.id, x.to); } } this.timers = this.timers.filter((x) => !x.done);
    this.dim = damp(this.dim, this.dimTo, 9, dt); if (Math.abs(this.dim - this.dimTo) < 0.004) this.dim = this.dimTo; this.dimM.visible = this.dim > 0; this.dimM.material.opacity = this.dim;
    // the hero whose clip is playing moves their mouth. Nim shows the mouth shape of every letter sound.
    const id = voice.cur && typeof voice.cur.id === 'string' ? voice.cur.id : '', who = id.startsWith('hb_') ? 'bix' : id.startsWith('hl_') ? 'lug' : id ? 'nim' : '', lv = voice.level(); for (const h of this.on) { if (h.id === 'nim') { const k = id.startsWith('ph_') ? SHAPE[id.slice(3)] : null; if (k) { h.shape = k; h.shown = true; } else if (h.shown) { h.shape = null; h.shown = false; } } h.update(dt, who === h.id ? lv : 0); } this.bursts.update(dt); },
  draw(renderer) { if (!this.scene || (!this.on.length && this.bursts.live <= 0 && !this.dim)) return; const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(this.scene, this.cam); renderer.autoClear = a; },
};
export const CREW = ['bix', 'nim', 'lug'];
export { BRIGHT, pick };
