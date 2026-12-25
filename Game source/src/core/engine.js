// Renderer, lighting, sky, screen size, and the little script runner that sequences the game.
import * as THREE from 'three';
import { initMaterials, C } from './bricks.js';

export const V = { w: 390, h: 844, dpr: 2, portrait: true, reduce: false, sl: 0, sr: 0, st: 0, sb: 0 };
export let renderer, envTex;

export function initEngine(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  V.reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  initMaterials(); envTex = studioLight(); resize();
}
export function resize(forceDpr) {
  V.w = Math.max(1, window.innerWidth); V.h = Math.max(1, window.innerHeight); V.portrait = V.h >= V.w;
  const p = document.getElementById('inset'); if (p) { const c = getComputedStyle(p); V.sl = parseFloat(c.paddingLeft) || 0; V.sr = parseFloat(c.paddingRight) || 0; V.st = parseFloat(c.paddingTop) || 0; V.sb = parseFloat(c.paddingBottom) || 0; }
  V.dpr = forceDpr || Math.min(window.devicePixelRatio || 1, V.w * V.h > 900000 ? 1.75 : 2.25) * (V.q || 1);
  renderer.setPixelRatio(V.dpr); renderer.setSize(V.w, V.h, false);
}
// If a device is struggling, quietly lower the resolution so play stays smooth.
let slow = 0, fast = 0;
export function watchSpeed(dt) {
  if (dt > 1 / 38) { slow += dt; fast = 0; } else { fast += dt; slow = Math.max(0, slow - dt * 0.5); }
  if (slow > 2.5 && (V.q || 1) > 0.6) { V.q = (V.q || 1) * 0.85; slow = 0; resize(); }
}

// Soft-box reflections: this is what makes the bricks look like shiny plastic.
function studioLight() {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16);
  s.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float y=normalize(p).y;vec3 c=mix(vec3(.62,.72,.86),vec3(.34,.55,.95),smoothstep(0.,.9,y));c=mix(vec3(.46,.44,.42),c,smoothstep(-.25,.12,y));gl_FragColor=vec4(c*1.05,1.);}' })));
  const box = (x, y, z, w, h, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(3, 7, 3, 5, 4, 7); box(-6, 4, 2, 2.4, 5, 3.2); box(5, 3, -6, 5, 2, 2.4); box(-2, 5, -7, 4, 1.6, 2.4);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

// Big gradient sky. `space` adds stars.
export function makeSky({ top, mid, low, sun = null, stars = 0 }) {
  const u = { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, low: { value: new THREE.Color(low) }, sun: { value: new THREE.Color(sun || 0) }, sd: { value: new THREE.Vector3(0.35, 0.34, -0.87).normalize() }, sk: { value: sun ? 1 : 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,low,sun,sd;uniform float sk;varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(low,mid,smoothstep(-.12,.14,d.y));c=mix(c,top,smoothstep(.1,.75,d.y));float s=max(0.,dot(d,sd));c+=sun*sk*(pow(s,350.)*1.4+pow(s,14.)*.32);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.renderOrder = -10; const grp = new THREE.Group(); grp.add(m);
  if (stars) { const n = stars, a = new Float32Array(n * 3), c = new Float32Array(n * 3), q = new THREE.Color();
    for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, y = Math.random() * 1.7 - 0.7, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); a[i * 3] = Math.cos(t) * r * 380; a[i * 3 + 1] = y * 380; a[i * 3 + 2] = Math.sin(t) * r * 380; q.setHSL(0.55 + Math.random() * 0.25, 0.5, 0.75 + Math.random() * 0.25); q.toArray(c, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, vertexColors: true, sizeAttenuation: false, fog: false, depthWrite: false, transparent: true, opacity: 0.9 })); p.frustumCulled = false; p.renderOrder = -9; grp.add(p); }
  return grp;
}

export function addLights(scene, { sunColor = 0xfff1d6, sun = 2.6, sky = 0xcfe6ff, ground = 0x8a9a6a, amb = 0.55, env = 0.75, pos = [9, 18, 8], size = 22, far = 60, map = 1024 } = {}) {
  scene.environment = envTex; scene.environmentIntensity = env;
  const h = new THREE.HemisphereLight(sky, ground, amb); scene.add(h);
  const l = new THREE.DirectionalLight(sunColor, sun); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(map, map);
  const c = l.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 1; c.far = far; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 3;
  scene.add(l, l.target); return { hemi: h, sun: l };
}

// --- easing helpers ------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = { out: (t) => 1 - Math.pow(1 - t, 3), in: (t) => t * t * t, io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; } };
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// --- script runner ----------------------------------------------------------------------------
// Game flow is written as generators:  yield 1.5 (wait seconds), yield () => ready (wait until true), yield (next frame)
export class Script {
  constructor(gen) { this.g = gen; this.wait = 0; this.pred = null; this.done = false; }
  tick(dt) {
    if (this.done) return; let v;
    if (this.wait > 0) { this.wait -= dt; if (this.wait > 0) return; }
    if (this.pred) { v = this.pred(); if (!v) return; this.pred = null; }
    for (let i = 0; i < 50; i++) { const r = this.g.next(v); v = undefined; if (r.done) { this.done = true; return; }
      if (typeof r.value === 'number') { if (r.value <= 0) continue; this.wait = r.value; return; }
      if (typeof r.value === 'function') { v = r.value(); if (v) continue; this.pred = r.value; return; }
      return; }
  }
}

export const onDispose = [];
// Base class for every 3D screen.
export class Stage {
  constructor(app) { this.app = app; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900); this.scripts = []; this.tweens = []; this.t = 0; this.shake = 0; this.dead = false; }
  run(gen) { const s = new Script(gen); this.scripts.push(s); return s; }
  tween(dur, fn, e = ease.out, delay = 0) { const w = { t: -delay, dur, fn, e, done: false }; this.tweens.push(w); return w; }
  tick(dt) {
    this.t += dt;
    for (const w of this.tweens) { w.t += dt; if (w.t < 0) continue; const k = clamp(w.t / w.dur); w.fn(w.e(k), k); if (k >= 1) w.done = true; }
    if (this.tweens.some((w) => w.done)) this.tweens = this.tweens.filter((w) => !w.done);
    this.update(dt);
    for (const s of this.scripts) if (!this.dead) s.tick(dt);
    if (this.scripts.length > 6) this.scripts = this.scripts.filter((s) => !s.done);
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
  applyShake() { if (this.shake > 0 && !V.reduce) { const k = this.shake * this.shake * 0.5; this.camera.position.x += (Math.random() - 0.5) * k; this.camera.position.y += (Math.random() - 0.5) * k; } }
  update() {} layout() {} pointer() {}
  // frees graphics memory (shared shapes are simply uploaded again next time they are needed)
  dispose() { this.dead = true; this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); o.geometry?.dispose(); }); this.lights?.sun?.shadow?.map?.dispose(); for (const f of onDispose) f(); }
}
export { THREE, C };
