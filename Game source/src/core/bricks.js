// Everything in the game is made of bricks. This file makes them:
// bevelled bricks with studs, wedges, wheels, 3D letters, and exploding brick bursts.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import GLYPHS from '../gen/glyphs.json';

export const C = {
  red: 0xe8252f, orange: 0xff8416, yellow: 0xffcc12, green: 0x27a844, lime: 0x93d626, blue: 0x1a69e6, sky: 0x46b9f5, navy: 0x22307a,
  purple: 0x8a42dc, pink: 0xff66ad, white: 0xf6f6f4, lgrey: 0xbcc4d0, grey: 0x7f8b9c, dgrey: 0x465064, black: 0x20252f, brown: 0x8f5229,
  tan: 0xe6c48c, teal: 0x12b8a8, gold: 0xffc010, glass: 0x8fdcff, sand: 0xf0cf8a, clay: 0xd9703a, ice: 0xd8efff, skin: 0xffc98f,
};
export const BRIGHT = [C.red, C.orange, C.yellow, C.lime, C.sky, C.blue, C.purple, C.pink];

// --- curved world: far things dip away and the road can bend -----------------
export const bend = { value: new THREE.Vector2(0, 0) };
THREE.ShaderChunk.project_vertex = `
#ifdef BENDY
uniformBendDummy
#endif
`.replace(/#ifdef BENDY[\s\S]*#endif/, '') + `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
#ifdef BENDY
	float bz2 = mvPosition.z * mvPosition.z;
	mvPosition.y -= bz2 * uBend.y;
	mvPosition.x += bz2 * uBend.x;
#endif
gl_Position = projectionMatrix * mvPosition;`;
export function bendy(mat) {
  mat.defines = { ...(mat.defines || {}), BENDY: 1 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader;
  };
  mat.customProgramCacheKey = () => 'bendy';
  return mat;
}

// --- materials -----------------------------------------------------------------
export const mats = {};
export function initMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, vertexColors: true, ...o });
  mats.plastic = std({});
  mats.plasticBend = bendy(std({}));
  mats.matteBend = bendy(std({ roughness: 0.75 }));
  mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  mats.ghost = std({ transparent: true, opacity: 0.28, depthWrite: false });
}

// --- basic shapes (y goes from 0 up, centred on x and z) --------------------------
const geoCache = new Map();
const cached = (k, f) => { let g = geoCache.get(k); if (!g) { g = f(); geoCache.set(k, g); } return g; };

export function chamferBox(w, h, d, c = 0.06) {
  return cached(`cb${w},${h},${d},${c}`, () => {
    c = Math.min(c, w / 3, h / 3, d / 3);
    const half = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [];
    const id = (a, sx, sy, sz) => a * 8 + (sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0);
    for (let a = 0; a < 3; a++) for (let k = 0; k < 8; k++) {
      const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1];
      for (let i = 0; i < 3; i++) pos.push(s[i] * (half[i] - (i === a ? 0 : c)));
      for (let i = 0; i < 3; i++) nor.push(i === a ? s[i] : 0);
    }
    const v = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const tri = (p, q, r) => {
      const A = v(p), B = v(q), D = v(r), n = B.clone().sub(A).cross(D.clone().sub(A));
      if (n.dot(A.clone().add(B).add(D)) < 0) idx.push(p, r, q); else idx.push(p, q, r);
    };
    const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const m = (u, t) => { const q = [0, 0, 0]; q[a] = s; q[(a + 1) % 3] = u; q[(a + 2) % 3] = t; return id(a, ...q); };
      quad(m(-1, -1), m(1, -1), m(1, 1), m(-1, 1));
    }
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3;
      for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
        const m = (ax, t) => { const q = [0, 0, 0]; q[a] = sa; q[b] = sb; q[e] = t; return id(ax, ...q); };
        quad(m(a, -1), m(a, 1), m(b, 1), m(b, -1));
      } }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(id(0, sx, sy, sz), id(1, sx, sy, sz), id(2, sx, sy, sz));
    for (let i = 1; i < pos.length; i += 3) pos[i] += h / 2;
    return mk(pos, nor, idx);
  });
}
function mk(pos, nor, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx); return g;
}
// round things made by spinning a profile: [[radius, y, normalOut, normalUp], ...]
function lathe(profile, seg) {
  const pos = [], nor = [], idx = [], n = profile.length;
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2, cx = Math.cos(t), sz = Math.sin(t);
    for (const [r, y, no, nu] of profile) { pos.push(r * cx, y, r * sz); nor.push(no * cx, nu, no * sz); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) {
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    if (profile[j][0] > 1e-5) idx.push(a, b, c);
    if (profile[j + 1][0] > 1e-5) idx.push(b, d, c);
  }
  return mk(pos, nor, idx);
}
export const stud = (seg = 12, r = 0.3, h = 0.2) => cached(`st${seg},${r},${h}`, () => {
  const c = Math.min(0.045, h * 0.3); return lathe([[r, 0, 1, 0], [r, h - c, 1, 0], [r - c, h, 0, 1], [0, h, 0, 1]], seg); });
export const cylinder = (r, h, seg = 18) => cached(`cy${r},${h},${seg}`, () => {
  const c = Math.min(0.06, h * 0.2, r * 0.25); return lathe([[0, 0, 0, -1], [r - c, 0, 0, -1], [r, c, 1, 0], [r, h - c, 1, 0], [r - c, h, 0, 1], [0, h, 0, 1]], seg); });
export const cone = (r1, r2, h, seg = 18) => cached(`co${r1},${r2},${h},${seg}`, () => {
  const s = (r1 - r2) / h, l = Math.hypot(1, s); return lathe([[0, 0, 0, -1], [r1, 0, 0, -1], [r1, 0.001, 1 / l, s / l], [r2, h, 1 / l, s / l], [Math.max(0, r2 - 0.001), h, 0, 1], [0, h, 0, 1]], seg); });
export const ball = (r, seg = 16) => cached(`ba${r},${seg}`, () => {
  const p = [], m = Math.max(6, seg >> 1); for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + (i / m) * Math.PI; p.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  p[0][0] = 0; p[m][0] = 0; return lathe(p, seg); });
// soft, pillowy box for characters
export const soft = (w, h, d, r = 0.3, seg = 4) => cached(`so${w},${h},${d},${r},${seg}`, () => { const g = mergeVertices(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.02, h / 2.02, d / 2.02)).translate(0, h / 2, 0).deleteAttribute('uv')); g.clearGroups(); return g; });
// wedge: tall at the back (-z), low lip at the front (+z)
export const wedge = (w, h, d, lip = 0.18) => cached(`we${w},${h},${d},${lip}`, () => {
  const x = w / 2, z = d / 2, pos = [], nor = [], idx = [];
  const face = (pts) => { const a = new THREE.Vector3(...pts[0]), b = new THREE.Vector3(...pts[1]), c = new THREE.Vector3(...pts[2]);
    const n = b.sub(a).cross(c.sub(a)).normalize(), k = pos.length / 3; for (const p of pts) { pos.push(...p); nor.push(n.x, n.y, n.z); }
    for (let i = 1; i < pts.length - 1; i++) idx.push(k, k + i, k + i + 1); };
  const t = Math.min(0.2, d * 0.2);
  face([[-x, h, -z], [-x, h, -z + t], [x, h, -z + t], [x, h, -z]]);
  face([[-x, h, -z + t], [-x, lip, z], [x, lip, z], [x, h, -z + t]]);
  face([[-x, lip, z], [-x, 0, z], [x, 0, z], [x, lip, z]]);
  face([[x, h, -z], [x, 0, -z], [-x, 0, -z], [-x, h, -z]]);
  face([[-x, 0, -z], [-x, 0, z], [-x, lip, z], [-x, h, -z + t], [-x, h, -z]]);
  face([[x, h, -z], [x, h, -z + t], [x, lip, z], [x, 0, z], [x, 0, -z]]);
  face([[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]]);
  return mk(pos, nor, idx);
});

// --- coloured parts ----------------------------------------------------------------
const _c = new THREE.Color();
export function tint(g, color, shade = 1) {
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r * shade; a[i * 3 + 1] = _c.g * shade; a[i * 3 + 2] = _c.b * shade; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), S1 = new THREE.Vector3();
/* A part is a small array: [type, x, y, z, a, b, c, colour, options]
   'b' brick with studs  (a=width b=depth c=height)     't' tile without studs   'w' wedge
   'c' cylinder (a=radius b=height)   'k' cone (a=bottom radius b=top radius c=height)   'o' ball (a=radius)
   'r' soft rounded box (a=width b=depth c=height, r=roundness, studs=[[x,z],...])
   options: rx, ry, rz (degrees), sx, sy, sz, seg, sk (studs only on some cells) */
export function partGeo(p) {
  const [t, , , , a, b, c, col, o = {}] = p; let gs = [];
  if (t === 'b' || t === 't') {
    gs.push(chamferBox(a, c, b, o.ch ?? 0.055).clone());
    if (t === 'b') { const nx = Math.max(1, Math.round(a)), nz = Math.max(1, Math.round(b)), px = a / nx, pz = b / nz, sg = o.seg || 10;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (o.sk && !o.sk(i, j, nx, nz)) continue;
        gs.push(stud(sg).clone().translate((i - (nx - 1) / 2) * px, c, (j - (nz - 1) / 2) * pz)); } }
  } else if (t === 'w') gs.push(wedge(a, c, b, o.lip).clone());
  else if (t === 'c') gs.push(cylinder(a, b, o.seg || 18).clone());
  else if (t === 'k') gs.push(cone(a, b, c, o.seg || 18).clone());
  else if (t === 'o') gs.push(ball(a, o.seg || 16).clone());
  else if (t === 'r') { gs.push(soft(a, c, b, o.r ?? 0.35, o.seg || 3).clone()); if (o.studs) for (const [x, z] of o.studs) gs.push(stud(14, 0.3, 0.2).clone().translate(x, c - 0.02, z)); }
  const g = gs.length > 1 ? mergeGeometries(gs) : gs[0]; return tint(g, col);
}
export function partMatrix(p, out = new THREE.Matrix4()) {
  const o = p[8] || {}, D = Math.PI / 180; EU.set((o.rx || 0) * D, (o.ry || 0) * D, (o.rz || 0) * D);
  return out.compose(P.set(p[1], p[2], p[3]), Q.setFromEuler(EU), S1.set(o.sx || 1, o.sy || 1, o.sz || 1));
}
export function buildGeo(parts) { const g = mergeGeometries(parts.map((p) => partGeo(p).applyMatrix4(partMatrix(p, M)))); g.computeBoundingSphere(); return g; }
export function build(parts, mat = mats.plastic, shadow = true) { const m = new THREE.Mesh(buildGeo(parts), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; }

// --- wheels ---------------------------------------------------------------------------
export function wheel(r = 0.62, w = 0.5, hub = C.lgrey, tyre = C.black) {
  const g = cached(`wh${r},${w},${hub},${tyre}`, () => {
    const gs = [tint(cylinder(r, w, 22).clone(), tyre), tint(cylinder(r * 0.56, w + 0.06, 16).clone().translate(0, -0.03, 0), hub), tint(cylinder(r * 0.2, w + 0.16, 10).clone().translate(0, -0.08, 0), C.dgrey)];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; gs.push(tint(chamferBox(r * 0.2, w * 0.98, r * 0.14, 0.02).clone().translate(0, w * 0.01, r * 0.98).rotateY(a), tyre)); }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; gs.push(tint(chamferBox(r * 0.14, w + 0.12, r * 0.34, 0.02).clone().translate(0, -0.06, r * 0.36).rotateY(a), C.dgrey)); }
    return mergeGeometries(gs).translate(0, -w / 2, 0).rotateZ(Math.PI / 2);
  });
  const m = new THREE.Mesh(g, mats.plastic); m.castShadow = true; m.userData.r = r; return m;
}

// --- 3D letters -----------------------------------------------------------------------
function glyphShapes(ch) {
  return cached('gs' + ch, () => { const sp = new THREE.ShapePath();
    for (const c of GLYPHS.g[ch].c) {
      if (c[0] === 'M') sp.moveTo(c[1], c[2]); else if (c[0] === 'L') sp.lineTo(c[1], c[2]);
      else if (c[0] === 'Q') sp.quadraticCurveTo(c[1], c[2], c[3], c[4]); else if (c[0] === 'C') sp.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
    } return sp.toShapes(); });
}
/* text standing up in the xy plane, facing +z, centred on (0,0). size = height of a capital letter */
export function letterGeo(text, { size = 1, depth = 0.24, face = C.white, side = null, maxW = 0, spacing = 0.02, middle = 'auto' } = {}) {
  text = String(text).replace(/−/g, '-'); const key = `lt${text}|${size}|${depth}|${face}|${side}|${maxW}|${middle}`;
  return cached(key, () => {
    const k = size / 700, gs = []; let x = 0;
    for (const ch of text) { if (ch === ' ') { x += 260; continue; } const G = GLYPHS.g[ch]; if (!G) continue;
      const g = new THREE.ExtrudeGeometry(glyphShapes(ch), { depth: depth / k, curveSegments: 6, bevelEnabled: true, bevelThickness: Math.min(26, (depth / k) * 0.25), bevelSize: 14, bevelOffset: -10, bevelSegments: 2 });
      g.deleteAttribute('uv'); const n = g.attributes.position.count, col = new Float32Array(n * 3), A = new THREE.Color(face), B = side == null ? new THREE.Color(face).multiplyScalar(0.62) : new THREE.Color(side);
      const cap = g.groups[0].count; for (let i = 0; i < n; i++) { const q = i < cap ? A : B; col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.clearGroups(); g.translate(x, 0, 0); gs.push(g); x += G.a + spacing * 700; }
    const g = mergeGeometries(gs); g.computeBoundingBox(); const bb = g.boundingBox; let s = k; if (maxW) s = Math.min(k, maxW / (bb.max.x - bb.min.x));
    const cy = middle === 'x' || (middle === 'auto' && text.length > 1) ? 260 : (bb.max.y + bb.min.y) / 2;
    g.translate(-(bb.max.x + bb.min.x) / 2, -cy, 0); g.scale(s, s, k); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  });
}
export function letters(text, o = {}, mat = mats.plastic) { const m = new THREE.Mesh(letterGeo(text, o), mat); m.castShadow = true; return m; }

// --- number studs: n big studs in two rows (like a ten-frame), facing +z -------------------
export function dotSpots(n) { const out = [], cols = Math.ceil(n / 2), two = n > 3;
  if (!two) { for (let i = 0; i < n; i++) out.push([i - (n - 1) / 2, 0]); return { spots: out, w: n, h: 1 }; }
  for (let i = 0; i < n; i++) out.push([Math.floor(i / 2) - (cols - 1) / 2, i % 2 ? -0.5 : 0.5]); return { spots: out, w: cols, h: 2 }; }
export function dotsGeo(n, { w = 3, h = 2.4, color = C.yellow } = {}) {
  return cached(`dg${n},${w},${h},${color}`, () => { const { spots, w: cw, h: ch } = dotSpots(n), p = Math.min(w / (cw + 0.25), h / (ch + 0.25), 1.15);
    return mergeGeometries(spots.map(([x, y]) => tint(stud(18, 0.4 * p, 0.26 * p).clone().rotateX(Math.PI / 2).translate(x * p, y * p, 0), color))); });
}

// --- exploding bricks -----------------------------------------------------------------------
export class Bursts {
  constructor(scene, max = 420, mat = mats.plastic) {
    const g = tint(mergeGeometries([chamferBox(0.5, 0.36, 0.5, 0.04), stud(8, 0.16, 0.1).clone().translate(0, 0.36, 0)]).translate(0, -0.2, 0), 0xffffff);
    this.m = new THREE.InstancedMesh(g, mat, max); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.castShadow = true; this.max = max; this.i = 0; this.live = 0;
    this.p = Array.from({ length: max }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, wx: 0, wy: 0, wz: 0, s: 1, sy: 1, life: 0, max: 1, g: 20, floor: null }));
    M.makeScale(0, 0, 0); for (let i = 0; i < max; i++) { this.m.setMatrixAt(i, M); this.m.setColorAt(i, _c.set(0xffffff)); } scene.add(this.m);
  }
  burst(x, y, z, { n = 26, colors = BRIGHT, speed = 9, up = 5, size = 1, life = 1.5, g = 20, floor = null, spreadX = 0, spreadY = 0, vz = 0, flat = false } = {}) {
    for (let k = 0; k < n; k++) { const q = this.p[this.i], id = this.i; this.i = (this.i + 1) % this.max;
      const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 2 - 1), v = speed * (0.45 + Math.random() * 0.75);
      q.on = true; q.x = x + (Math.random() - 0.5) * spreadX; q.y = y + (Math.random() - 0.5) * spreadY; q.z = z; q.vx = Math.sin(e) * Math.cos(a) * v; q.vy = Math.cos(e) * v * 0.7 + up; q.vz = Math.sin(e) * Math.sin(a) * v + vz;
      q.rx = Math.random() * 6; q.ry = Math.random() * 6; q.rz = Math.random() * 6; q.wx = (Math.random() - 0.5) * 16; q.wy = (Math.random() - 0.5) * 16; q.wz = (Math.random() - 0.5) * 16;
      q.s = size * (0.6 + Math.random() * 0.8); q.sy = flat ? 0.3 : 1; q.life = q.max = life * (0.7 + Math.random() * 0.6); q.g = g; q.floor = floor;
      this.m.setColorAt(id, _c.set(colors[(Math.random() * colors.length) | 0])); }
    this.m.instanceColor.needsUpdate = true; this.live = Math.max(this.live, life * 1.4);
  }
  update(dt, scrollZ = 0) {
    if (this.live <= 0) { this.m.visible = false; return; } this.live -= dt; this.m.visible = true;
    for (let i = 0; i < this.max; i++) { const q = this.p[i]; if (!q.on) continue; q.life -= dt;
      if (q.life <= 0) { q.on = false; M.makeScale(0, 0, 0); this.m.setMatrixAt(i, M); continue; }
      q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt + scrollZ; q.rx += q.wx * dt; q.ry += q.wy * dt; q.rz += q.wz * dt;
      if (q.floor !== null && q.y < q.floor + 0.15 && q.vy < 0) { q.y = q.floor + 0.15; q.vy *= -0.42; q.vx *= 0.7; q.vz *= 0.7; q.wx *= 0.5; q.wy *= 0.5; q.wz *= 0.5; }
      const k = q.s * Math.min(1, q.life / (q.max * 0.3)); EU.set(q.rx, q.ry, q.rz); M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(EU), S1.set(k, k * q.sy, k)); this.m.setMatrixAt(i, M); }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
export { mergeGeometries };
