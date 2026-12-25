// Voice clips, sound effects and music. Voice timing runs on the game clock, so pausing pauses everything.
import { store } from './store.js';

const VO = window.__VOICE || {}, MU = window.__MUSIC || {};
let ctx = null, master, sfxBus, musBus, voBus, voAn, anBuf, noiseBuf, unlocked = false;
const bufs = new Map(), loading = new Map();
const b64 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };

export function unlockAudio() {
  try {
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 0.84; master.connect(comp); sfxBus = ctx.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master); musBus = ctx.createGain(); musBus.gain.value = 0; musBus.connect(master); voBus = ctx.createGain(); voBus.gain.value = 1.25; voBus.connect(master); voAn = ctx.createAnalyser(); voAn.fftSize = 1024; anBuf = new Float32Array(1024); voBus.connect(voAn);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
    if (!unlocked) { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); unlocked = true; if (music.want) music.play(music.want); }
  } catch (e) { console.warn('audio', e); }
}
export const suspendAudio = (off) => { if (ctx) off ? ctx.suspend() : ctx.resume(); };
export const audioCtx = () => ctx;
// While the game listens, music and engine noise go silent so only the child is heard.
let hushed = false; export function quiet(on) { hushed = on; if (!ctx) return; const t = ctx.currentTime; musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(on ? 0 : store.s.music ? MV : 0, t, on ? 0.04 : 0.3); sfxBus.gain.setTargetAtTime(on ? 0 : 0.5, t + (on ? 0.46 : 0), 0.04); }
// iPhones route sound differently while the microphone is open
export function micOn(on) { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'play-and-record' : 'playback'; } catch (e) {} try { window.webkit?.messageHandlers?.native?.postMessage({ type: 'mic', on }); } catch (e) {} }

// notes for the person testing the app from Xcode
export function tell(text) { try { window.webkit?.messageHandlers?.native?.postMessage({ type: 'log', text }); } catch (e) {} }

// Letter sounds come from a real person, unless a grown-up picked Nim or recorded their own. A few have no clear recording and stay with Nim.
const clip = (id) => (id.startsWith('ph_') && store.s.letters !== 'nim' && !recs[id.slice(3)] && VO['rp_' + id.slice(3)] ? 'rp_' + id.slice(3) : id);

function load(id, table = VO) {
  if (table === VO) id = clip(id); const key = id; if (bufs.has(key)) return Promise.resolve(bufs.get(key)); if (loading.has(key)) return loading.get(key);
  if (table === VO && id.startsWith('ph_') && recs[id.slice(3)] && ctx) { const b = recBuf(id.slice(3)); bufs.set(key, b); return Promise.resolve(b); } const src = table[id]; if (!src || !ctx) return Promise.resolve(null);
  const p = new Promise((res) => { ctx.decodeAudioData(b64(typeof src === 'string' ? src : src.a), (b) => { bufs.set(key, b); loading.delete(key); res(b); }, () => { loading.delete(key); res(null); }); });
  loading.set(key, p); return p;
}

// --- letter sounds in a grown-up's own voice ---------------------------------------------------------
// Kept on this device only. 24,000 samples a second, one byte each.
const RATE = 24000, RKEY = 'brickzoomboom.rec.'; export const recs = {};
try { Object.assign(recs, window.__RECS__ || {}); } catch (e) {} try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(RKEY)) recs[k.slice(RKEY.length)] ??= localStorage.getItem(k); } } catch (e) {}
const enc = (x) => { const s = x < 0 ? -1 : 1, m = Math.log(1 + 255 * Math.min(1, Math.abs(x))) / Math.log(256); return Math.round(127.5 + 127.5 * s * m); }, dec = (b) => { const y = (b - 127.5) / 127.5, s = y < 0 ? -1 : 1; return (s * (Math.pow(256, Math.abs(y)) - 1)) / 255; };
function recBuf(k) { const b = atob(recs[k]), a = ctx.createBuffer(1, b.length, RATE), d = a.getChannelData(0); for (let i = 0; i < b.length; i++) d[i] = dec(b.charCodeAt(i)); return a; }
// takes out the low rumble a phone picks up from the room and from the hand that holds it
function noRumble(x, rate) { const w = (2 * Math.PI * 90) / rate, c = Math.cos(w), a = Math.sin(w) / Math.SQRT2, d = 1 + a, y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = (((1 + c) / 2) * (x[i] - 2 * p + q) + 2 * c * r - (1 - a) * s) / d; q = p; p = x[i]; s = r; r = v; y[i] = v; } return y; }
// x: samples at any rate. Trims the quiet ends, evens out the loudness and saves. Returns false if nothing stood out from the room. Phones record very quietly, so only the difference counts.
export function saveRec(k, x, rate) {
  x = noRumble(x, rate); const w = Math.round(rate * 0.01), over = (y) => { const e = []; for (let i = 0; i + w <= y.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += y[i + j] * y[i + j]; e.push(Math.sqrt(s / w)); } const room = Math.max([...e].sort((p, q) => p - q)[Math.floor(e.length * 0.12)] || 0, 1e-7); return e.map((v) => v / room); };
  // how far each moment stands out from the room, listening to all of it and to the hiss alone
  const e1 = over(x), e2 = over(x.map((v, i) => v - 0.95 * (x[i - 1] || 0))), e = e1.map((v, i) => Math.max(v, e2[i])), top = Math.max(...e), on = e.map((v, i) => (v > Math.max(top * 0.06, 2) ? i : -1)).filter((i) => i >= 0); if (top < 3 || on.length < 3) return false;
  const a = Math.max(0, (on[0] - 2) * w), b = Math.min(x.length, (on[on.length - 1] + 5) * w), n = Math.min(RATE * 1.6, Math.floor(((b - a) / rate) * RATE)); let pk = 0; for (let i = a; i < b; i++) pk = Math.max(pk, Math.abs(x[i])); const g = 0.75 / pk, f = RATE * 0.02; let s = ''; for (let i = 0; i < n; i++) { const p = a + (i * rate) / RATE, j = Math.floor(p), v = x[j] + ((x[j + 1] ?? x[j]) - x[j]) * (p - j); s += String.fromCharCode(enc(v * g * Math.min(1, i / f, (n - i) / f))); }
  recs[k] = btoa(s); bufs.delete('ph_' + k); keepRec(k); return true;
}
export function dropRec(k) { delete recs[k]; bufs.delete('ph_' + k); keepRec(k); }
function keepRec(k) { try { recs[k] ? localStorage.setItem(RKEY + k, recs[k]) : localStorage.removeItem(RKEY + k); } catch (e) {} try { window.webkit?.messageHandlers?.native?.postMessage({ type: 'rec', key: k, data: recs[k] ?? null }); } catch (e) {} }

// --- voice --------------------------------------------------------------------------------------
class Voice {
  constructor() { this.q = []; this.cur = null; this.t = 0; this.node = null; this.log = []; this.onStart = null; }
  prep(ids) { if (ctx) for (const i of ids.flat(3)) if (typeof i === 'string') load(i); }
  /* say('l_hello', 0.3, 'w_cat')  numbers are pauses. Returns a ticket whose .done turns true at the end. */
  say(...ids) { this.stop(); return this.add(...ids); }
  add(...ids) { const tk = { done: false, on: null }; ids = ids.flat(3).filter((x) => x != null && x !== ''); this.prep(ids);
    ids.forEach((id, i) => this.q.push({ id, tk, last: i === ids.length - 1 })); if (!ids.length) tk.done = true; return tk; }
  stop() { if (this.node) { try { const g = this.node.g.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0, ctx.currentTime, 0.015); this.node.s.stop(ctx.currentTime + 0.08); } catch (e) {} this.node = null; }
    for (const x of this.q) x.tk.done = true; if (this.cur) this.cur.tk.done = true; this.q = []; this.cur = null; this.t = 0; this.held = 0; }
  get busy() { return !!this.cur || this.q.length > 0; }
  // how loud the voice is right now, 0 to 1. The heroes' mouths follow it.
  level() { if (!this.cur || typeof this.cur.id === 'number') return 0; if (!ctx || ctx.state !== 'running' || !this.node) return 0.12 + 0.3 * Math.abs(Math.sin(this.t * 13)); voAn.getFloatTimeDomainData(anBuf); let e = 0; for (let i = 0; i < 1024; i++) e += anBuf[i] * anBuf[i]; return Math.min(1, Math.sqrt(e / 1024) * 4.2); }
  update(dt) {
    if (this.cur) { this.t -= dt; if (this.t > 0) return; if (this.cur.last) this.cur.tk.done = true; this.cur = null; this.node = null; }
    if (!this.q.length) { duck(false); return; }
    const n = this.q[0];
    if (typeof n.id === 'number') { this.q.shift(); this.cur = n; this.t = n.id; return; }
    const id = clip(n.id); if (ctx && store.s.voice && VO[id] && !bufs.has(id)) { load(id); this.held = (this.held || 0) + dt; if (this.held < 1.2) return; }
    this.held = 0; this.q.shift(); this.cur = n; const m = VO[id]; this.t = (n.id.startsWith('ph_') && bufs.has(id) ? bufs.get(id).duration : m ? m.d : 0.4) + 0.05; this.log.push(n.id); if (this.log.length > 400) this.log.shift(); if (!m) console.warn('no clip', n.id);
    if (this.onStart) this.onStart(n.id, this.t);
    if (ctx && store.s.voice && bufs.has(id)) { duck(true); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs.get(id); this.src = id; g.gain.value = n.id.startsWith('ph_') ? 1.3 : 1; s.connect(g); g.connect(voBus); s.start(); this.node = { s, g }; }
  }
}
export const voice = new Voice();
// how long a clip is, in seconds
export const clipLen = (id) => VO[clip(id)]?.d || 0;
export function* say(...ids) { const t = voice.say(...ids); yield () => t.done; }
export function* sayMore(...ids) { const t = voice.add(...ids); yield () => t.done; }

// --- music ------------------------------------------------------------------------------------------
let ducked = false; const MV = 0.34;
function duck(on) { if (!ctx || hushed || on === ducked) return; ducked = on; musBus.gain.setTargetAtTime(store.s.music ? (on ? MV * 0.38 : MV) : 0, ctx.currentTime, on ? 0.06 : 0.35); }
export const music = { want: null, cur: null,
  play(name) { this.want = name; if (!ctx || !store.s.music) { this.halt(); return; } if (this.cur?.name === name) return; const tag = {}; this.tag = tag;
    load('mu_' + name, MU).then((b) => { if (!b || this.tag !== tag) return; this.halt(); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; const L = MU['mu_' + name].loop; s.loopStart = 0.15; s.loopEnd = 0.15 + L;
      g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.25); s.connect(g); g.connect(musBus); s.start(0, 0.15); this.cur = { name, s, g }; ducked = true; duck(false); }); },
  halt() { if (this.cur && ctx) { const { s, g } = this.cur; g.gain.setTargetAtTime(0, ctx.currentTime, 0.18); try { s.stop(ctx.currentTime + 0.9); } catch (e) {} } this.cur = null; },
  refresh() { if (store.s.music) { const w = this.want; if (w) this.play(w); } else this.halt(); if (ctx) musBus.gain.setTargetAtTime(store.s.music ? MV : 0, ctx.currentTime, 0.1); } };

// --- sound effects, all made on the spot ---------------------------------------------------------------
const now = () => ctx.currentTime;
function tone(f, d, { type = 'sine', v = 0.3, to = null, at = 0, a = 0.004, q = null } = {}) { const t = now() + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + d); let n = o; if (q) { const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = q; o.connect(l); n = l; } n.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.02); }
function hiss(d, { v = 0.3, f = 2000, to = null, type = 'bandpass', q = 1, at = 0, a = 0.003 } = {}) { const t = now() + at, s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0006, t + d); s.connect(l); l.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03); }
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
let coinN = 0, coinT = 0;
const FX = {
  snap() { hiss(0.03, { v: 0.5, f: 3200, q: 2 }); tone(1250, 0.05, { type: 'triangle', v: 0.3, to: 700 }); hiss(0.04, { v: 0.35, f: 1500, q: 3, at: 0.035 }); tone(520, 0.07, { type: 'triangle', v: 0.32, to: 330, at: 0.035 }); },
  tap() { tone(620, 0.07, { type: 'triangle', v: 0.28, to: 880 }); hiss(0.02, { v: 0.16, f: 4000 }); },
  coin() { const t = now(); coinN = t - coinT < 0.5 ? Math.min(coinN + 1, 9) : 0; coinT = t; const b = [76, 78, 80, 81, 83, 85, 87, 88, 90, 92][coinN]; tone(N(b), 0.09, { type: 'square', v: 0.09, q: 5000 }); tone(N(b + 5), 0.2, { type: 'square', v: 0.09, at: 0.06, q: 5000 }); },
  count(n = 1) { tone(N(60 + n * 2), 0.25, { type: 'triangle', v: 0.34 }); tone(N(72 + n * 2), 0.12, { v: 0.12 }); },
  boost() { hiss(0.9, { v: 0.5, f: 300, to: 5000, q: 0.8, a: 0.05 }); tone(90, 0.8, { type: 'sawtooth', v: 0.16, to: 420, q: 1600 }); tone(135, 0.8, { type: 'sawtooth', v: 0.1, to: 630, q: 1800 }); },
  boing() { const t = now(), o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(320, t + 0.35); l.frequency.value = 17; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.34, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); o.connect(g); g.connect(sfxBus); o.start(t); l.start(t); o.stop(t + 0.52); l.stop(t + 0.52); },
  pew() { tone(1500, 0.16, { type: 'square', v: 0.13, to: 220, q: 4200 }); tone(2100, 0.12, { type: 'sawtooth', v: 0.07, to: 300 }); hiss(0.08, { v: 0.2, f: 3500, to: 900 }); },
  boom() { tone(150, 0.55, { v: 0.75, to: 34 }); hiss(0.6, { v: 0.55, f: 1600, to: 140, type: 'lowpass', q: 0.6 }); for (let i = 0; i < 9; i++) { const at = 0.05 + Math.random() * 0.5; hiss(0.025, { v: 0.2, f: 1800 + Math.random() * 2600, q: 5, at }); tone(500 + Math.random() * 900, 0.04, { type: 'triangle', v: 0.09, at }); } },
  bigboom() { FX.boom(); tone(80, 1.3, { v: 0.8, to: 24, at: 0.08 }); hiss(1.4, { v: 0.5, f: 900, to: 70, type: 'lowpass', q: 0.5, at: 0.05 }); for (let i = 0; i < 26; i++) { const at = 0.2 + Math.random() * 1.2; hiss(0.03, { v: 0.16, f: 1500 + Math.random() * 3000, q: 6, at }); } },
  crash() { hiss(0.22, { v: 0.4, f: 1200, to: 400, q: 0.7 }); for (let i = 0; i < 8; i++) { const at = Math.random() * 0.28; hiss(0.022, { v: 0.24, f: 1600 + Math.random() * 2600, q: 5, at }); tone(420 + Math.random() * 700, 0.04, { type: 'triangle', v: 0.12, at }); } },
  // the brick train: a whistle and a puff of steam
  choo() { for (const [at, d] of [[0, 0.24], [0.34, 0.7]]) { [554, 698, 831].forEach((f, i) => { tone(f, d, { type: 'square', v: 0.05, at, a: 0.03, q: 1900, to: f * (i ? 0.985 : 0.97) }); tone(f * 1.004, d, { type: 'triangle', v: 0.1, at, a: 0.03 }); }); hiss(d, { v: 0.1, f: 2400, at, a: 0.04, q: 0.8 }); } },
  chuff() { hiss(0.13, { v: 0.2, f: 620, to: 260, q: 0.9, a: 0.012 }); hiss(0.07, { v: 0.09, f: 2600, q: 0.7, a: 0.006 }); },
  whoosh() { hiss(0.32, { v: 0.26, f: 500, to: 2600, q: 1.1, a: 0.08 }); },
  ding() { tone(N(79), 0.16, { type: 'triangle', v: 0.3 }); tone(N(84), 0.26, { type: 'triangle', v: 0.3, at: 0.09 }); }, shield() { tone(180, 0.5, { type: 'sine', v: 0.3, to: 520 }); tone(720, 0.4, { type: 'triangle', v: 0.1, to: 1080, at: 0.05 }); hiss(0.4, { v: 0.12, f: 2600, to: 5200, a: 0.1 }); },
  tick() { tone(N(69), 0.16, { type: 'square', v: 0.16, q: 2600 }); }, go() { for (const n of [69, 73, 76, 81]) tone(N(n), 0.6, { type: 'square', v: 0.09, q: 3600 }); },
  star(i = 0) { [0, 4, 7, 12].forEach((k, j) => tone(N(76 + i * 3 + k), 0.4, { type: 'triangle', v: 0.17, at: j * 0.05 })); },
  yay() { [60, 64, 67, 72].forEach((n, i) => { tone(N(n), 0.18, { type: 'square', v: 0.09, at: i * 0.08, q: 3000 }); tone(N(n + 12), 0.2, { type: 'triangle', v: 0.13, at: i * 0.08 }); }); [72, 76, 79].forEach((n) => tone(N(n), 0.5, { type: 'triangle', v: 0.13, at: 0.32 })); },
  fanfare() { const s = [[67, 0], [67, 0.13], [67, 0.26], [72, 0.39], [76, 0.66], [79, 0.93], [84, 1.2]]; for (const [n, t] of s) { tone(N(n), 0.3, { type: 'sawtooth', v: 0.09, at: t, q: 2600 }); tone(N(n - 5), 0.3, { type: 'square', v: 0.05, at: t, q: 2000 }); } [72, 76, 79, 84].forEach((n) => tone(N(n), 1.3, { type: 'sawtooth', v: 0.06, at: 1.2, q: 3000 })); hiss(1.3, { v: 0.14, f: 7000, at: 1.2, type: 'highpass' }); },
  unlock() { for (let i = 0; i < 14; i++) tone(N(60 + [0, 2, 4, 7, 9][i % 5] + 12 * ((i / 5) | 0)), 0.4, { type: 'triangle', v: 0.13, at: i * 0.055 }); hiss(1.2, { v: 0.1, f: 3000, to: 9000, at: 0.1, a: 0.5 }); },
  bonk() { tone(230, 0.14, { type: 'triangle', v: 0.4, to: 120 }); hiss(0.05, { v: 0.2, f: 700 }); }, pop() { tone(420, 0.09, { v: 0.4, to: 1100 }); },
  launch() { hiss(3, { v: 0.6, f: 180, to: 1400, type: 'lowpass', q: 0.5, a: 0.4 }); tone(55, 3, { type: 'sawtooth', v: 0.2, to: 190, q: 500, a: 0.4 }); }, honk() { for (const t of [0, 0.26]) { tone(311, 0.2, { type: 'square', v: 0.12, at: t, q: 1800 }); tone(392, 0.2, { type: 'square', v: 0.12, at: t, q: 1800 }); } }, roar() { tone(190, 0.9, { type: 'sawtooth', v: 0.3, to: 70, q: 900 }); hiss(0.9, { v: 0.4, f: 500, to: 180, q: 1.2 }); }, beepboop() { [880, 660, 990, 740, 1180].forEach((f, i) => tone(f, 0.1, { type: 'square', v: 0.1, at: i * 0.11, q: 4000 })); },
};
export const sfxLog = [];
export function sfx(name, a) { sfxLog.push(name); if (sfxLog.length > 60) sfxLog.shift(); if (!ctx || !store.s.sound || ctx.state !== 'running') return; try { FX[name](a); } catch (e) {} }

// engine hum that follows the car's speed
let eng = null;
export const engine = {
  start() { if (!ctx || eng || !store.s.sound) return; const a = ctx.createOscillator(), b = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(); a.type = 'sawtooth'; b.type = 'square'; l.type = 'lowpass'; l.frequency.value = 420; g.gain.value = 0; a.connect(l); b.connect(l); l.connect(g); g.connect(sfxBus); a.start(); b.start(); eng = { a, b, l, g }; },
  set(k) { if (!eng) return; const t = now(), f = 46 + k * 74; eng.a.frequency.setTargetAtTime(f, t, 0.08); eng.b.frequency.setTargetAtTime(f * 0.502, t, 0.08); eng.l.frequency.setTargetAtTime(260 + k * 900, t, 0.1); eng.g.gain.setTargetAtTime(voice.busy ? 0.035 : 0.05 + k * 0.05, t, 0.15); },
  stop() { if (!eng) return; const e = eng; eng = null; e.g.gain.setTargetAtTime(0, now(), 0.1); setTimeout(() => { try { e.a.stop(); e.b.stop(); } catch (x) {} }, 500); } };

export function haptic(kind = 'light') { if (!store.s.haptics) return; try { window.webkit?.messageHandlers?.native?.postMessage({ type: 'haptic', kind }); } catch (e) {} }
