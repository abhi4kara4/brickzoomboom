// What Smash and Train share: going through the mission, asking, helping, listening to the answer, and paying out coins.
import { Stage, THREE, V, shuffle, clamp, damp } from '../core/engine.js';
import { hud, fx } from '../ui.js';
import { voice, say, sfx, haptic } from '../core/audio.js';
import { store } from '../core/store.js';
import { plan, record, introduce, voiceOf } from '../learn/brain.js';
import { ask, help, cheer } from '../learn/coach.js';
import { sayIt, speakMode } from '../learn/speak.js';
import { ending } from '../finale.js';

const v3 = new THREE.Vector3();
/* A game built on this gives:  put(options) shows the answers,  *win(t) the right one was tapped,  *hold(t) it waits behind a shield while he says it,
   refuse(t) the wrong one was tapped,  away() clears the rest,  spot(t) where an answer is on the screen. */
export class Quiz extends Stage {
  constructor(app, mode) { super(app); this.mode = mode; this.plan = (window.__TEST && window.__PLAN) || plan(mode); this.coins = 0; this.T = []; this.live = false; this.hitQ = null; }
  *mission({ hello, first, tip, special = {}, between = null, grand }) {
    const P = this.plan, G = P.slots; this.tip = tip; hud.open(P.length + 1, () => this.app.home(), (g) => this.again(g), G.length, { wide: !!P.line }); hud.coins(0); voice.prep(P.flatMap((q) => [q.prompt, q.again, q.right])); this.fresh = !store.s.count[this.mode]; yield 0.5; yield* say(this.fresh ? first : P.line && !store.s.count.lines ? 'l_secret_line' : hello); yield 0.1;
    for (let i = 0; i < P.length; i++) { hud.pip(i, 'now'); const q = P[i], f = special[q.kind], miss = f ? yield* f.call(this, q, i) : yield* this.question(q, { first: i === 0, i }); hud.pip(i, miss ? 'ok2' : 'ok'); if (q.slot != null) { hud.collect(q.slot, G[q.slot]); sfx('snap'); } this.app.tally(miss); yield 0.2; if (between && i < P.length - 1) yield* between.call(this, i + 1); }
    hud.hide(); yield* grand.call(this); hud.close(); const m = yield* ending(P); this.app.tally(m); this.app.finish(this.mode, { coins: this.coins });
  }
  // ask one question and wait for the right answer. note = false when the answer is recorded somewhere else
  *question(q, { first = false, note = true, i = 0 } = {}) {
    if (q.intro) { introduce(q.key); fx.intro(q.intro); sfx('unlock'); yield* say(...q.intro.say); yield 0.3; fx.introOff(); }
    let opts = q.options; if (opts.length > 3) { const ok = opts.find((o) => o.ok); opts = shuffle([ok, ...opts.filter((o) => !o.ok).slice(0, 2)]); }
    this.q = q; hud.show(q.hud); this.put(opts, q); this.live = false; yield 0.4; this.live = true; this.hitQ = null; this.talk = this.run(ask(q)); let miss = 0; const nag = this.run(this.nag(q)); if (first && this.fresh) this.run(this.showTap());
    for (;;) {
      const h = yield () => this.takeHit(); this.hush(); fx.hand();
      if (h.o.ok) {
        this.live = false; nag.done = true; if (note) record(q.key, q.subject, miss === 0, q.extra, q.own); const v = voiceOf(q), m = speakMode(), t = v && m !== 'off' && !(m === 'with' && v.k === 'num');
        if (t) { const off = this.hold(h); hud.hide(); yield* sayIt(v, { why: this.told ? null : 'l_smash' }); this.told = true; off?.(); }
        yield* this.win(h, { spoke: t, q, i }); this.pay(miss ? 3 : 5); yield* cheer(q, miss, t && m === 'on'); hud.hide(); this.away(); this.q = null; return miss;
      }
      miss++; this.refuse(h); yield 0.3; if (miss >= 2 || this.T.filter((t) => !t.dead).length === 1) this.T.filter((t) => t.o?.ok).forEach((t) => { t.glow = true; }); this.talk = this.run(help(q, h.o, miss));
    }
  }
  pay(n) { this.coins += n; hud.coins(this.coins); sfx('coin'); }
  takeHit() { const h = this.hitQ; this.hitQ = null; return h; }
  hush() { if (this.talk) this.talk.done = true; voice.stop(); hud.unlit(); hud.talk(false); }
  again(g) { if (this.q && this.live) { this.hush(); this.talk = this.run(g ? say('ph_' + (this.app.g2p[g] || g)) : ask(this.q, true)); } }
  *nag(q) { const S = this; let n = 0, t = 0; for (;;) { yield 0.25; if (voice.busy || !this.live) { t = 0; continue; } t += 0.25; if (t > (n ? 5 : 3.8)) { t = 0; n++; const m = n; this.talk = this.run((function* () { yield* ask(q, true); if (m <= 2) yield* say(0.15, S.tip); })()); if (n >= 4) this.T.filter((x) => x.o?.ok).forEach((x) => { x.glow = true; }); } } }
  *showTap() { yield () => this.live && !voice.busy; const k = this.T.find((x) => x.o?.ok); while (k && this.live && !k.dead && this.T.includes(k)) { const p = this.spot(k); fx.hand(p.x, p.y); yield 0.1; } fx.hand(); }
  scr(x, y, z) { v3.set(x, y, z).project(this.camera); return { x: (v3.x * 0.5 + 0.5) * V.w, y: (0.5 - v3.y * 0.5) * V.h }; }
  // a tall question card must never cover the answers: the whole picture slides down just enough.   y, z: the top edge of the answers
  clearCard(dt, y, z) { const c = this.camera, was = this.down || 0, top = this.scr(0, y, z).y - was, want = this.T.length && this.q ? clamp(hud.bottom() + 14 - top, 0, V.h * 0.32) : 0; this.down = damp(was, want, 7, dt || 1); if (this.down > 0.5 || was > 0.5) c.setViewOffset(V.w, V.h, 0, -this.down, V.w, V.h); else if (c.view?.enabled) c.clearViewOffset(); }
  // the answer nearest to the finger, if it is near enough
  near(x, y, list = this.T) { let b = null; for (const t of list) { if (t.dead) continue; const p = this.spot(t), dx = Math.abs(p.x - x), dy = Math.abs(p.y - y), d = Math.hypot(dx, dy); if (dx < Math.max(p.w, 36) && dy < Math.max(p.h, 40) && (!b || d < b.d)) b = { d, t }; } return b?.t || null; }
  dispose() { fx.hand(); fx.introOff(); fx.toolsOff(); hud.close(); super.dispose(); }
}
export { haptic };
