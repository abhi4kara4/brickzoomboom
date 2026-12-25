// STORY: he reads sentences and little stories himself, on a small brick theatre stage.  The reading test for sentences happens here too.
import { Stage, THREE, V, makeSky, addLights, shuffle } from '../core/engine.js';
import { C, mats, build, buildGeo, Bursts, tint, stud, mergeGeometries } from '../core/bricks.js';
import { hud, fx } from '../ui.js';
import { say, voice, sfx, haptic, music } from '../core/audio.js';
import { storyPlan, pickStory, record, readWord, MAXR, lineOf } from '../learn/brain.js';
import { speakMode } from '../learn/speak.js';
import { sid, toks } from '../content.js';
import { store } from '../core/store.js';
import { crew } from '../heroes.js';
import { lineUI, readAndPick, readAloud, hearLine, pickCard, praiseLine } from '../lines.js';

export class Story extends Stage {
  constructor(app, { exam = false } = {}) {
    super(app); music.play('build'); this.exam = exam; const s = this.scene; s.fog = null; s.add(makeSky({ top: 0x1b1550, mid: 0x4a2b8c, low: 0xb06bd8, sun: 0, stars: 260 })); this.lights = addLights(s, { size: 20, far: 70, pos: [4, 18, 18], sun: 2.6, amb: 0.75, env: 0.8 });
    const p = [['b', 0, -1.2, -2, 40, 14, 1.2, 0xb8743a, { seg: 6 }], ['t', 0, -2.6, 6.2, 70, 6, 1.6, 0x7a3fb8, { ch: 0.05 }]]; for (let i = 0; i < 13; i++) p.push(['t', -18 + i * 3, 0, -2, 0.12, 13.6, 0.03, 0x8f5526, { ch: 0.01 }]);
    // red brick curtains, a gold frame, and lamps along the edge
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) p.push(['c', d * (11.5 + i * 1.7), 0, -6 + (i % 2) * 0.7, 0.98, 17, 0, i % 2 ? 0xd8262f : 0xb51a26, { seg: 14 }]); for (let i = 0; i < 17; i++) p.push(['b', -16 + i * 2, 15.2 - Math.abs(Math.sin(i * 1.57)) * 0.0 - (i % 2) * 0.9, -5, 2, 2, 2.6, i % 2 ? 0xb51a26 : 0xd8262f, { seg: 8, sk: () => 0 }]); p.push(['b', 0, 17.6, -4.6, 40, 2, 1.4, C.gold, { seg: 6 }]); for (let i = 0; i < 9; i++) p.push(['b', -14 + i * 3.5, 0, 4.4, 1.5, 1, 0.7, C.navy, { seg: 8, sk: () => 0 }], ['o', -14 + i * 3.5, 0.95, 4.4, 0.46, 0, 0, C.yellow]);
    const back = []; for (let x = -9; x <= 9; x++) for (let y = 0; y < 8; y++) back.push(['t', x * 2, y * 2 + 0.02, -8.4, 1.96, 0.5, 1.96, (x + y) % 2 ? 0x3566d6 : 0x2f5cc6, { ch: 0.05 }]); p.push(...back, ['o', 6.6, 12.4, -7.7, 1.5, 0, 0, C.yellow, { sz: 0.25 }], ...[[-7, 12], [-3.4, 13.6], [2, 12.8], [9.6, 9.6], [-9.6, 9], [-1, 10.8]].map(([x, y]) => ['o', x, y, -7.8, 0.3, 0, 0, C.white, { sz: 0.4 }])); s.add(build(p));
    const sg = tint(stud(8, 0.42, 0.18).clone(), 0xb06c34), st = []; for (let x = -9; x <= 9; x++) for (let z = -3; z <= 2; z++) st.push(sg.clone().translate(x * 2, 0, z * 2 - 1)); const sm = new THREE.Mesh(mergeGeometries(st), mats.plastic); sm.receiveShadow = true; s.add(sm); this.bursts = new Bursts(s, 260); this.spots = [-6, 0, 6].map((x) => { const m = new THREE.Mesh(new THREE.ConeGeometry(3.4, 17, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, 8, -3); s.add(m); return m; });
    this.layout(); this.run(exam ? this.test() : store.s.lvR >= MAXR ? this.tale() : this.lines());
  }
  layout() { const c = this.camera, a = V.w / V.h; c.aspect = a; c.fov = a < 0.7 ? 62 : a < 1 ? 52 : 40; c.updateProjectionMatrix(); }
  update(dt) { const c = this.camera, p = V.portrait; c.position.set(Math.sin(this.t * 0.25) * 0.8, p ? 8.4 : 7.6, p ? 21 : 23); this.applyShake(); c.lookAt(0, p ? 6.6 : 7.2, -4); this.spots.forEach((m, i) => { m.rotation.z = Math.sin(this.t * 0.5 + i * 2) * 0.16; }); this.bursts.update(dt); c.updateMatrixWorld(); }
  bang() { for (const x of [-6, 0, 6]) this.bursts.burst(x, 9, -1, { n: 26, speed: 7, up: 6, size: 0.7, life: 1.8, g: 9, flat: true }); }
  open(n) { hud.open(n, () => this.app.home(), () => {}, 0, { exam: this.exam }); hud.coins(0); this.coins = 0; }
  pay(n) { this.coins += n; hud.coins(this.coins); sfx('coin'); }
  // four sentences: read, then find the picture
  *lines() {
    const P = storyPlan(4); this.open(4); voice.prep(P.map((l) => 'y_' + l.id)); yield 0.4; yield* say('l_story'); let k = 0;
    for (const L of P) { hud.pip(k, 'now'); const r = yield* this.one(L); hud.pip(k++, r.miss ? 'ok2' : 'ok'); this.app.tally(r.miss); this.pay(r.miss ? 5 : 10); }
    hud.close(); this.app.finish('story', { coins: this.coins });
  }
  *one(L, test = false) { lineUI.open(L); sfx('whoosh'); yield 0.3; const r = yield* readAndPick(L, { test }); if (!r.wrong) this.bang(); yield 0.35; if (!test) { lineUI.noCards(); lineUI.show(L.pic); lineUI.mark(L.toks.map(() => true)); yield* say('y_' + L.id, 0.1, praiseLine()); yield 0.35; } else yield 0.5; lineUI.close(); return r; }
  /* One small story, line by line, and a question at the end. */
  *read(S, test = false) {
    let miss = 0; const live = speakMode() === 'on'; for (let i = 0; i < S.lines.length; i++) {
      const [text, pic] = S.lines[i], L = { id: sid(text), text, toks: toks(text), pic, alt: [] }; lineUI.open(L); sfx('whoosh'); yield 0.3; let got;
      if (live) { const r = yield* hearLine(L, { ask: i ? 'l_read_self' : 'l_read_line' }); crew.leave('nim'); crew.shade(0); got = r.got; if (r.tries) miss++; } else { let done = false; lineUI.can = true; yield* say(i ? 'l_read_self' : 'l_read_done'); fx.tools('tick', () => { done = true; }); yield () => done; fx.toolsOff(); lineUI.can = false; got = L.toks.map((_, k) => !lineUI.helped.has(k)); }
      lineUI.show(pic); this.bang(); yield* readAloud(L); if (live) L.toks.forEach((t, k) => { if (got[k]) readWord(t); }); yield 0.7; lineUI.close();
    }
    const q = { id: 'sq', text: S.q, toks: toks(S.q), pic: S.a[0], alt: S.a.slice(1) }; lineUI.open(q); yield 0.2; const wrong = yield* this.answer(q, S, test); if (!wrong) this.bang(); yield 0.4; lineUI.close(); if (!test) record('H:' + S.id, 'read', wrong === 0); void miss; return wrong;
  }
  *answer(q, S, test) { yield* say('l_sq_' + S.id); let hit = null, miss = 0; const o = shuffle([{ pic: q.pic, ok: true }, ...q.alt.map((pic) => ({ pic }))]); lineUI.cards(o, (k) => { hit = k; }); this.o = o; this.pick = (k) => { hit = k; }; let idle = 0; for (;;) { yield () => hit !== null || ((idle += 1 / 60) > 9 && !voice.busy); idle = 0; if (hit === null) { yield* say('l_sq_' + S.id); continue; } const k = hit; hit = null; voice.stop(); if (o[k].ok) { lineUI.right(k); sfx('yay'); haptic('success'); break; } miss++; lineUI.wrong(k); sfx('bonk'); if (test) { lineUI.glow(o.findIndex((x) => x.ok)); yield* say('l_test_right'); yield 0.6; break; } yield* say('l_try_again', 0.1, 'l_sq_' + S.id); if (miss >= 2) lineUI.glow(o.findIndex((x) => x.ok)); } this.o = null; return miss; }
  *tale() {
    const S = pickStory(), L = storyPlan(1)[0]; this.open(3); voice.prep(S.lines.map(([t]) => 'y_' + sid(t))); yield 0.4; hud.pip(0, 'now'); const a = yield* this.one(L); hud.pip(0, a.miss ? 'ok2' : 'ok'); this.app.tally(a.miss); this.pay(a.miss ? 5 : 10); hud.pip(1, 'now'); yield* say('l_story_go'); const w = yield* this.read(S); hud.pip(1, 'ok'); hud.pip(2, w ? 'ok2' : 'ok'); this.app.tally(w); this.pay(w ? 15 : 25); sfx('fanfare'); haptic('success'); this.bang(); yield* say('l_the_end'); yield 0.3; hud.close(); this.app.finish('story', { coins: this.coins });
  }
  // the champion test: five sentences, or four and a story once he is that far
  *test() {
    const top = store.s.lvR >= MAXR, P = storyPlan(top ? 4 : 5, true); this.open(5); voice.prep(P.map((l) => 'y_' + l.id)); yield 0.4; yield* say('l_test_go5'); let right = 0, k = 0;
    for (const L of P) { hud.pip(k, 'now'); const r = yield* this.one(L, true); if (!r.wrong) right++; hud.pip(k++, r.wrong ? 'no' : 'ok'); this.app.tally(r.wrong); }
    if (top) { hud.pip(k, 'now'); yield* say('l_story_go'); const w = yield* this.read(pickStory(), true); if (!w) right++; hud.pip(k, w ? 'no' : 'ok'); this.app.tally(w); } hud.close(); yield 0.2; this.app.tested('read', right, 5);
  }
  dispose() { fx.toolsOff(); hud.close(); lineUI.close(); super.dispose(); }
}
export { pickCard, lineOf, buildGeo };
