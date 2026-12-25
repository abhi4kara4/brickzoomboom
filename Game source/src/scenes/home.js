// The home screen world, the garage and the shelf of finished models.
import { Stage, THREE, V, makeSky, addLights, lerp, damp, ease, pick } from '../core/engine.js';
import { C, mats, build, buildGeo, Bursts, tint, stud, mergeGeometries } from '../core/bricks.js';
import { CARS, CAR_ORDER, MODELS, MODEL_ORDER, PAINTS, makeCar, wholeModel, scenery as S, spinWheels } from '../models.js';
import { screens } from '../ui.js';
import { say, voice, sfx, haptic, music } from '../core/audio.js';
import { store } from '../core/store.js';
import { trophies } from '../learn/brain.js';
import { crew } from '../heroes.js';

export class Home extends Stage {
  constructor(app) {
    super(app); music.play('home'); const s = this.scene; s.fog = new THREE.Fog(0xd8efff, 45, 120); s.add(makeSky({ top: 0x1f7ff0, mid: 0x86ccff, low: 0xeaf8ff, sun: 0xfff0b8 })); this.lights = addLights(s, { size: 17, far: 60, pos: [9, 18, 11] });
    const G = 0x5cc236, p = [['t', 0, -0.9, 0, 150, 150, 0.5, G, { ch: 0.001 }], ['b', 0, -0.4, 0, 16, 16, 0.4, 0x62cb3b, { seg: 10, sk: (i, j) => Math.hypot(i - 7.5, j - 7.5) > 5 }], ['c', 0, -0.02, 0, 4.9, 0.3, 0, C.dgrey, { seg: 48 }], ['c', 0, 0.2, 0, 4.5, 0.16, 0, C.yellow, { seg: 48 }], ['c', 0, 0.26, 0, 4.1, 0.16, 0, 0x56627a, { seg: 48 }]];
    p.push(...S.tree(-8.5, -9, 1.5), ...S.tree(9.5, -10, 1.7), ...S.tree(-14, -16, 1.9), ...S.pine(15, -18, 2), ...S.pine(-20, -24, 2.3), ...S.house(-22, -12, C.yellow, 1.3), ...S.house(23, -14, C.sky, 1.3), ...S.pine(6, -20, 2.1), ...S.tree(-3, -22, 1.8), ...S.bush(-7, 5, 1), ...S.bush(7, 5.5, 1.1), ...S.flower(-6, 7), ...S.flower(6.2, 7.4), ...S.flower(-4.4, 7.8), ...S.flower(4.6, 7.9), ...S.flower(-7.6, 1.5), ...S.flower(7.7, 1), ...S.windmill(13, -24)); s.add(build(p));
    const cl = []; for (const [x, y, z, k] of [[-22, 22, -50, 2.2], [18, 27, -60, 2.8], [2, 33, -70, 2.4], [-40, 30, -70, 3]]) cl.push(['b', x, y, z, 7 * k, 3 * k, 1.6 * k, C.white, { seg: 6 }], ['b', x + k, y + 1.6 * k, z, 4 * k, 2 * k, 1.3 * k, C.white, { seg: 6 }]); this.clouds = new THREE.Mesh(buildGeo(cl), mats.glow); s.add(this.clouds);
    this.rocket = wholeModel('rocket'); this.rocket.position.set(-12, -0.4, -26); this.rocket.scale.multiplyScalar(1.7); s.add(this.rocket); this.car = makeCar(store.s.car, store.s.name, store.s.paint[store.s.car]); this.car.scale.setScalar(0.92); this.car.position.y = 0.42; this.car.rotation.y = 2.5; s.add(this.car); this.bursts = new Bursts(s, 80); this.layout(); this.update(0);
  }
  layout() { const c = this.camera, a = V.w / V.h; c.aspect = a; c.fov = a < 0.7 ? 50 : a < 1 ? 42 : 36; c.updateProjectionMatrix(); this.placeCrew(); }
  // Bix and Lug on either side of the car, Nim hovering above
  placeCrew(first = false) {
    const a = V.w / V.h, b = document.querySelector('#home .bottom')?.getBoundingClientRect(), base = b ? b.top - V.h * 0.012 : V.h * (a < 1 ? 0.68 : 0.58); let P;
    if (a < 1.6) { const px = Math.min(V.h * (a < 1 ? 0.17 : 0.25), V.w * 0.34), m = a < 1 ? 0 : V.w * 0.05; P = { bix: [m + px * 0.46, base, px], lug: [V.w - m - px * 0.56, base, px * 1.12] }; } else { const px = V.h * 0.4, y = V.h * 0.94; P = { bix: [Math.max(px * 0.45 + V.sl, (b ? b.left : V.w * 0.2) - px * 0.5), y, px], lug: [Math.min(V.w - px * 0.6 - V.sr, (b ? b.right : V.w * 0.8) + px * 0.62), y, px * 1.1] }; }
    for (const [id, [x, y, px]] of Object.entries(P)) if (first) crew.enter(id, { x, y, px, from: id === 'bix' ? 'roll' : 'right', act: 'wave', delay: id === 'bix' ? 0.1 : 0.35 }); else if (crew.has(id)) crew.put(crew.get(id), x, y, px);
  }
  pointer(t, x, y) { if (t !== 'down') return; const h = crew.hit(x, y); if (h) { h.do(['cheer', 'spin', 'dance', 'fist'][(this.n = (this.n || 0) + 1) % 4], 1.6); sfx('pop'); haptic('light'); voice.say(`h${h.id[0]}_${this.n < 3 ? 'hi' : ['hi', 'go', 'y4', 'y2'][this.n % 4]}`); return; } const q = this.car.position.clone(); q.y += 1.3; q.project(this.camera); if (Math.hypot(x - (q.x * 0.5 + 0.5) * V.w, y - (0.5 - q.y * 0.5) * V.h) < Math.max(64, V.h * 0.15)) { this.hop = 1; sfx('honk'); haptic('light'); } }
  update(dt) { if (!this.met && document.getElementById('home')) { this.met = true; this.placeCrew(true); } this.restT = (this.restT || 0) + dt; if (this.restT > 5) { this.restT = 0; for (const h of crew.on) if (h.act === 'wave' || h.t > 6) h.do(pick(['idle', 'idle', 'wave', 'dance', 'hero']), 2.4); }
    this.car.rotation.y += dt * 0.5; spinWheels(this.car, dt * 2); if (this.hop > 0) this.hop -= dt * 1.6; this.car.position.y = 0.42 + Math.abs(Math.sin(Math.max(0, this.hop || 0) * 9)) * 1.2 * Math.max(0, this.hop || 0); this.clouds.position.x = Math.sin(this.t * 0.06) * 6; const c = this.camera, p = V.portrait; const w = V.w / V.h, [y, z, l] = w < 0.7 ? [8.4, 24.5, 1.75] : w < 1 ? [8.4, 25, 1.7] : w < 1.6 ? [7, 22, 0.6] : [7.7, 25.5, -0.3]; c.position.set(Math.sin(this.t * 0.22) * 1.6, y, z); c.lookAt(0, l, 0); this.bursts.update(dt); }
}

// kind: 'cars' or 'models'
export class Gallery extends Stage {
  constructor(app, kind, focus = null, reveal = false) {
    super(app); music.play('home'); this.kind = kind; this.ids = kind === 'cars' ? CAR_ORDER : MODEL_ORDER; this.i = Math.max(0, this.ids.indexOf(focus ?? (kind === 'cars' ? store.s.car : this.ids.find((m) => store.s.models[m])))); const s = this.scene; s.add(makeSky(kind === 'cars' ? { top: 0x101a4a, mid: 0x27408f, low: 0x4f7fe0, sun: 0 } : { top: 0x3a1470, mid: 0x7a35c4, low: 0xc98bff, sun: 0 })); addLights(s, { size: 13, far: 50, pos: [6, 16, 12], sun: 2.9, amb: 0.7, env: 0.85 });
    const fl = kind === 'cars' ? 0x2b438f : 0x6a32b0; const p = [['t', 0, -1.3, 0, 90, 90, 0.5, fl, { ch: 0.001 }], ['c', 0, -0.8, 0, 7, 0.45, 0, C.white, { seg: 56 }], ['c', 0, -0.4, 0, 6.5, 0.3, 0, C.yellow, { seg: 56 }], ['c', 0, -0.2, 0, 6.1, 0.2, 0, C.dgrey, { seg: 56 }]]; for (let k = 0; k < 9; k++) { const a = -1.25 + (k / 8) * 2.5, x = Math.sin(a) * 19, z = -Math.cos(a) * 19 + 2, col = [C.red, C.orange, C.yellow, C.lime, C.sky, C.blue, C.purple, C.pink, C.red][k]; for (let j = 0; j < 5; j++) p.push(['b', x, -0.8 + j * 1.6, z, 3.4, 1.4, 1.55, (j + k) % 2 ? col : C.white, { seg: 8, ry: (-a * 180) / Math.PI }]); } s.add(build(p)); const sg = tint(stud(16, 0.6, 0.25).clone(), fl), st = []; for (let x = -12; x <= 12; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x * 2, z * 2) > 7.6) st.push(sg.clone().translate(x * 2, -0.82, z * 2 + 2)); const sm = new THREE.Mesh(mergeGeometries(st), mats.plastic); sm.receiveShadow = true; s.add(sm);
    this.bursts = new Bursts(s, 220); this.dark = new THREE.MeshStandardMaterial({ color: 0x18204a, roughness: 0.6 }); this.gal = screens.gallery({ count: this.ids.length, onMove: (d) => this.move(d), onPick: () => {}, onHome: () => app.home() }); this.layout(); this.show(0); if (reveal) this.run(this.revealed()); else this.run(say(kind === 'cars' ? 'l_pick_car' : 'l_models'));
  }
  open(id) { const c = CARS[id]; return this.kind === 'cars' ? (c.cup ? trophies() >= c.cup || !!store.s.won?.[id] : store.s.gold >= c.need) : !!store.s.models[id]; }
  show(d) {
    const id = this.ids[this.i], ok = this.open(id), old = this.cur; if (old) { const x0 = old.position.x; this.tween(0.3, (t) => { old.position.x = lerp(x0, -d * 26, t); if (t >= 1) this.scene.remove(old); }, ease.in); }
    const m = this.kind === 'cars' ? makeCar(id, store.s.name, ok ? store.s.paint[id] : 0) : wholeModel(id); if (this.kind === 'cars') m.scale.setScalar(1.12); m.rotation.y = this.kind === 'cars' ? 2.5 : 0.5; if (!ok) m.traverse((o) => { if (o.isMesh) o.material = this.dark; }); this.scene.add(m); this.cur = m; this.ok = ok; m.position.set(d * 26, 0, 0); this.tween(d ? 0.45 : 0.01, (t) => { m.position.x = lerp(d * 26, 0, t); }, ease.back, d ? 0.12 : 0);
    this.gal.set(this.i, ok ? (this.kind === 'cars' ? screens.carBtns() : '') : this.kind === 'cars' ? (CARS[id].cup ? screens.needRow(CARS[id].cup - trophies(), true) : screens.needRow(CARS[id].need - store.s.gold)) : screens.needRow('?').replace(/<span class="gb brick"><\/span><span>\?<\/span>/, `<span>Build it!</span>`), () => { store.s.car = id; store.save(); sfx('honk'); haptic('success'); this.hop = 1; this.bursts.burst(0, 4, 0, { n: 40, speed: 8, up: 8, size: 0.7, floor: -0.2 }); this.run(this.leave()); }, () => this.paint());
  }
  paint() {
    const id = this.ids[this.i], open = PAINTS.filter((p) => store.s.coins >= p.at).length, next = PAINTS[open]; voice.stop(); if (open < 2) { sfx('bonk'); this.run(say('l_more_coins')); this.gal.tip(next.at - store.s.coins); return; }
    const k = ((store.s.paint[id] || 0) + 1) % open; store.s.paint[id] = k; store.save(); const old = this.cur, m = makeCar(id, store.s.name, k); m.scale.copy(old.scale); m.rotation.copy(old.rotation); m.position.copy(old.position); this.scene.remove(old); this.scene.add(m); this.cur = m; this.hop = 0.6; sfx('snap'); sfx('star', k % 4); haptic('medium'); this.bursts.burst(0, 3, 0, { n: 36, colors: [PAINTS[k].c ?? C.red, C.white], speed: 8, up: 6, size: 0.6, floor: -0.2 }); if (k === open - 1 && next) this.gal.tip(next.at - store.s.coins); this.run(say('l_paint'));
  }
  *leave() { yield 0.9; this.app.home(); }
  *revealed() { sfx('unlock'); haptic('success'); yield 0.3; for (let k = 0; k < 3; k++) { this.bursts.burst((k - 1) * 4, 5, 0, { n: 55, speed: 9, up: 9, size: 0.75, floor: -0.2, life: 2 }); yield 0.15; } this.hop = 1; yield* say('l_new_car'); }
  move(d) { this.i = (this.i + d + this.ids.length) % this.ids.length; sfx('whoosh'); this.show(d); voice.stop(); if (!this.ok && this.kind === 'cars') this.run(say(CARS[this.ids[this.i]].cup ? 'l_locked_cup' : 'l_locked')); }
  layout() { const c = this.camera, a = V.w / V.h; c.aspect = a; c.fov = a < 0.7 ? 56 : a < 1 ? 46 : 36; c.updateProjectionMatrix(); }
  pointer(t, x, y) { if (t === 'cancel') { this.dn = null; this.held = false; } else if (t === 'down') this.dn = { x, y, r: this.cur.rotation.y }; else if (t === 'move' && this.dn) { this.held = true; this.cur.rotation.y = this.dn.r + (x - this.dn.x) * 0.012; } else if (t === 'up') { if (this.dn && Math.hypot(x - this.dn.x, y - this.dn.y) < 12 && this.ok) { this.hop = 1; sfx(this.kind === 'cars' ? 'honk' : { roar: 'roar', dance: 'beepboop' }[MODELS[this.ids[this.i]].end] || 'pop'); } this.dn = null; this.held = false; } }
  update(dt) { if (!this.held) this.cur.rotation.y += dt * 0.55; this.hop = Math.max(0, (this.hop || 0) - dt * 1.5); this.cur.position.y = Math.abs(Math.sin(this.hop * 9)) * 2 * this.hop; this.bursts.update(dt); const c = this.camera, p = V.portrait, tall = this.kind === 'models'; this.cx = damp(this.cx ?? 0, 0, 3, dt); c.position.set(0, tall ? 7.8 : 7.6, p ? (tall ? 24 : 27) : 21); c.lookAt(0, tall ? 2.6 : p ? 0.4 : 0.4, 0); }
}
export { pick };
