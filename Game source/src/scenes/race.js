// RACE: steer a brick car through the gate with the right letter, word or number.
// The car waits politely at the gates, so there is never time pressure, and a miss just bounces.
import { Stage, THREE, V, makeSky, addLights, clamp, lerp, damp, ease, pick, shuffle } from '../core/engine.js';
import { C, BRIGHT, bend, mats, build, buildGeo, Bursts, stud, cylinder, tint, mergeGeometries } from '../core/bricks.js';
import { makeCar, spinWheels, CAR_ORDER, scenery as S, one, rnd } from '../models.js';
import { board, BOARD } from '../panel.js';
import { hud, fx } from '../ui.js';
import { voice, say, sfx, engine, haptic, music } from '../core/audio.js';
import { store } from '../core/store.js';
import { plan, examPlan, record, introduce, voiceOf } from '../learn/brain.js';
import { ask, help, cheer } from '../learn/coach.js';
import { sayIt, speakMode } from '../learn/speak.js';
import { ending } from '../finale.js';

const LANE = 4.4, LEN = 40, NCH = 6, CRUISE = 25, BOOST = 47;
let HOLD = 15;
const THEMES = {
  meadow: { sky: { top: 0x1f7ff0, mid: 0x86ccff, low: 0xeaf8ff, sun: 0xfff0b8 }, fog: 0xd3edff, ground: 0x5cc236, road: 0x56627a, kerb: [C.red, C.white], light: {}, far: 0x7fcf7a,
    s: () => [() => S.tree(...at(11, 30), rnd(0.9, 1.5)), () => S.tree(...at(11, 30), rnd(0.9, 1.5)), () => S.house(...at(17, 26)), () => S.bush(...at(9.5, 16)), () => S.flower(...at(9, 14)), () => S.flower(...at(9, 14)), () => S.pine(...at(16, 34), rnd(1.1, 1.7)), () => S.flower(...at(9, 14))] },
  desert: { sky: { top: 0x2a8fe0, mid: 0xffd9a0, low: 0xfff0d2, sun: 0xffd48a }, fog: 0xffe6bf, ground: 0xf2c163, road: 0x6b5a5e, kerb: [C.orange, C.white], light: { sunColor: 0xffe0b0, ground: 0xc98a4a }, far: 0xe08a52,
    s: () => [() => S.cactus(...at(10, 24), rnd(0.9, 1.5)), () => S.cactus(...at(10, 24), rnd(0.9, 1.4)), () => S.mesa(...at(20, 34), rnd(0.9, 1.4)), () => S.rock(...at(10, 20), C.clay, rnd(0.8, 1.6)), () => S.rock(...at(10, 26), C.orange), () => S.mesa(...at(24, 36), rnd(1, 1.6))] },
  snow: { sky: { top: 0x2f79d8, mid: 0xa9d8ff, low: 0xf4fbff, sun: 0xffffff }, fog: 0xe9f5ff, ground: 0xf3f8ff, road: 0x5d6d8c, kerb: [C.sky, C.white], light: { ground: 0xbfd6f5, sun: 2.2, amb: 0.7 }, far: 0xcfe4fb,
    s: () => [() => S.pine(...at(10, 30), rnd(1, 1.7), C.green, C.white), () => S.pine(...at(10, 30), rnd(1, 1.7), C.teal, C.white), () => S.pine(...at(10, 30), rnd(1, 1.7), C.green, C.white), () => S.snowman(...at(10, 16)), () => S.house(...at(18, 28), C.red), () => S.rock(...at(9.5, 18), C.ice, 1.2)] },
  moon: { sky: { top: 0x0b0a35, mid: 0x3b1f7a, low: 0x8a4fd0, sun: 0xffb0ff, stars: 700 }, fog: 0x4a2a8c, ground: 0x6a55b8, road: 0x33305e, kerb: [C.pink, C.sky], light: { sunColor: 0xe9dcff, sky: 0xb9a4ff, ground: 0x5a3fa8, sun: 2.3, amb: 0.9 }, far: 0x5a42a8,
    s: () => [() => S.crystal(...at(10, 26), rnd(0.9, 1.7)), () => S.crystal(...at(10, 26), rnd(0.9, 1.7)), () => S.rock(...at(10, 28), 0x8f7ad6, rnd(1, 2)), () => S.rock(...at(10, 20), 0x7b66c4, 1), () => S.crystal(...at(10, 30), rnd(1, 2))] },
  // three more tracks, opened by trophies
  beach: { sky: { top: 0x1484f0, mid: 0x7fd8ff, low: 0xfdf6d8, sun: 0xfff0b8 }, fog: 0xdaf3ff, ground: 0xf7dfa0, road: 0x6a6f86, kerb: [C.sky, C.white], light: { ground: 0xe8c88a }, far: 0x3fb2f0,
    s: () => [() => palm(...at(10, 26), rnd(0.9, 1.4)), () => palm(...at(10, 26), rnd(0.9, 1.4)), () => palm(...at(18, 32), rnd(1.1, 1.6)), () => brolly(...at(10, 18)), () => beachBall(...at(9.5, 16)), () => sandCastle(...at(12, 22)), () => S.rock(...at(12, 28), C.tan, rnd(0.8, 1.4))] },
  candy: { sky: { top: 0x8a5cf0, mid: 0xffa9dd, low: 0xfff0f8, sun: 0xffe0f4 }, fog: 0xffdcf0, ground: 0xffc2de, road: 0x8a5a9e, kerb: [C.red, C.white], light: { sunColor: 0xfff0fa, ground: 0xd98ab8 }, far: 0xc9a0f5,
    s: () => [() => lolly(...at(10, 24), rnd(0.9, 1.4)), () => lolly(...at(10, 24), rnd(0.9, 1.4)), () => lolly(...at(14, 32), rnd(1.1, 1.7)), () => gum(...at(9.5, 18), rnd(0.8, 1.6)), () => gum(...at(9.5, 26), rnd(0.8, 1.8)), () => cone(...at(16, 30), rnd(1, 1.5)), () => gum(...at(9.5, 18), rnd(0.7, 1.2))] },
  city: { sky: { top: 0x0a1040, mid: 0x26409a, low: 0x7d6ce0, sun: 0xffd9a0, stars: 500 }, fog: 0x3a4aa0, ground: 0x36406e, road: 0x2a3054, kerb: [C.yellow, C.sky], light: { sunColor: 0xdfe6ff, sky: 0xaab8ff, ground: 0x3a4488, sun: 2.2, amb: 0.95 }, far: 0x2c3a86,
    s: () => [() => block(...at(17, 24)), () => block(...at(17, 24)), () => block(...at(26, 34)), () => lamp(-9.4, rnd(-16, 16)), () => lamp(9.4, rnd(-16, 16)), () => S.bush(...at(10, 14), 1, C.teal), () => block(...at(18, 30))] },
  // up in the clouds, for flying
  sky: { fly: true, sky: { top: 0x0f5be0, mid: 0x3fa4ff, low: 0xb9e2ff, sun: 0xfff3c0 }, fog: 0xa9d8ff, ground: 0xffffff, road: 0xffffff, kerb: [C.white, C.white], light: { ground: 0xa9cdf5, amb: 0.75 }, far: 0xeaf6ff,
    s: () => [() => puff(...at(10, 26), rnd(-6, -2), rnd(0.9, 1.6)), () => puff(...at(12, 34), rnd(-2, 6), rnd(0.8, 1.6)), () => puff(rnd(-9, 9), rnd(-18, 18), rnd(-12, -9), rnd(1.2, 2)), () => balloon(...at(10, 24), rnd(-1, 6)), () => balloon(...at(16, 34), rnd(-3, 8)), () => isle(...at(15, 26), rnd(-6, -3)), () => (bows++ % 3 === 0 ? rainbow(rnd(-12, 12)) : isle(...at(18, 32), rnd(-9, -5)))] },
  // the stadium, for champion tests
  arena: { arena: true, sky: { top: 0x0d1a55, mid: 0x3558c8, low: 0xffb86b, sun: 0xffe2a8, stars: 160 }, fog: 0x7f8fd8, ground: 0x2f7fe0, road: 0x39406b, kerb: [C.gold, C.white], light: { sunColor: 0xfff0cf, amb: 0.75 }, far: 0x4a64c9,
    s: () => [() => stand(-1), () => stand(1), () => pole(-9.6, -10), () => pole(9.6, 10), () => pole(-9.6, 10), () => pole(9.6, -10)] },
};
// things for the new tracks
function palm(x, z, s) { const o = [], c = 0xb07a42; for (let i = 0; i < 5; i++) o.push(['c', x + i * i * 0.05 * s, i * 0.95 * s, z, (0.42 - i * 0.03) * s, 0.98 * s, 0, i % 2 ? c : C.brown, { seg: 12 }]); const X = x + 1.05 * s, Y = 4.8 * s; for (let k = 0; k < 6; k++) { const a = k * 60; o.push(['w', X + Math.sin((a * Math.PI) / 180) * 1.35 * s, Y - 0.35 * s, z + Math.cos((a * Math.PI) / 180) * 1.35 * s, 0.95 * s, 2.6 * s, 0.62 * s, k % 2 ? C.green : C.lime, { ry: a + 180 }]); } o.push(['o', X, Y, z, 0.36 * s, 0, 0, C.brown], ['o', X + 0.4 * s, Y - 0.3 * s, z + 0.3 * s, 0.3 * s, 0, 0, C.brown]); return o; }
function brolly(x, z) { const c = one([C.red, C.blue, C.orange, C.pink]); return [['c', x, 0, z, 0.12, 3.6, 0, C.white], ['k', x, 3.1, z, 2.3, 0.2, 1.2, c, { seg: 8 }], ['o', x, 4.4, z, 0.2, 0, 0, C.yellow], ['t', x + 1.7, 0, z, 1.3, 3, 0.2, C.white], ['t', x + 1.7, 0.2, z, 1.3, 3, 0.1, c]]; }
function beachBall(x, z) { const r = 0.95; return [['o', x, r, z, r, 0, 0, C.white, { seg: 18 }], ['c', x, r - 0.22, z, r * 1.01, 0.44, 0, one([C.red, C.blue, C.orange]), { seg: 24 }], ['c', x, r * 1.86, z, 0.34, 0.12, 0, C.yellow]]; }
function sandCastle(x, z) { const c = 0xe9c983; return [['b', x, 0, z, 4, 4, 1.4, c, { seg: 6 }], ...[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].flatMap(([a, b]) => [['c', x + a, 0, z + b, 0.7, 2.6, 0, c, { seg: 14 }], ['k', x + a, 2.6, z + b, 0.8, 0.05, 1, C.orange, { seg: 14 }]]), ['c', x, 1.4, z, 0.8, 1.8, 0, c, { seg: 14 }], ['k', x, 3.2, z, 0.95, 0.05, 1.3, C.red, { seg: 14 }]]; }
function lolly(x, z, s) { const c = one([C.red, C.orange, C.lime, C.sky, C.purple]); return [['c', x, 0, z, 0.16 * s, 3.4 * s, 0, C.white], ['c', x, 4.4 * s, z - 0.3 * s, 1.5 * s, 0.6 * s, 0, c, { rx: 90, seg: 26 }], ['c', x, 4.4 * s, z - 0.36 * s, 1.0 * s, 0.72 * s, 0, C.white, { rx: 90, seg: 24 }], ['c', x, 4.4 * s, z - 0.42 * s, 0.55 * s, 0.84 * s, 0, c, { rx: 90, seg: 20 }]]; }
function gum(x, z, s) { const c = one([C.pink, C.lime, C.sky, C.yellow, C.orange, C.purple]); return [['c', x, 0, z, 1.0 * s, 0.6 * s, 0, c, { seg: 20 }], ['o', x, 0.6 * s, z, 1.0 * s, 0, 0, c, { seg: 20 }], ['o', x, 1.55 * s, z, 0.24 * s, 0, 0, C.white]]; }
function cone(x, z, s) { return [['k', x, 0, z, 0.3 * s, 1.1 * s, 2.4 * s, 0xe0a35a, { seg: 16 }], ['o', x, 3.0 * s, z, 1.35 * s, 0, 0, C.white, { seg: 18 }], ['o', x, 4.5 * s, z, 1.05 * s, 0, 0, C.pink, { seg: 18 }], ['o', x, 5.7 * s, z, 0.34 * s, 0, 0, C.red]]; }
function block(x, z) { const h = 3 + ((Math.random() * 5) | 0), c = one([0x4a5fc8, 0x6a4bc0, 0x3f7ab8, 0xb8506e, 0x3e9a8c]), o = [], f = x > 0 ? -1 : 1; for (let i = 0; i < h; i++) { o.push(['b', x, i * 1.9, z, 6, 6, 1.9, i % 2 ? c : new THREE.Color(c).multiplyScalar(0.86).getHex(), { seg: 4, sk: () => i === h - 1 }]); for (const d of [-1.8, 0, 1.8]) if (Math.random() < 0.75) o.push(['t', x + f * 3.02, i * 1.9 + 0.5, z + d, 0.1, 1, 1, one([C.yellow, 0xffe9a0, C.sky]), { ch: 0.02 }]); } return o; }
function lamp(x, z) { const f = x > 0 ? -1 : 1; return [['c', x, 0, z, 0.16, 5.2, 0, C.dgrey], ['t', x + f * 0.8, 5.1, z, 1.8, 0.2, 0.2, C.dgrey], ['o', x + f * 1.6, 4.95, z, 0.42, 0, 0, C.yellow], ['b', x, 0, z, 0.9, 0.9, 0.5, C.navy, { seg: 8, sk: () => 0 }]]; }
// things that only the sky and the stadium have
let bows = 0; // one rainbow for every three stretches of sky
function puff(x, z, y, k) { return [['b', x, y, z, 7 * k, 5 * k, 1.8 * k, C.white, { seg: 6 }], ['b', x + 1.2 * k, y + 1.7 * k, z - 0.4 * k, 4 * k, 3 * k, 1.5 * k, C.white, { seg: 6 }], ['b', x - 2.4 * k, y + 1.0 * k, z + 0.6 * k, 3 * k, 3 * k, 1.5 * k, 0xe9f4ff, { seg: 6 }]]; }
function balloon(x, z, y) { const c = one([C.red, C.orange, C.purple, C.lime, C.pink]); return [['o', x, y + 5, z, 2.6, 0, 0, c, { seg: 18, sy: 1.12 }], ['c', x, y + 4.3, z, 2.66, 0.7, 0, C.yellow, { seg: 24 }], ['k', x, y + 1.9, z, 0.7, 1.9, 1.3, c, { seg: 16 }], ['b', x, y - 0.4, z, 2, 2, 1.2, C.brown, { seg: 10 }], ['c', x - 0.8, y + 0.7, z, 0.07, 1.5, 0, C.dgrey], ['c', x + 0.8, y + 0.7, z, 0.07, 1.5, 0, C.dgrey]]; }
function isle(x, z, y) { return [['k', x, y - 4.2, z, 1.0, 5.2, 4.2, C.brown, { seg: 18 }], ['c', x, y, z, 5.4, 0.8, 0, 0x5cc236, { seg: 26 }], ...S.tree(x - 1.6, z, 0.95).map((p) => lift(p, y + 0.8)), ...S.house(x + 1.9, z + 0.4, C.yellow, 0.62).map((p) => lift(p, y + 0.8))]; }
function rainbow(z) { const o = []; [C.red, C.orange, C.yellow, C.lime, C.sky, C.purple].forEach((c, i) => { const R = 15.5 - i * 0.95, n = 22; for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI; o.push(['t', Math.cos(a) * R, Math.sin(a) * R - 3.4, z, (Math.PI * R) / n + 0.12, 0.8, 0.92, c, { ch: 0.02, rz: (a * 180) / Math.PI - 90 }]); } }); return o; }
const lift = (p, y) => { const q = p.slice(); q[2] += y; return q; };
function stand(s) { const o = []; for (let r = 0; r < 5; r++) { o.push(['b', s * (13 + r * 2.4), -0.3, 0, 2.4, 39, 1.6 + r * 1.5, r % 2 ? C.navy : C.blue, { seg: 4, sk: () => 0 }]); for (let i = 0; i < 13; i++) if (Math.random() < 0.9) { const z = -18 + i * 3 + rnd(-0.5, 0.5), y = 1.3 + r * 1.5, c = one(BRIGHT); o.push(['b', s * (13 + r * 2.4), y, z, 1.3, 1.1, 1.1, c, { seg: 6, sk: () => 0 }], ['o', s * (13 + r * 2.4), y + 1.6, z, 0.62, 0, 0, one([C.yellow, C.tan, C.brown]), { seg: 10 }]); } } return o; }
function pole(x, z) { return [['c', x, 0, z, 0.22, 9, 0, C.lgrey], ['t', x, 7.2, z + 1.6, 0.14, 3, 1.8, one([C.red, C.gold, C.lime, C.pink])], ['o', x, 9.2, z, 0.4, 0, 0, C.gold]]; }
const at = (a, b) => [(Math.random() < 0.5 ? -1 : 1) * rnd(a, b), rnd(-18, 18)];
const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), s3 = new THREE.Vector3();

export class Race extends Stage {
  constructor(app, theme, { fly = false, exam = null } = {}) {
    super(app); const T = THEMES[theme] || THEMES.meadow; this.theme = T; this.fly = fly; this.exam = exam; this.plan = exam ? examPlan(exam) : plan(fly ? 'fly' : 'race'); this.lift = fly ? 2.6 : 0; music.play('race');
    this.scene.fog = new THREE.Fog(T.fog, 70, 205); this.sky = makeSky(T.sky); this.scene.add(this.sky); this.lights = addLights(this.scene, { size: 24, far: 70, pos: [10, 22, 9], ...T.light }); this.lights.sun.target.position.set(0, 0, -10);
    this.dist = 0; this.v = 0; this.speedT = 0; this.boost = 0; this.lane = 1; this.x = 0; this.y = 0; this.vy = 0; this.coins = 0; this.place = 4; this.gates = null; this.items = []; this.rivals = []; this.bx = 0; this.camK = 0;
    this.makeTrack(); this.makeCoins(); this.bursts = new Bursts(this.scene, 460, mats.plasticBend);
    this.car = this.addCar(store.s.car, store.s.name, store.s.paint[store.s.car]); this.scene.add(this.car); if (fly) this.addWings(this.car); this.rig = 0; this.lines = this.makeLines(); this.arrow = build([['k', 0, 0, 0, 0.02, 1.0, 1.1, C.yellow], ['c', 0, 1.1, 0, 0.42, 1.0, 0, C.yellow]], mats.plasticBend, false); this.arrow.visible = false; this.scene.add(this.arrow);
    this.layout(); this.update(0); this.flowS = this.run(this.flow());
  }
  addCar(id, name = '', paint = 0) { const c = makeCar(id, name, paint); c.traverse((o) => { if (o.isMesh && o.material === mats.plastic) o.material = mats.plasticBend; }); return c; }
  // folding wings and little jets turn any car into a flyer
  addWings(car) {
    const w = (s) => { const g = new THREE.Group(); g.add(build([['w', s * 2.3, 0, 0.6, 3.0, 4.2, 0.36, C.sky, { ry: s > 0 ? -90 : 90 }], ['t', s * 1.7, 0.02, 0.5, 2.6, 2.6, 0.32, C.white], ['c', s * 2.6, 0.1, 1.9, 0.5, 2.2, 0, C.red, { rx: -90 }], ['k', s * 2.6, 0.1, 2.9, 0.1, 0.42, 1.2, C.yellow, { rx: 90 }]], mats.plasticBend)); g.position.set(s * 1.7, 1.5, 0.4); g.scale.setScalar(0.01); car.userData.body.add(g); return g; };
    this.wings = [w(-1), w(1)];
  }
  openWings() { this.wings?.forEach((g) => this.tween(0.6, (t) => g.scale.setScalar(Math.max(0.01, t)), ease.back)); sfx('snap'); }
  // ---- building the world -------------------------------------------------------------------
  makeTrack() {
    const T = this.theme, road = []; const r2 = new THREE.Color(T.road).multiplyScalar(0.94).getHex();
    if (T.fly) { for (const x of [-1, 0, 1]) for (let i = 0; i < 4; i++) road.push(['t', x * LANE, -0.32, -15 + i * 10, 0.3, 3.4, 0.07, 0xffffff, { ch: 0.03 }]); }
    else { for (let i = 0; i < 10; i++) for (let l = -1; l <= 1; l++) road.push(['t', l * LANE, -0.4, -18 + i * 4, LANE - 0.05, 3.95, 0.4, (i + l) % 2 ? T.road : r2, { ch: 0.05 }]);
    for (let i = 0; i < 8; i++) for (const x of [-LANE / 2, LANE / 2]) road.push(['t', x, 0, -17.5 + i * 5, 0.26, 2.2, 0.05, C.white, { ch: 0.02 }]);
    for (let i = 0; i < 10; i++) for (const x of [-1, 1]) road.push(['b', x * (LANE * 1.5 + 0.62), -0.3, -18 + i * 4, 1.1, 3.96, 0.72, T.kerb[i % 2], { seg: 8 }]);
    for (const x of [-1, 1]) road.push(['t', x * 47.8, -0.55, 0, 80, LEN, 0.5, T.ground, { ch: 0.001 }]); }
    const g0 = buildGeo(road), sg = tint(stud(8, 0.62, 0.3).clone(), new THREE.Color(T.ground).multiplyScalar(0.985).getHex()), ss = []; if (!T.fly && !T.arena) for (const x of [-1, 1]) for (let c = 0; c < 5; c++) for (let i = 0; i < 20; i++) ss.push(sg.clone().translate(x * (9.2 + c * 2), -0.05, -19 + i * 2));
    const rg = mergeGeometries([g0, ...ss]); rg.computeBoundingSphere(); this.roadM = []; this.scnM = []; this.scnG = [0, 1, 2].map(() => { const parts = []; for (const f of T.s()) parts.push(...f()); if (!T.arena) for (const f of shuffle(T.s()).slice(0, 4)) parts.push(...f()); return buildGeo(parts); });
    for (let i = 0; i < NCH; i++) { const a = new THREE.Mesh(rg, mats.plasticBend), b = new THREE.Mesh(this.scnG[i % 3], mats.plasticBend); a.receiveShadow = true; b.castShadow = b.receiveShadow = true; this.scene.add(a, b); this.roadM.push(a); this.scnM.push(b); }
    // soft hills far away
    const hills = []; for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 2.5, R = 175 + Math.random() * 20, w = rnd(16, 34); hills.push(['b', Math.sin(a) * R, -14, -Math.cos(a) * R, w, 12, rnd(16, 30), T.far, { seg: 6, ch: 0.5, sk: (x, z) => x % 3 === 0 && z % 3 === 0 }]); } this.hills = build(hills, mats.plastic, false); this.hills.receiveShadow = false; this.scene.add(this.hills);
    const cl = []; if (!T.sky.stars) for (let i = 0; i < 7; i++) { const x = rnd(-90, 90), y = rnd(34, 58), z = rnd(-150, -90), s = rnd(1.6, 3); cl.push(['b', x, y, z, 7 * s, 3 * s, 1.6 * s, C.white, { seg: 6 }], ['b', x + s, y + 1.6 * s, z, 4 * s, 2 * s, 1.3 * s, C.white, { seg: 6 }]); } if (T.fly) this.hills.visible = false; if (cl.length) { this.clouds = new THREE.Mesh(buildGeo(cl), mats.glow); this.scene.add(this.clouds); }
  }
  makeCoins() { const g = mergeGeometries([tint(cylinder(0.72, 0.26, 18).clone().translate(0, -0.13, 0), C.gold), tint(stud(12, 0.42, 0.2).clone().translate(0, 0.12, 0), 0xffe27a), tint(stud(12, 0.42, 0.2).clone().rotateX(Math.PI).translate(0, -0.12, 0), 0xffe27a)]).rotateX(Math.PI / 2); this.coinM = new THREE.InstancedMesh(g, mats.plasticBend, 60); this.coinM.frustumCulled = false; this.coinM.castShadow = true; this.scene.add(this.coinM); this.coinL = []; }
  makeLines() { const g = new THREE.BoxGeometry(0.06, 0.06, 5), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }), 36); m.userData.p = Array.from({ length: 36 }, () => ({ x: rnd(-16, 16), y: rnd(0.6, 11), z: rnd(-70, 8) })); m.frustumCulled = false; m.visible = false; this.scene.add(m); return m; }
  gateArch(color) { if (this.fly) return this.ring(color); const o = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) o.push(['b', s * 2.0, i * 1.0, 0, 0.42, 0.9, 1.0, i % 2 ? C.white : color, { sk: () => i === 4, seg: 8 }]); o.push(['b', 0, 5.0, 0, 4.4, 1, 0.6, color, { seg: 8 }], ['c', -1.8, 5.6, 0, 0.26, 0.4, 0, C.yellow], ['c', 1.8, 5.6, 0, 0.26, 0.4, 0, C.yellow]); return build(o, mats.plasticBend); }
  // a hoop made of bricks to fly through
  ring(color) { const o = [], R = 1.92; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; o.push(['b', Math.sin(a) * (R - 0.3), 2.35 + Math.cos(a) * (R - 0.3), -0.45, 0.84, 0.8, 0.6, i % 2 ? C.white : color, { rz: (-a * 180) / Math.PI, seg: 8, sk: () => 0 }]); } o.push(['k', 0, 4.65, -0.45, 0.42, 0.02, 0.7, C.yellow]); return build(o, mats.plasticBend); }
  spawnGates(options, ahead = 92) {
    this.clearGates(); const cols = shuffle(BOARD), lanes = options.length === 2 ? [0, 2] : [0, 1, 2], g = { s: this.dist + ahead, list: [null, null, null], chosen: false, passed: false, hit: null, root: new THREE.Group() };
    options.forEach((o, i) => { const L = lanes[i], c = cols[i], G = new THREE.Group(), arch = this.gateArch(c), b = board(o, { w: this.fly ? 3.0 : 3.45, h: this.fly ? 3.0 : 3.6, color: c, bent: true }); b.position.set(0, this.fly ? 2.35 : 2.75, 0.1); b.userData.y = b.position.y; G.add(arch, b); G.position.x = (L - 1) * LANE; g.root.add(G); g.list[L] = { G, b, o, i, L, c, dead: false, glow: false }; });
    if (options.length === 2 && !this.fly) { const w = build([0, 1, 2].flatMap((r) => [-1.1, 0, 1.1].map((x, k) => ['b', x, r * 0.8, 0, 1.08, 0.9, 0.8, (r + k) % 2 ? C.white : C.orange, { seg: 8, sk: () => r === 2 }])), mats.plasticBend); g.root.add(w); }
    g.root.position.y = this.lift; this.scene.add(g.root); this.gates = g; g.root.position.z = -ahead; for (const k of g.list) if (k) { k.G.scale.setScalar(0.01); this.tween(0.5, (t) => k.G.scale.setScalar(Math.max(0.01, t)), ease.back, k.L * 0.09); } return g;
  }
  // a shimmering shield closes the right gate until he says the answer. His voice breaks it.
  shield(k) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.7, 1, 1), new THREE.MeshBasicMaterial({ color: 0x5fe0ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.position.set(0, 2.6, 1.1); m.renderOrder = 3; k.G.add(m); this.sh = m; sfx('shield'); return m; }
  soundWave(k) { const x = k.G.position.x, z1 = this.gates.root.position.z + 1; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 8, 28), new THREE.MeshBasicMaterial({ color: [0xffe14a, 0xff66ad, 0x5fe0ff, 0xffffff][i], transparent: true, toneMapped: false })); this.scene.add(m); this.tween(0.34, (t, r) => { m.position.set(lerp(this.x, x, t), 2.4 + this.lift, lerp(-1, z1, t)); m.scale.setScalar(0.5 + t * 1.7); m.material.opacity = 1 - r * r * 0.7; if (r >= 1) { this.scene.remove(m); m.geometry.dispose(); } }, (q) => q, i * 0.06); } sfx('boost'); }
  clearGates() { if (this.gates) { this.scene.remove(this.gates.root); this.gates = null; } this.arrow.visible = false; }

  // ---- the race ------------------------------------------------------------------------------
  *flow() {
    const P = this.plan, G = P.slots, mode = this.fly ? 'fly' : 'race'; hud.open(P.length + (this.exam ? 0 : 1), () => this.app.home(), (g) => this.again(g), G.length, { wide: !!P.line, exam: !!this.exam }); hud.coins(0); engine.start(); yield 0.5; if (this.exam) yield* say('l_test_go'); else if (P.line && !store.s.count.lines) yield* say('l_secret_line'); if (this.fly) { this.run(this.takeOff()); if (!store.s.count.fly) yield* say('l_fly_go'); } voice.prep(P.flatMap((q) => [q.prompt, q.again, q.right]));
    for (const [n, id] of [['3', 'three'], ['2', 'two'], ['1', 'one']]) { fx.count(n); sfx('tick'); haptic('light'); voice.say('a_' + id); yield 0.82; }
    fx.count('GO!'); sfx('go'); haptic('heavy'); voice.say('a_go'); this.speedT = CRUISE; this.boost = 0.7; yield 0.9; if (this.exam) { yield* this.test(P); return; } if (store.s.count[mode] === 0) { voice.say(this.fly ? 'l_tap_ring' : 'l_swipe'); yield* this.showSwipe(); }
    for (let i = 0; i < P.length; i++) { hud.pip(i, 'now'); yield* this.free(i); const q = P[i]; const tries = yield* this.question(q, { first: i === 0 }); hud.pip(i, tries ? 'ok2' : 'ok'); if (q.slot != null) { hud.collect(q.slot, G[q.slot]); sfx('snap'); } this.app.tally(tries); if (this.place > 1 && i % 2 === 0) this.overtake = true; }
    yield* this.finish();
  }
  *takeOff() { yield 0.2; this.openWings(); }
  /* The champion test: eight gates, no hints and no second goes. A miss simply shows the right gate and he drives on. */
  *test(P) { let right = 0; for (let i = 0; i < P.length; i++) { hud.pip(i, 'now'); yield i ? 1.1 : 0.2; const ok = yield* this.testOne(P[i]); if (ok) right++; hud.pip(i, ok ? 'ok' : 'no'); this.app.tally(ok ? 0 : 1); } yield* this.finish(right, P.length); }
  *testOne(q) {
    const g = this.spawnGates(q.options, 84); this.q = q; hud.show(q.hud); this.talk = this.run(ask(q)); const nag = this.run(this.nag(q, g, true)), h = yield () => g.hit; g.hit = null; this.hush(); nag.done = true; const ok = !!h.o.ok; record(q.key, q.subject, ok, q.extra, q.own);
    if (ok) { g.passed = true; this.smash(h, 0); yield 0.5; hud.hide(); this.after(g); this.lane = 1; return true; }
    const r = g.list.find((k) => k && k.o.ok); h.dead = true; sfx('pop'); r.glow = true; this.v = -6; yield* say('l_test_right', ...(q.right.length > 1 && q.subject === 'math' ? q.right.slice(-1) : r.o.say)); g.chosen = true; this.lane = r.L; yield 0.45; g.hit = null; g.passed = true; this.smashSoft(r); yield 0.35; hud.hide(); this.after(g); this.lane = 1; return false;
  }
  smashSoft(h) { h.b.visible = false; this.arrow.visible = false; this.bursts.burst(h.G.position.x, 2.8 + this.lift, this.gates.root.position.z, { n: 30, colors: [h.c, C.white], speed: 8, up: 5, vz: -10, size: 1, floor: 0, spreadX: 2.4, spreadY: 2.4 }); sfx('boom'); }
  *showSwipe() { for (let k = 0; k < 2; k++) { for (let t = 0; t < 1; t += 0.06) { fx.hand(V.w * (0.5 + 0.22 * Math.sin(t * 6.28)), V.h * 0.72); this.lane = t < 0.4 ? 2 : t < 0.85 ? 0 : 1; yield 0.05; } } this.lane = 1; fx.hand(); }
  // a few seconds of pure driving: coins, walls to smash, jumps, cars to pass
  *free(i) {
    const s0 = this.dist + 46; let L = pick([0, 1, 2]); for (let k = 0; k < 5; k++) this.addCoin(L, s0 + k * 3.4); const L2 = (L + pick([1, 2])) % 3, s1 = s0 + 26, kind = i === 0 ? 'none' : this.fly ? 'wall' : pick(['wall', 'ramp', 'wall']);
    if (kind === 'wall') { this.addWall(L2, s1 + 6); for (let k = 0; k < 4; k++) this.addCoin(L2, s1 + 11 + k * 3); } else if (kind === 'ramp') { this.addRamp(L2, s1 + 4); for (let k = 0; k < 5; k++) this.addCoin(L2, s1 + 9 + k * 4.2, 1.8 + Math.sin(((k + 0.6) / 5) * Math.PI) * 2.4); } else for (let k = 0; k < 4; k++) this.addCoin(L2, s1 + k * 3.4);
    if (this.overtake) { this.overtake = false; this.addRival(); } yield 2.7;
  }
  *question(q, { ahead = 92, first = false } = {}) {
    if (q.intro) { introduce(q.key); this.speedT = 16; fx.intro(q.intro); sfx('unlock'); yield* say(...q.intro.say); yield 0.3; fx.introOff(); this.speedT = CRUISE; }
    let opts = q.options; if (opts.length > 3) { const ok = opts.find((o) => o.ok); opts = shuffle([ok, ...opts.filter((o) => !o.ok).slice(0, 2)]); }
    const g = this.spawnGates(opts, ahead); this.q = q; hud.show(q.hud); this.talk = this.run(ask(q)); let tries = 0; const nag = this.run(this.nag(q, g)); if (first && store.s.count[this.fly ? 'fly' : 'race'] === 0) this.run(this.showTap(g));
    for (;;) {
      const h = yield () => g.hit; g.hit = null; this.hush();
      if (h.o.ok) {
        nag.done = true; this.arrow.visible = false; fx.hand(); record(q.key, q.subject, tries === 0, q.extra, q.own); const v = voiceOf(q), talk = v && speakMode() !== 'off' && !(speakMode() === 'with' && v.k === 'num');
        if (talk) { this.hold = true; this.v = -7; const sh = this.shield(h); hud.hide(); yield* sayIt(v, { why: this.told ? null : 'l_smash' }); this.told = true; this.soundWave(h); yield 0.3; h.G.remove(sh); this.hold = false; }
        g.passed = true; this.smash(h, tries); yield 0.25; yield* cheer(q, tries, talk && speakMode() === 'on'); hud.hide(); this.after(g); return tries;
      }
      tries++; this.block(h); yield 0.3; const gl = g.list.find((k) => k && k.o.ok); if (tries >= 2 || g.list.filter((k) => k && !k.dead).length === 1) { gl.glow = true; } this.talk = this.run(help(q, h.o, tries));
    }
  }
  after(g) { this.tween(0.01, () => {}, ease.out, 1.4).fn = () => { if (this.gates === g) this.clearGates(); }; }
  *nag(q, g, test = false) { let n = 0, t = 0; for (;;) { yield 0.25; if (g.chosen || voice.busy || g.s - this.dist > HOLD + 4) { t = 0; continue; } t += 0.25; if (t > (n ? 5 : 3.2)) { t = 0; n++; this.talk = this.run(this.nagSay(q, n)); if (n >= 4 && !test) g.list.find((k) => k && k.o.ok).glow = true; } } }
  *nagSay(q, n) { yield* ask(q, !q.exam); if (n <= 2) yield* say(0.15, 'l_tap_gate'); }
  *showTap(g) { yield () => g.s - this.dist < HOLD + 3 && !voice.busy; const k = g.list.find((x) => x && x.o.ok); while (!g.chosen && this.gates === g) { const p = this.toScreen(k.G.position.x, 2.4 + this.lift, -(g.s - this.dist)); fx.hand(p.x, p.y); yield 0.1; } fx.hand(); }
  again(g) { if (this.gates && !this.gates.passed && this.q) { this.hush(); this.talk = this.run(this.exam ? ask(this.q) : g ? say('ph_' + (this.g2p(g))) : ask(this.q, true)); } }
  g2p(g) { return this.app.g2p[g] || g; }
  hush() { if (this.talk) this.talk.done = true; voice.stop(); hud.unlit(); hud.talk(false); }
  smash(h, tries) {
    const z = this.gates.root.position.z, x = h.G.position.x; h.b.visible = false; this.bursts.burst(x, 2.8 + this.lift, z, { n: 70, colors: [h.c, h.c, C.white, C.yellow], speed: 10, up: 7, vz: -14, size: 1.25, floor: 0, spreadX: 3, spreadY: 3 }); sfx('boom'); sfx('yay'); haptic('success'); this.shake = 0.7; this.boost = 1.25; sfx('boost'); this.addCoins(tries ? 3 : 5); fx.sticker('2b50', 50, 38);
    const L = h.b.userData.content; if (L && L.geometry) { const m = new THREE.Mesh(L.geometry, L.material); m.scale.copy(L.scale); const s0 = m.scale.x; this.scene.add(m); this.tween(0.9, (t, k) => { m.position.set(lerp(x, this.x * 0.5, t), 3 + this.lift + t * 5, lerp(z, 2, t)); m.rotation.y = k * 6.28; m.scale.setScalar(s0 * (1 + Math.sin(k * 3.14) * 0.5) * (1 - k * k)); if (k >= 1) this.scene.remove(m); }, ease.out); }
  }
  block(h) { h.dead = true; this.gates.chosen = false; this.v = -17; sfx('boing'); sfx('bonk'); haptic('medium'); this.shake = 0.45; this.bursts.burst(h.G.position.x, 2 + this.lift, this.gates.root.position.z + 1, { n: 14, colors: [C.lgrey, C.grey], speed: 6, up: 5, size: 0.9, floor: 0, vz: 6 }); h.G.remove(h.b); const w = build([0, 1, 2, 3].flatMap((r) => (r % 2 ? [-1.15, 0, 1.15] : [-0.6, 0.6]).map((x) => ['b', x, r * 0.95, 0, r % 2 ? 1.1 : 1.15, 0.9, 0.95, r % 2 ? C.lgrey : C.grey, { seg: 8, sk: () => r === 3 }])), mats.plasticBend); h.G.add(w); w.scale.y = 0.01; this.tween(0.35, (t) => { w.scale.y = Math.max(0.01, t); }, ease.back); }
  addCoins(n) { this.coins += n; hud.coins(this.coins); }

  *finish(right = null, total = 0) {
    voice.say('a_finish'); const s = this.dist + 118, o = []; for (const x of [-1, 1]) for (let i = 0; i < 8; i++) o.push(['b', x * 7.6, i, 0, 1.2, 1.2, 1, i % 2 ? C.white : C.red, { seg: 8 }]); for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) o.push(['t', -7.15 + i * 1.1, 6.6 + r * 1.1, 0, 1.08, 0.6, 1.08, (i + r) % 2 ? C.white : C.black]); for (let i = 0; i < 12; i++) for (let r = 0; r < 2; r++) o.push(['t', -6.05 + i * 1.1, 0.01, r * 1.1, 1.08, 1.08, 0.05, (i + r) % 2 ? C.white : C.black, { ch: 0.01 }]);
    const m = build(o, mats.plasticBend); m.position.y = this.fly ? this.lift - 2 : 0; this.scene.add(m); this.items.push({ s, m, type: 'finish' }); for (let k = 0; k < 14; k++) this.addCoin(1, this.dist + 50 + k * 3.6); this.fin = null; yield () => this.fin; this.place = 1;
    sfx('fanfare'); haptic('success'); this.shake = 0.6; for (const x of [-6, 0, 6]) this.bursts.burst(x, 6, -4, { n: 60, speed: 9, up: 11, size: 0.9, life: 2.4, g: 12, flat: true, floor: 0 }); fx.sticker('1f3c6', 50, 34); this.speedT = 0; this.win = true; engine.stop(); yield 0.35; if (!this.exam) yield* say('a_first_place'); this.bursts.burst(this.x, 7, -3, { n: 60, speed: 8, up: 9, size: 0.8, life: 2.2, g: 12, flat: true, floor: 0 }); yield 0.3; hud.close(); if (this.exam) { yield 0.4; this.app.tested(this.exam, right, total); return; } const miss = yield* ending(this.plan); this.app.tally(miss); this.app.finish(this.fly ? 'fly' : 'race', { coins: this.coins });
  }

  // ---- things on the road -------------------------------------------------------------------------
  addCoin(L, s, y = 1.1) { if (this.coinL.length < 60) this.coinL.push({ x: (L - 1) * LANE, s, y: y + this.lift, on: true }); }
  addWall(L, s) { const m = build([0, 1, 2].flatMap((r) => (r % 2 ? [-1.1, 0, 1.1] : [-0.6, 0.6]).map((x) => ['b', x, r * 0.85, 0, 1.1, 0.9, 0.85, one(BRIGHT), { seg: 8, sk: () => r === 2 }])), mats.plasticBend); m.position.x = (L - 1) * LANE; m.position.y = this.lift; this.scene.add(m); this.items.push({ s, m, L, type: 'wall' }); }
  addRamp(L, s) { const m = build([['w', 0, 0, 0, 3.6, 5, 1.7, C.yellow, { lip: 0.06 }], ['t', -1.5, 0.02, 0.1, 0.3, 4.6, 0.2, C.black], ['t', 1.5, 0.02, 0.1, 0.3, 4.6, 0.2, C.black]].slice(0, 1).concat([[-1, 0.9], [0.4, 0.42]].map(([z, y]) => ['t', 0, y + 0.02, z, 2.2, 0.5, 0.16, C.black, { rx: 18.5 }])), mats.plasticBend); m.position.x = (L - 1) * LANE; this.scene.add(m); this.items.push({ s, m, L, type: 'ramp' }); }
  addRival() { const ids = CAR_ORDER.filter((c) => c !== store.s.car), c = this.addCar(ids[(this.place * 3 + 1) % ids.length]), L = pick([0, 2]); this.scene.add(c); if (this.fly) { const w = this.wings; this.addWings(c); this.wings.forEach((g) => g.scale.setScalar(1)); this.wings = w; } this.rivals.push({ c, s: this.dist + 62, x: (L - 1) * LANE, L, v: 14 }); }

  // ---- steering -------------------------------------------------------------------------------------
  toScreen(x, y, z) { v3.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse); const b = v3.z * v3.z; v3.y -= b * bend.value.y; v3.x += b * bend.value.x; v3.applyMatrix4(this.camera.projectionMatrix); return { x: (v3.x * 0.5 + 0.5) * V.w, y: (0.5 - v3.y * 0.5) * V.h }; }
  setLane(L) { L = clamp(L, 0, 2); const g = this.gates; if (g && !g.passed) { const k = g.list[L]; if (k && !k.dead) { if (!g.chosen || this.lane !== L) sfx('tap'); g.chosen = true; this.run(this.wob(k)); } else g.chosen = false; } if (L !== this.lane) sfx('whoosh'); this.lane = L; }
  *wob(k) { this.tween(0.25, (t, r) => { const s = 1 + Math.sin(r * 3.14) * 0.09; k.G.scale.set(s, s, 1); }); yield 0; }
  pointer(type, x, y) {
    if (type === 'cancel') { this.pd = null; return; } if (type === 'down') { this.pd = { x, y, x0: x, t: this.t, moved: false }; return; } if (!this.pd) return; const p = this.pd;
    if (type === 'move') { if (Math.abs(x - p.x) > Math.max(34, V.w * 0.085)) { const d = Math.sign(x - p.x); p.moved = true; p.x = x; let L = this.lane + d; const g = this.gates; if (g && !g.passed && g.list.filter(Boolean).length === 2 && L === 1) L += d; this.setLane(L); } return; }
    if (type === 'up') { this.pd = null; if (p.moved || Math.abs(x - p.x0) > 26 || this.t - p.t > 1.5) return; const g = this.gates; if (g && !g.passed) { const z = g.root.position.z, tops = this.toScreen(0, 6.2 + this.lift, z).y, bot = this.toScreen(0, this.lift, z).y, pad = (bot - tops) * 0.5; if (y > tops - pad && y < bot + pad * 0.6) { let b = null; for (const k of g.list) if (k && !k.dead) { const q = this.toScreen(k.G.position.x, 2.7 + this.lift, z), d = Math.abs(q.x - x); if (!b || d < b.d) b = { d, k }; } if (b) { this.setLane(b.k.L); return; } } }
      let b = 1, bd = 1e9; for (let l = 0; l < 3; l++) { const d = Math.abs(this.toScreen((l - 1) * LANE, 0.5 + this.lift, -1).x - x); if (d < bd) { bd = d; b = l; } } this.setLane(b); }
  }

  // ---- every frame ------------------------------------------------------------------------------------
  layout() { const c = this.camera; c.aspect = V.w / V.h; const a = c.aspect; c.fov = a < 0.7 ? 66 : a < 1 ? 58 : a < 1.6 ? 50 : 44; this.fov = c.fov; HOLD = a < 1 ? 15 : a < 1.6 ? 13.5 : 12; this.cy = a < 1 ? 7.6 : 6.2; this.cz = a < 0.7 ? 12.5 : a < 1 ? 12 : 11.5; c.updateProjectionMatrix(); }
  update(dt) {
    const g = this.gates, waiting = g && !g.passed; let vt = this.speedT, d = waiting ? g.s - this.dist : 1e9;
    if (this.sh) this.sh.material.opacity = 0.34 + Math.sin(this.t * 6) * 0.12;
    if (this.boost > 0) { this.boost -= dt; vt = BOOST; } if (this.hold && g) vt = clamp((g.s - this.dist - 6.5) * 2.2, -8, 8); else if (waiting) { if (!g.chosen) vt = Math.min(vt, clamp((d - HOLD) * 1.7, -13, CRUISE)); else vt = 29; }
    this.v = damp(this.v, vt, vt < this.v ? 3.4 : 2.4, dt); const step = this.v * dt; this.dist += step;
    const tx = (this.lane - 1) * LANE, ox = this.x; this.x = damp(this.x, tx, 8.5, dt); const vx = dt > 0 ? (this.x - ox) / dt : 0;
    if (this.y > 0 || this.vy > 0) { this.vy -= 26 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; sfx('crash'); this.shake = 0.35; this.bursts.burst(this.x, 0.3, 1, { n: 8, colors: [C.lgrey, C.white], speed: 4, up: 2, size: 0.5, floor: 0 }); } }
    const u = this.car.userData, sp = this.v / CRUISE; spinWheels(this.car, step); this.up = damp(this.up ?? 0, this.wings && this.speedT ? 1 : this.up ?? 0, 1.6, dt); const fy = this.fly ? this.lift * this.up + Math.sin(this.t * 2.1) * 0.22 * this.up : 0; this.car.position.set(this.x, this.y + fy, 0); if (this.fly && this.up > 0.5) { this.car.rotation.z = damp(this.car.rotation.z, clamp(-vx * 0.03, -0.55, 0.55), 7, dt); this.wings.forEach((g, i) => { g.rotation.z = Math.sin(this.t * 3 + i * 3.14) * 0.06; }); } this.car.rotation.y = damp(this.car.rotation.y, clamp(-vx * 0.022, -0.35, 0.35), 12, dt); u.body.rotation.z = damp(u.body.rotation.z, clamp(vx * 0.012, -0.16, 0.16), 9, dt); u.body.rotation.x = damp(u.body.rotation.x, this.y > 0 ? clamp(this.vy * 0.03, -0.3, 0.3) : clamp((this.v - vt) * -0.004, -0.09, 0.09), 8, dt); u.body.position.y = Math.sin(this.t * 34) * 0.018 * Math.min(1.5, sp); u.flames.visible = this.boost > 0; if (this.boost > 0) u.flames.scale.set(1, 1, 0.8 + Math.random() * 0.9);
    // road pieces
    const b = Math.floor(this.dist / LEN) - 1; for (let k = 0; k < NCH; k++) { const j = b + ((((k - b) % NCH) + NCH) % NCH), z = -(j * LEN + LEN / 2 - this.dist); this.roadM[k].position.z = z; const s = this.scnM[k]; s.position.z = z; const w = this.scnG[(((j * 7) % 3) + 3) % 3]; if (s.geometry !== w) s.geometry = w; }
    // gates
    if (g) { g.root.position.z = -(g.s - this.dist); for (const k of g.list) if (k) { if (k.b.parent) { k.b.position.y = (k.b.userData.y ?? 2.75) + Math.sin(this.t * 2.4 + k.L) * 0.09; k.b.rotation.y = Math.sin(this.t * 1.6 + k.L * 2) * 0.07; } if (k.glow && !g.passed) { const s = 1 + Math.sin(this.t * 7) * 0.05; k.G.scale.set(s, s, 1); this.arrow.visible = true; this.arrow.position.set(k.G.position.x, 6.7 + this.lift + Math.abs(Math.sin(this.t * 5)) * 0.9, g.root.position.z); } }
      if (waiting && d <= 2.4 && !g.hit && !this.hold) { const k = g.list[this.lane]; if (k && !k.dead && g.chosen) g.hit = k; else { g.chosen = false; this.v = -12; sfx('bonk'); } } }
    // coins
    let n = 0; for (const c of this.coinL) { const z = -(c.s - this.dist); if (c.on && Math.abs(z) < 1.7 && Math.abs(c.x - this.x) < 1.9 && Math.abs(c.y - this.lift - this.y - 1.1) < 1.9) { c.on = false; this.addCoins(1); sfx('coin'); haptic('light'); this.bursts.burst(c.x, c.y, z, { n: 4, colors: [C.gold, C.yellow], speed: 5, up: 4, size: 0.4, life: 0.5 }); } if (!c.on || z > 9) { c.dead = true; continue; } e3.set(0, this.t * 3.4 + c.s, 0); m4.compose(v3.set(c.x, c.y + Math.sin(this.t * 4 + c.s) * 0.1, z), q4.setFromEuler(e3), s3.set(1, 1, 1)); if (n < 60) this.coinM.setMatrixAt(n++, m4); } this.coinM.count = n; this.coinM.instanceMatrix.needsUpdate = true; if (this.coinL.some((c) => c.dead)) this.coinL = this.coinL.filter((c) => !c.dead);
    // walls, ramps, finish line
    for (const i of this.items) { const z = -(i.s - this.dist); i.m.position.z = z; if (i.type === 'finish') { if (!this.fin && z > 0) this.fin = true; continue; } if (!i.used && Math.abs(z) < 2 && i.L === this.lane && Math.abs(this.x - i.m.position.x) < 2) { if (i.type === 'wall') { i.used = true; i.m.visible = false; sfx('crash'); haptic('medium'); this.shake = 0.4; this.addCoins(2); this.bursts.burst(i.m.position.x, 1.2 + this.lift, z, { n: 30, speed: 9, up: 6, vz: -16, size: 1.3, floor: 0, spreadX: 2.4 }); } else if (i.type === 'ramp' && z > -1.6) { i.used = true; this.vy = 11.5; this.y = Math.max(this.y, 0.6); sfx('whoosh'); } } if (z > 16) i.dead = true; } if (this.items.some((i) => i.dead)) { this.items.filter((i) => i.dead).forEach((i) => { this.scene.remove(i.m); i.m.geometry.dispose(); }); this.items = this.items.filter((i) => !i.dead); }
    for (const r of this.rivals) { r.s += r.v * dt; const z = -(r.s - this.dist); r.c.position.set(r.x, this.lift, z); spinWheels(r.c, r.v * dt); r.c.userData.body.rotation.z = Math.sin(this.t * 3) * 0.02; if (!r.passed && z > 1.5) { r.passed = true; this.place = Math.max(1, this.place - 1); sfx('whoosh'); if (!voice.busy && !this.gates) voice.say('a_pass'); fx.sticker(this.place === 1 ? '1f947' : this.place === 2 ? '1f948' : '1f949', 50, 36); } if (z > 22) { this.scene.remove(r.c); r.dead = true; } } this.rivals = this.rivals.filter((r) => !r.dead);
    if (this.lines.visible = this.boost > 0 && !V.reduce) { let i = 0; for (const p of this.lines.userData.p) { p.z += (this.v + 40) * dt; if (p.z > 10) { p.z = -70; p.x = rnd(-16, 16); p.y = rnd(0.6, 11); } m4.makeTranslation(p.x, p.y, p.z); this.lines.setMatrixAt(i++, m4); } this.lines.instanceMatrix.needsUpdate = true; }
    this.bursts.update(dt, step); if (this.clouds) this.clouds.position.z = (this.dist * 0.02) % 40; engine.set(clamp(Math.abs(this.v) / BOOST, 0, 1));
    // camera
    const near = waiting && d < 70; this.cfx = damp(this.cfx ?? 0.5, waiting && !g.chosen ? 0.04 : V.portrait ? 0.42 : 0.5, 5, dt || 1); this.bx = damp(this.bx, near || this.win ? 0 : Math.sin(this.dist * 0.006) * 0.0011, 1.2, dt || 1); bend.value.set(V.reduce ? 0 : this.bx, 0.00055); const c = this.camera; if (this.win) this.rig = Math.min(1, this.rig + dt * 0.55); const w = ease.io(this.rig), an = w * 2.5; const px = lerp(this.x * this.cfx, this.x + Math.sin(an) * 8.5, w), py = lerp(this.cy, 3.6, w), pz = lerp(this.cz, Math.cos(an) * 8.5, w); const up = this.fly ? this.lift * (0.35 + 0.65 * (this.up || 0)) : 0; c.position.set(px, py + this.y * 0.25 + up * 1.05, pz); this.applyShake(); c.lookAt(lerp(this.x * this.cfx * 0.62, this.x, w), lerp(V.portrait ? 1.4 : 1.9, 1.0, w) + up * 0.92, lerp(-14, 0, w)); const f = this.fov + (this.boost > 0 && !V.reduce ? 9 : 0); if (Math.abs(c.fov - f) > 0.05) { c.fov = damp(c.fov, f, 5, dt); c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
  dispose() { engine.stop(); bend.value.set(0, 0); fx.hand(); fx.introOff(); hud.close(); super.dispose(); }
}
export const THEME_ORDER = ['meadow', 'desert', 'snow', 'moon'];
// new tracks join in as he wins trophies
export const tracks = (T) => [...THEME_ORDER, ...(T >= 3 ? ['beach'] : []), ...(T >= 6 ? ['candy'] : []), ...(T >= 10 ? ['city'] : [])];
