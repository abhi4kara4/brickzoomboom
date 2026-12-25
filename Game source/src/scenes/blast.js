// BLAST: a brick-built blaster in space. Tap the rock with the right letter, word or number.
// Targets are only ever bricks and space rocks, never people or animals.
import { Stage, THREE, V, makeSky, addLights, clamp, lerp, damp, ease, pick, shuffle } from '../core/engine.js';
import { C, BRIGHT, mats, build, buildGeo, Bursts, ball, tint, cylinder, letters } from '../core/bricks.js';
import { board, BOARD } from '../panel.js';
import { one, rnd } from '../models.js';
import { hud, fx } from '../ui.js';
import { voice, say, sfx, haptic, music } from '../core/audio.js';
import { store } from '../core/store.js';
import { plan, record, introduce, voiceOf } from '../learn/brain.js';
import { ask, help, cheer, yay } from '../learn/coach.js';
import { sayIt, speakMode } from '../learn/speak.js';
import { ending } from '../finale.js';

const TZ = -20, v3 = new THREE.Vector3();
const ROCK = [0xffa53d, 0xf0812a, 0xffcb7d], DUST = [0x9a86d8, 0x7d6bc4, 0xb3a2ea];
const SKIES = [{ top: 0x070a2e, mid: 0x2a1c6e, low: 0x7a3fc0, sun: 0xff9df5, stars: 900 }, { top: 0x04152e, mid: 0x0b3f77, low: 0x1b8fb5, sun: 0x9df5ff, stars: 900 }, { top: 0x1a0828, mid: 0x5c1f6b, low: 0xd0507a, sun: 0xffd09d, stars: 900 }];

export class Blast extends Stage {
  constructor(app, look = 0) {
    super(app); music.play('blast'); this.plan = plan('blast'); const S = this.scene; S.add(makeSky(SKIES[look % 3])); this.lights = addLights(S, { sunColor: 0xfff0ff, sky: 0xb7a8ff, ground: 0x4a3a90, amb: 0.8, sun: 2.7, env: 0.7, pos: [6, 14, 14], size: 16, far: 60 }); this.lights.sun.target.position.set(0, 1, -12);
    this.targets = []; this.shots = []; this.aim = new THREE.Vector3(0, 4, -20); this.coins = 0; this.recoil = 0; this.taps = 0; this.root = new THREE.Group(); S.add(this.root);
    this.makePlanets(); this.makeBlaster(); this.bursts = new Bursts(S, 620, mats.plastic); this.layout(); this.run(this.flow());
  }
  makePlanets() {
    const p = (r, x, y, z, a, b, ring) => { const g = new THREE.Group(), parts = [['o', 0, 0, 0, r, 0, 0, a, { seg: 30 }]]; for (let i = 0; i < 26; i++) { const u = Math.random() * 6.28, w = Math.acos(rnd(-1, 1)), nx = Math.sin(w) * Math.cos(u), ny = Math.cos(w), nz = Math.sin(w) * Math.sin(u); parts.push(['o', nx * r * 0.93, ny * r * 0.93, nz * r * 0.93, r * rnd(0.12, 0.26), 0, 0, b, { seg: 12 }]); } if (ring) parts.push(['c', 0, -0.1, 0, r * 1.9, 0.35, 0, ring, { seg: 40 }], ['c', 0, -0.13, 0, r * 1.55, 0.42, 0, b, { seg: 40 }]); g.add(build(parts, mats.plastic, false)); g.position.set(x, y, z); g.rotation.set(0.35, 0, 0.3); this.scene.add(g); return g; };
    this.planets = [p(11, -38, 24, -95, C.orange, 0xffa94a, 0), p(6, 34, 33, -90, C.sky, 0x7fd4ff, C.pink), p(4, 26, -9, -70, C.lime, C.green, 0)]; const junk = []; for (let i = 0; i < 26; i++) junk.push(['b', rnd(-46, 46), rnd(-14, 36), rnd(-85, -42), rnd(1, 3), rnd(1, 3), rnd(0.8, 2), one(DUST), { seg: 6, rx: rnd(0, 90), rz: rnd(0, 90) }]); this.junk = build(junk, mats.plastic, false); this.scene.add(this.junk);
  }
  makeBlaster() {
    const deck = [['b', 0, -1.4, 1.5, 16, 6, 1, C.dgrey, { seg: 8, sk: (i, j) => j < 3 }], ['b', 0, -0.4, 2.4, 6, 4, 0.8, C.grey, { seg: 8 }], ['w', -9.4, -1.4, 1.5, 3, 6, 1.1, C.blue, { ry: 90 }], ['w', 9.4, -1.4, 1.5, 3, 6, 1.1, C.blue, { ry: -90 }]]; for (const s of [-1, 1]) deck.push(['b', s * 6.6, -0.4, 0.2, 2, 2, 0.7, C.yellow, { seg: 10 }], ['c', s * 6.6, 0.3, 0.2, 0.55, 0.9, 0, C.red]);
    this.deck = build(deck); this.root.add(this.deck); this.tur = new THREE.Group(); this.tur.position.set(0, 0.5, 2.2); this.root.add(this.tur); this.tur.add(build([['c', 0, 0, 0, 2.0, 0.6, 0, C.lgrey, { seg: 26 }], ['b', 0, 0.6, 0, 3, 2, 0.8, C.blue, { sk: () => 0 }]]));
    this.gun = new THREE.Group(); this.gun.position.set(0, 1.9, 0); this.tur.add(this.gun); this.gun.add(build([['b', 0, -0.65, 0.5, 2, 3, 1.3, C.red, { seg: 12 }], ['w', 0, 0.65, 1.1, 1.2, 1.8, 0.8, C.yellow, { ry: 180 }], ...[-1, 1].flatMap((s) => [['t', s * 1.18, -0.45, 0.3, 0.36, 2.2, 0.9, C.yellow], ['c', s * 1.25, 0, -0.6, 0.34, 1.9, 0, C.dgrey, { rx: -90 }], ['c', s * 1.25, 0, -2.4, 0.42, 0.35, 0, C.orange, { rx: -90 }]]), ['c', 0, 0.05, -0.9, 0.66, 2.9, 0, C.lgrey, { rx: -90 }], ['c', 0, 0.05, -1.9, 0.8, 0.4, 0, C.blue, { rx: -90 }], ['c', 0, 0.05, -2.7, 0.8, 0.4, 0, C.blue, { rx: -90 }], ['c', 0, 0.05, -3.6, 0.95, 0.8, 0, C.yellow, { rx: -90 }], ['c', 0, 0.05, -4.32, 0.6, 0.12, 0, C.black, { rx: -90 }]])); this.tip = new THREE.Object3D(); this.tip.position.set(0, 0.05, -4.5); this.gun.add(this.tip);
    this.ballG = tint(ball(0.62, 16).clone(), 0xffffff);
  }

  // ---- flow -----------------------------------------------------------------------------------
  *flow() {
    const P = this.plan, G = P.slots; hud.open(P.length + 1, () => this.app.home(), (g) => this.again(g), G.length, { wide: !!P.line }); hud.coins(0); voice.prep(P.flatMap((q) => [q.prompt, q.again, q.right])); yield 0.5; yield* say(P.line && !store.s.count.lines ? 'l_secret_line' : 'a_ready'); yield 0.1; const bonusAt = 3;
    for (let i = 0; i < P.length; i++) { hud.pip(i, 'now'); if (i === bonusAt) yield* this.bonus(); if (i === P.length - 1) yield* say('a_final'); const q = P[i], miss = q.kind === 'load' ? yield* this.load(q) : q.kind === 'rocks' ? yield* this.rocks(q) : yield* this.question(q, i === 0); hud.pip(i, miss ? 'ok2' : 'ok'); if (q.slot != null) { hud.collect(q.slot, G[q.slot]); sfx('snap'); } this.app.tally(miss); yield 0.25; }
    yield* this.boss(); hud.close(); const m = yield* ending(P); this.app.tally(m); this.app.finish('blast', { coins: this.coins });
  }
  *question(q, first = false) {
    if (q.intro) { introduce(q.key); fx.intro(q.intro); sfx('unlock'); yield* say(...q.intro.say); yield 0.3; fx.introOff(); }
    this.q = q; hud.show(q.hud); this.spawn(q.options); this.live = false; yield 0.35; this.live = true; this.talk = this.run(ask(q)); let miss = 0, need = q.options.filter((o) => o.ok).length, got = 0; const nag = this.run(this.nag(q)); if (first && store.s.count.blast === 0) this.run(this.showTap());
    for (;;) {
      const h = yield () => this.takeHit(); this.hush(); fx.hand();
      if (h.o.ok) {
        got++; const last = got >= need, v = last ? voiceOf(q) : null, t = v && this.talks(v);
        if (!last) { this.explode(h); this.addCoins(miss ? 3 : 5); this.run(say(...q.right)); continue; }
        this.live = false; nag.done = true; record(q.key, q.subject, miss === 0, q.extra, q.own); if (t) { const b = this.bubble(h); yield* this.speak(v); this.mega(h); yield 0.24; h.g.remove(b); } this.explode(h, t ? 110 : 64); this.addCoins(miss ? 3 : 5); this.scatter(); yield 0.3; yield* cheer(q, miss, t && speakMode() === 'on'); hud.hide(); this.clear(); return miss;
      }
      miss++; this.deflect(h); yield 0.3; const alive = this.targets.filter((t) => !t.dead); if (miss >= 2 || (need === 1 && alive.length === 1)) alive.filter((t) => t.o.ok).forEach((t) => { t.glow = true; }); this.talk = this.run(help(q, h.o, miss));
    }
  }
  // a bubble shield holds the rock until he says the answer, then his voice blasts it
  talks(v) { const m = speakMode(); return m !== 'off' && !(m === 'with' && v.k === 'num'); }
  *speak(v) { hud.hide(); yield* sayIt(v, { why: this.told ? null : 'l_zap' }); this.told = true; }
  bubble(t) { const m = new THREE.Mesh(new THREE.SphereGeometry(3.5, 26, 18), new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.26, depthWrite: false, toneMapped: false })); m.position.z = 0.6; t.g.add(m); t.kick = 0.6; sfx('shield'); return m; }
  mega(t) { this.aim.copy(t.g.position); for (let i = 0; i < 3; i++) this.shoot(t.g.position.clone().add(new THREE.Vector3((i - 1) * 0.8, 0, 0)), () => {}); sfx('boost'); this.shake = 0.6; }
  *nag(q) { let n = 0, t = 0; for (;;) { yield 0.25; if (voice.busy || !this.live) { t = 0; continue; } t += 0.25; if (t > (n ? 5 : 3.6)) { t = 0; n++; const m = n; this.talk = this.run((function* () { yield* ask(q, true); if (m <= 2) yield* say(0.15, 'l_tap_target'); })()); if (n >= 4) this.targets.filter((x) => x.o?.ok && !x.dead).forEach((x) => { x.glow = true; }); } } }
  *showTap() { yield () => this.live && !voice.busy; const k = this.targets.find((x) => x.o?.ok); while (k && !k.dead && this.live) { const p = this.scr(k.g.position); fx.hand(p.x, p.y); yield 0.1; } fx.hand(); }
  again(g) { if (this.q && this.live) { this.hush(); this.talk = this.run(g ? say('ph_' + (this.app.g2p[g] || g)) : ask(this.q, true)); } }
  hush() { if (this.talk) this.talk.done = true; voice.stop(); hud.unlit(); hud.talk(false); }
  takeHit() { const h = this.hitQ; this.hitQ = null; return h; }

  // count out the right number of blaster balls
  *load(q) {
    this.q = q; hud.show(q.hud); this.mag = []; this.boxes = []; const n = q.n; let miss = 0; const cs = shuffle(BRIGHT); const S = this.spots(Math.min(n, 10), 0.62, 'crate'); for (let i = 0; i < n; i++) { const g = new THREE.Group(); g.add(build([['b', 0, -1.2, 0, 2.3, 2.3, 2.3, cs[i % cs.length], { seg: 10 }], ['t', 0, -0.75, 1.14, 1.5, 0.12, 1.4, C.white]], mats.plastic)); this.root.add(g); const t = { g, x: S[i].x, y: S[i].y, z: TZ, k: S[i].k, ph: i, c: cs[i % cs.length], crate: true }; this.targets.push(t); this.fly(t, i); }
    this.pile = this.makePile(); yield 0.4; this.mode = 'load'; this.loadN = 0; this.fired = false; this.live = true; this.talk = this.run(ask(q)); fx.tools('fire', () => { this.fired = true; }); if (store.s.count.blast === 0) this.run(this.pileHand()); let idle = 0;
    for (;;) {
      const ev = yield () => (this.fired ? 'fire' : this.pileTap ? 'add' : this.magTap != null ? 'sub' : (idle += 1 / 60) > 7 && !voice.busy ? 'idle' : null); idle = 0;
      if (ev === 'idle') { this.talk = this.run(ask(q, true)); continue; }
      if (ev === 'add') { this.pileTap = false; if (this.mag.length >= Math.min(10, n + 2)) { sfx('bonk'); continue; } this.addBall(); fx.hand(); this.hush(); this.talk = this.run(say('c_' + this.mag.length)); fx.toolsWig(this.mag.length === n); continue; }
      if (ev === 'sub') { this.magTap = null; const b = this.mag.pop(); if (b) { sfx('pop'); this.tween(0.3, (t) => { b.scale.setScalar(Math.max(0.01, 1 - t)); if (t >= 1) this.root.remove(b); }); this.hush(); this.talk = this.run(say('c_' + this.mag.length)); fx.toolsWig(this.mag.length === n); } continue; }
      this.fired = false; const have = this.mag.length; if (have === n) break; miss++; this.hush(); sfx('bonk'); this.shake = 0.3; this.talk = this.run(have > n ? say('l_we_have', 'n_' + have, 0.1, 'l_we_need', 'n_' + n, 0.1, 'l_too_many') : say(...(have ? ['l_we_have', 'n_' + have, 0.1] : []), 'l_we_need', 'n_' + n)); if (have > n) this.magPulse = 2;
    }
    this.live = false; this.mode = null; fx.toolsOff(); this.hush(); record(q.key, 'math', miss === 0); const sv = { k: 'num', n }, st = this.talks(sv); if (st) yield* this.speak(sv); sfx('boost'); yield 0.25; for (let i = 1; i <= n; i++) { const b = this.mag.pop(), t = this.targets.find((x) => x.crate && !x.gone); if (b) this.root.remove(b); t.gone = true; this.aim.copy(t.g.position); yield 0.12; this.shoot(t.g.position, () => { this.boomAt(t.g.position, t.c, 34); this.root.remove(t.g); t.dead = true; sfx('boom'); haptic('medium'); this.shake = 0.5; }); voice.say('c_' + i); yield 0.5; } yield 0.2; this.addCoins(miss ? 3 : 5); fx.sticker('2b50'); this.root.remove(this.pile); this.pile = null; yield* say('n_' + n); yield* yay(miss, st); hud.hide(); this.clear(); return miss;
  }
  makePile() { const g = new THREE.Group(); g.add(build([['t', 0, 0, 0, 3.6, 2.6, 0.3, C.orange], ['t', 0, 0.3, 1.2, 3.6, 0.3, 0.9, C.orange], ['t', 0, 0.3, -1.2, 3.6, 0.3, 0.9, C.orange], ['t', 1.65, 0.3, 0, 0.3, 2.2, 0.9, C.orange], ['t', -1.65, 0.3, 0, 0.3, 2.2, 0.9, C.orange], ...[[-0.9, 0.9, 0.3], [0, 0.9, -0.2], [0.9, 0.9, 0.35], [-0.45, 1.6, 0], [0.5, 1.6, 0.1], [0, 2.2, 0]].map(([x, y, z], i) => ['o', x, y, z, 0.56, 0, 0, i % 2 ? C.lime : C.sky])])); g.position.set(this.pileX, this.baseY + 1.1, 3.4); g.scale.setScalar(this.pk); this.root.add(g); return g; }
  *pileHand() { yield () => !voice.busy; while (this.mode === 'load' && this.mag.length === 0) { const p = this.scr(v3.set(this.pileX, this.baseY + 1.1 + this.pk * 1.3, 3.4)); fx.hand(p.x, p.y); yield 0.1; } fx.hand(); }
  addBall() { const i = this.mag.length, m = new THREE.Mesh(tint(ball(0.56, 14).clone(), i % 2 ? C.lime : C.sky), mats.plastic), row = i % 5, two = i >= 5 ? 1 : 0, P2 = V.portrait; m.castShadow = true; this.root.add(m); this.mag.push(m); const q = this.magS, to = { x: this.magX + row * 1.24 * q, y: this.magY + (P2 ? -1 : 1) * two * 1.24 * q, z: 4.6 }, p = this.pile.position; sfx('count', i + 1); haptic('light'); this.tween(0.32, (t, k) => { m.position.set(lerp(p.x, to.x, t), lerp(p.y + 1.6, to.y, t) + Math.sin(k * 3.14) * 1.6, lerp(p.z, to.z, t)); }); }

  // taking away, by blasting
  *rocks(q) {
    this.q = q; hud.show(q.hud); const S = this.spots(q.a, 0.8); for (let i = 0; i < q.a; i++) { const g = this.rock(1.5); this.root.add(g); const t = { g, x: S[i].x, y: S[i].y, z: TZ, k: S[i].k, ph: i, c: ROCK[0], rock: true, o: { ok: true } }; this.targets.push(t); this.fly(t, i); } yield 0.4; this.talk = this.run(ask(q)); yield () => !voice.busy; this.live = true; const nag = this.run(this.nag(q));
    for (let i = 1; i <= q.b; i++) { const h = yield () => this.takeHit(); this.hush(); this.explode(h, 40); this.talk = this.run(say('c_' + i)); this.addCoins(1); hud.show({ t: 'num', n: q.b - i, op: '-' }); } this.live = false; nag.done = true; yield 0.7;
    hud.show({ t: 'eq', a: q.a, op: '-', b: q.b }); const left = this.targets.filter((t) => !t.dead), S2 = this.spots(Math.max(1, left.length), 0.8, 'top'); left.forEach((t, i) => { t.keep = true; const f = { x: t.x, y: t.y, k: t.k }; this.tween(0.5, (e) => { t.x = lerp(f.x, S2[i].x, e); t.y = lerp(f.y, S2[i].y, e); t.k = lerp(f.k, S2[i].k, e); }); }); const t = q.a - q.b, wrong = shuffle([t + 1, t - 1, t + 2].filter((x) => x >= 0)).slice(0, 2); const opts = shuffle([{ text: String(t), num: t, say: ['n_' + t], ok: true }, ...wrong.map((x) => ({ text: String(x), num: x, say: ['n_' + x] }))]); this.spawn(opts, 'low'); const Q2 = { ...q, kind: 'sub', prompt: ['l_leaves_q'], again: ['n_' + q.a, 'l_take_away', 'n_' + q.b, 0.1, 'l_leaves_q'], hud: { t: 'eq' }, countTo: t }; this.q = Q2; yield 0.5; this.live = true; this.talk = this.run(ask(Q2)); const nag2 = this.run(this.nag(Q2)); let miss = 0;
    for (;;) { const h = yield () => this.takeHit(); this.hush(); if (h.keep) { this.deflect(h, true); continue; } if (h.o.ok) { const v = { k: 'num', n: t }; this.live = false; nag2.done = true; if (this.talks(v)) { this.bubble(h); yield* this.speak(v); this.mega(h); yield 0.24; } this.explode(h); break; } miss++; this.deflect(h); if (miss >= 2 || this.targets.filter((x) => !x.dead && !x.keep).length === 1) this.targets.filter((x) => !x.keep && x.o?.ok).forEach((x) => { x.glow = true; }); yield 0.3; this.talk = this.run(help(Q2, h.o, miss)); }
    this.live = false; nag2.done = true; record(q.key, 'math', miss === 0); this.addCoins(5); yield 0.3; yield* say(...q.right); yield* yay(miss, true); hud.hide(); this.clear(); return miss;
  }
  // pure fun: blast as many as you can
  *bonus() { hud.hide(); this.mode = 'bonus'; music.play('race'); yield* say('l_bonus'); this.live = true; for (let i = 0; i < 16; i++) { this.bonusOne(i); yield i < 6 ? 0.18 : 0.42; } yield 1.6; this.live = false; this.mode = null; music.play('blast'); this.clear(true); yield 0.3; }
  bonusOne(i) { const g = new THREE.Group(), c = one(BRIGHT); g.add(build([['b', 0, -0.9, 0, 1.8, 1.8, 1.8, c, { seg: 10 }], ['t', 0, -0.55, 0.92, 1.1, 0.1, 1.1, C.yellow]])); this.root.add(g); const w = this.hw * 0.72, d = i % 2 ? 1 : -1; const t = { g, x: -d * (this.hw + 3), y: rnd(this.lo + 1, this.hi - 1), z: TZ + rnd(-2, 3), k: this.unit * 0.55, ph: i, c, free: true, vx: d * rnd(5, 8) * Math.max(0.6, w / 9), o: { ok: true } }; g.scale.setScalar(t.k); this.targets.push(t); }
  // a giant brick rock that falls apart with every tap
  *boss() {
    hud.hide(); this.mode = 'boss'; const g = this.rock(3.6, 46); this.root.add(g); const y = (this.lo + this.hi) / 2 + 0.6, t = { g, x: 0, y, z: TZ - 2, k: this.unit * 0.72, ph: 0, c: ROCK[1], boss: true, o: { ok: true } }; this.targets.push(t); g.position.set(0, y + 8, -120); this.tween(1.4, (e) => { t.in = e; }, ease.out); t.from = -120; sfx('whoosh'); yield 0.5; yield* say('l_boss'); this.live = true; if (store.s.count.blast === 0) this.run((function* (S) { while (S.mode === 'boss' && !S.taps) { const p = S.scr(g.position); fx.hand(p.x, p.y); yield 0.1; } fx.hand(); })(this)); this.taps = 0; let hp = 9, idle = 0;
    while (hp > 0) { const h = yield () => this.takeHit() || ((idle += 1 / 60) > 9 ? 'auto' : null); if (h === 'auto') { idle = 0; this.fire(t); continue; } idle = 0; hp--; this.taps++; fx.hand(); this.boomAt(v3.copy(g.position).add(new THREE.Vector3(rnd(-3, 3), rnd(-3, 3), 3)), ROCK[hp % 3], 26); sfx('boom'); haptic('medium'); this.shake = 0.55; t.kick = 1; const kids = g.children; if (kids.length > 2) { for (let i = 0; i < 4 && kids.length > 2; i++) g.remove(kids[kids.length - 1]); } }
    this.live = false; const p = g.position.clone(); this.root.remove(g); t.dead = true; for (let i = 0; i < 3; i++) this.boomAt(p, i ? pick(BRIGHT) : ROCK[0], 120, 17); sfx('bigboom'); haptic('success'); this.shake = 1.15; fx.count('BOOM!'); this.addCoins(10); yield 0.7; yield* say('a_kaboom'); for (let k = 0; k < 4; k++) { this.boomAt(new THREE.Vector3(rnd(-1, 1) * this.hw * 0.7, rnd(this.lo, this.hi), TZ), pick(BRIGHT), 40, 9); sfx('pop'); yield 0.22; } sfx('fanfare'); yield 0.9; this.mode = null;
  }

  // ---- targets ------------------------------------------------------------------------------------
  layout() {
    const c = this.camera, a = V.w / V.h, P = a < 1; c.aspect = a; c.fov = a < 0.7 ? 60 : a < 1.1 ? 52 : 44; c.position.set(0, 4.6, 15); c.lookAt(0, 4.6, -20); c.updateProjectionMatrix(); c.updateMatrixWorld(); const T = Math.tan((c.fov * Math.PI) / 360), hh = T * (15 - TZ);
    this.hh = hh; this.hw = hh * a; this.hi = 4.6 + hh * (P ? 0.5 : a > 1.5 ? 0.38 : 0.56); this.lo = 4.6 - hh * (P ? (a < 0.7 ? 0.36 : 0.23) : a > 1.5 ? 0.3 : 0.24); this.unit = Math.min(this.hw / (P ? 5.2 : 9.6), hh / 7.6);
    const bh = T * 12.5, hwN = bh * a; this.gk = P ? Math.min(0.66, hwN / 7.2) : 0.62; this.baseY = 4.6 - bh; this.deck.position.set(0, this.baseY + 0.9, 0); this.tur.position.set(0, this.baseY + 1.25, 1.6); this.tur.scale.setScalar(this.gk); this.pk = P ? Math.min(0.8, hwN / 5.6) : 0.72; this.pileX = P ? -hwN * 0.62 : -Math.min(hwN * 0.45, 6.5); this.magS = P ? Math.min(0.72, hwN / 6.6) : 0.72; this.magX = -2 * 1.24 * this.magS; this.magY = this.baseY + (P ? 5.5 : 2.2);
    for (const t of this.targets) if (t.o && !t.free && !t.boss) t.k = Math.min(t.k, this.unit); if (this.pile) { this.pile.position.x = this.pileX; this.pile.scale.setScalar(this.pk); }
  }
  // where to put n targets so they fit any screen shape
  spots(n, k = 1, where = 'mid') {
    const a = V.w / V.h, P = a < 1, wide = a > 1.5, px = hud.bottom(); let cols, x0 = 0, w = this.hw * 1.72, top = this.hi; const low = this.lo;
    if (px) top = Math.min(top, 4.6 + this.hh * (1 - (2 * (px + 14)) / V.h)); let hi = top, lo = low;
    if (P) { cols = where === 'top' ? Math.min(n, 5) : n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4; if (where === 'low') hi = lerp(low, top, 0.6); if (where === 'top') { lo = lerp(low, top, 0.66); w = this.hw * 1.3; } if (where === 'crate') lo = lerp(low, top, 0.3); }
    else { cols = wide ? Math.min(n, n > 6 ? Math.ceil(n / 2) : 6) : n <= 4 ? n : Math.ceil(n / 2); w = this.hw * Math.min(1.62, 0.34 + n * 0.36); if (where === 'top') { cols = Math.min(2, n); x0 = -this.hw * 0.58; w = this.hw * 0.5; } if (where === 'low') { x0 = this.hw * 0.28; w = this.hw * 1.0; } }
    const rows = Math.ceil(n / cols), h = hi - lo, cw = w / cols, ch = h / rows, s = Math.min(cw / 5.2, ch / 4.8, this.unit * 1.25) * (where === 'top' ? 1.35 : k < 1 ? Math.min(1.25, k * 1.7) : 1);
    return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, c = i - r * cols; return { x: x0 + (c - (inRow - 1) / 2) * cw, y: hi - ch * (r + 0.5), k: s }; });
  }
  rock(r, bits = 14) { const g = new THREE.Group(), a = []; a.push(build([['b', 0, -r * 0.75, 0, r * 1.7, r * 1.5, r * 1.5, ROCK[0], { seg: 8 }]])); for (let i = 0; i < bits; i++) { const u = rnd(0, 6.28), w = Math.acos(rnd(-1, 1)), s = rnd(0.5, 0.95) * r; const m = build([['b', 0, -s * 0.4, 0, s, s, s * 0.8, ROCK[i % 3], { seg: 8 }]]); m.position.set(Math.sin(w) * Math.cos(u) * r * 0.85, Math.cos(w) * r * 0.75, Math.sin(w) * Math.sin(u) * r * 0.7); m.rotation.set(rnd(-0.5, 0.5), rnd(0, 3), rnd(-0.5, 0.5)); a.push(m); } g.add(...a); return g; }
  spawn(opts, where = 'mid') { const S = this.spots(opts.length, 1, where), cs = shuffle(BOARD); opts.forEach((o, i) => { const c = opts.length > 4 ? C.blue : cs[i % cs.length], g = new THREE.Group(), b = board(o, { w: 3.9, h: 3.7, d: 0.5, color: c }); b.position.z = 1.1; const back = build([['b', 0, -2.1, 0, 4.4, 1.6, 4.1, c, { seg: 10 }], ['b', -2.5, -1.0, 0, 1, 1.4, 1.8, C.lgrey, { seg: 8 }], ['b', 2.5, -1.0, 0, 1, 1.4, 1.8, C.lgrey, { seg: 8 }], ['k', 0, -2.9, 0, 0.35, 0.9, 0.8, C.orange]]); g.add(back, b); this.root.add(g); const t = { g, b, back, o, x: S[i].x, y: S[i].y, z: TZ, k: S[i].k, ph: i * 1.7, c }; this.targets.push(t); this.fly(t, i); }); }
  fly(t, i) { t.in = 0; t.from = -110; t.g.scale.setScalar(t.k); t.g.position.set(t.x * 2, t.y + 6, -110); this.tween(0.75, (e) => { t.in = e; }, ease.out, i * 0.07); }
  scatter() { for (const t of this.targets) if (!t.dead && !t.keep) { t.dead = true; const d = Math.sign(t.x || 1); this.tween(0.6, (e) => { t.g.position.x = t.x + d * e * 26; t.g.position.y = t.y + e * 9; t.g.rotation.z = -d * e * 3; if (e >= 1) this.root.remove(t.g); }, ease.in); } }
  clear(boom) { for (const t of this.targets) if (t.g.parent) { if (boom && Math.abs(t.g.position.x) < this.hw) this.boomAt(t.g.position, t.c, 14); this.root.remove(t.g); } this.targets = []; this.hitQ = null; }
  explode(t, n = 64) { t.dead = true; this.root.remove(t.g); this.boomAt(t.g.position, t.c, n); sfx('boom'); haptic('success'); this.shake = 0.6; const L = t.b?.userData.content; if (L) { const m = new THREE.Mesh(L.geometry, L.material), s = L.scale.x * t.k, p = t.g.position.clone(); this.scene.add(m); this.tween(0.85, (e, k) => { m.position.set(lerp(p.x, 0, e), lerp(p.y, 7, e), lerp(p.z + 2, -4, e)); m.rotation.y = k * 6.28; m.scale.setScalar(s * (1 + Math.sin(k * 3.14) * 0.4) * (1 - k * k)); if (k >= 1) this.scene.remove(m); }); } }
  boomAt(p, c, n = 40, sp = 10) { this.bursts.burst(p.x, p.y, p.z + 1, { n, colors: [c, c, C.white, C.yellow], speed: sp, up: 2, g: 5, size: 1.15, life: 1.35, vz: 5, spreadX: 2.4, spreadY: 2.4 }); }
  deflect(t, soft) { sfx('boing'); haptic('light'); this.shake = 0.25; t.kick = 1; if (soft) return; t.dead = true; t.b?.traverse((o) => { if (o.isMesh) o.material = mats.ghost; }); t.back?.traverse((o) => { if (o.isMesh) o.material = mats.ghost; }); this.bursts.burst(t.g.position.x, t.g.position.y, t.g.position.z + 2, { n: 8, colors: [C.lgrey], speed: 6, up: 1, g: 8, size: 0.6, life: 0.7 }); this.tween(0.6, (e) => { t.z = lerp(TZ, TZ - 7, e); }); }
  fire(t, p) { const to = t ? t.g.position : p; this.aim.copy(to); this.shoot(to, () => { if (!t || t.dead) return; if (t.free) { t.dead = true; this.root.remove(t.g); this.boomAt(t.g.position, t.c, 26); sfx('boom'); sfx('coin'); haptic('light'); this.shake = 0.3; this.addCoins(1); return; } if (this.live && !this.hitQ) this.hitQ = t; }); }
  shoot(to, done) { this.updateAim(1); this.gun.updateMatrixWorld(); const a = this.tip.getWorldPosition(new THREE.Vector3()), m = new THREE.Group(); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(this.ballG, i ? this.trailM[i] : this.shotM); b.scale.setScalar(1 - i * 0.2); m.add(b); } this.scene.add(m); this.shots.push({ m, a, b: to.clone(), t: 0, d: clamp(a.distanceTo(to) / 105, 0.14, 0.4), done, trail: [a.clone(), a.clone(), a.clone()] }); sfx('pew'); this.recoil = 1; this.bursts.burst(a.x, a.y, a.z, { n: 6, colors: [C.yellow, C.orange], speed: 5, up: 1, g: 0, size: 0.45, life: 0.25 }); }
  shotM = new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false });
  trailM = [0, 0.6, 0.4, 0.22].map((o) => new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: o, toneMapped: false, depthWrite: false }));
  addCoins(n) { this.coins += n; hud.coins(this.coins); }

  // ---- input and per-frame ------------------------------------------------------------------------
  scr(p) { const q = p.clone().project(this.camera); return { x: (q.x * 0.5 + 0.5) * V.w, y: (0.5 - q.y * 0.5) * V.h }; }
  pointer(type, x, y) {
    if (type !== 'down') return; if (this.mode === 'load' && this.live) { const p = this.scr(v3.set(this.pile.position.x, this.pile.position.y + 1.2, 3.4)), r = V.h * 0.1; if (Math.hypot(p.x - x, p.y - y) < Math.max(r, 74)) { this.pileTap = true; return; } for (const b of this.mag) { const q = this.scr(b.position); if (Math.hypot(q.x - x, q.y - y) < 34) { this.magTap = 1; return; } } return; }
    if (!this.live) return; let best = null; for (const t of this.targets) { if (t.dead || t.crate) continue; const p = this.scr(t.g.position), e = this.scr(v3.set(t.g.position.x + 2.6 * t.k * (t.boss ? 1.7 : t.rock ? 0.75 : 1), t.g.position.y, t.g.position.z + 1)), r = Math.max(Math.abs(e.x - p.x) * 1.25, 38), d = Math.hypot(p.x - x, p.y - y); if (d < r && (!best || d < best.d)) best = { d, t }; }
    if (best) { if (this.shots.some((s) => s.tg === best.t) && !best.t.boss) return; this.fire(best.t); this.shots[this.shots.length - 1].tg = best.t; } else { v3.set((x / V.w) * 2 - 1, 1 - (y / V.h) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize(); const k = (TZ * 2 - this.camera.position.z) / v3.z; this.fire(null, this.camera.position.clone().addScaledVector(v3, k)); }
  }
  updateAim(dt) { const p = this.tur.position, dx = this.aim.x - p.x, dy = this.aim.y - (p.y + 1.9), dz = this.aim.z - p.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)); this.tur.rotation.y = dt >= 1 ? yaw : damp(this.tur.rotation.y, yaw, 16, dt); this.gun.rotation.x = dt >= 1 ? pitch : damp(this.gun.rotation.x, pitch, 16, dt); }
  update(dt) {
    this.updateAim(dt); this.recoil = damp(this.recoil, 0, 12, dt); this.gun.position.z = this.recoil * 0.9;
    for (const t of this.targets) { if (t.free && !t.dead) { t.x += t.vx * dt; t.g.position.set(t.x, t.y + Math.sin(this.t * 2 + t.ph) * 0.8, t.z); t.g.rotation.set(this.t + t.ph, this.t * 1.3, 0); if (Math.abs(t.x) > this.hw + 5) { t.dead = true; this.root.remove(t.g); } continue; } if (t.dead && !t.b) continue; if (t.dead && !t.g.parent) continue; const e = t.in ?? 1; t.kick = damp(t.kick || 0, 0, 5, dt); if (t.dead && t.g.position.x !== t.x && Math.abs(t.g.position.x - t.x) > 3) continue; const b = Math.sin(this.t * 1.5 + t.ph); t.g.position.set(lerp(t.x * 2, t.x, e), lerp(t.y + 6, t.y, e) + b * 0.22 * t.k, lerp(t.from ?? t.z, t.z, e) - t.kick * 3); const s = t.k * (1 + (t.glow ? Math.sin(this.t * 7) * 0.07 : 0)); t.g.scale.setScalar(s); if (t.rock || t.boss) t.g.rotation.set(this.t * 0.25 + t.ph, this.t * 0.35 + t.ph, 0); else t.g.rotation.set(Math.sin(this.t * 1.1 + t.ph) * 0.06, Math.sin(this.t * 0.9 + t.ph) * 0.12 + t.kick * Math.sin(this.t * 50) * 0.3, b * 0.03); }
    for (const s of this.shots) { s.t += dt; const k = clamp(s.t / s.d); s.trail.pop(); s.trail.unshift(s.m.children[0].position.clone()); s.m.children[0].position.lerpVectors(s.a, s.b, k); for (let i = 1; i < 4; i++) s.m.children[i].position.copy(s.trail[Math.min(2, i - 1)].lengthSq() ? s.trail[Math.min(2, i - 1)] : s.a); s.m.children[0].scale.setScalar(1 - k * 0.2); if (k >= 1) { s.dead = true; this.scene.remove(s.m); s.done(); } } if (this.shots.some((s) => s.dead)) this.shots = this.shots.filter((s) => !s.dead);
    if (this.magPulse > 0) { this.magPulse -= dt; } if (this.mag) this.mag.forEach((m, i) => { const s = this.magPulse > 0 && i === this.mag.length - 1 ? 1 + Math.sin(this.t * 12) * 0.2 : 1; m.scale.setScalar(s * this.magS); }); if (this.pile) { this.pile.position.y = this.baseY + 1.1; this.pile.rotation.z = Math.sin(this.t * 2) * 0.03; }
    this.planets.forEach((p, i) => { p.rotation.y += dt * 0.05 * (i + 1); }); this.junk.rotation.z = Math.sin(this.t * 0.05) * 0.1; this.bursts.update(dt); const c = this.camera; c.position.set(Math.sin(this.t * 0.4) * 0.35, 4.6 + Math.sin(this.t * 0.55) * 0.2, 15); this.applyShake(); c.lookAt(0, 4.6, -20); c.updateMatrixWorld();
  }
  dispose() { fx.hand(); fx.introOff(); fx.toolsOff(); hud.close(); super.dispose(); }
}
export { letters, cylinder, buildGeo };
