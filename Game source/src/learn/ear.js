// The game's ear. It listens to the child through the microphone and decides what was said.
// Everything happens on this device: sound goes straight into a small speech network in this file.
// Nothing is recorded, saved or sent anywhere.
import { micOn, audioCtx, tell } from '../core/audio.js';
import { WORDS, SIGHT, G2P, EXTRA } from '../content.js';

const E = window.__EAR || null, NB = 48, WIN = 600, HOP = 240, NF = 1024, SR = 24000, LO = 60, HI = 10500; // a look every 10 ms, up to 10.5 kHz: small children hiss very high
const f32 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Float32Array(a.buffer); };
const i8 = (s) => { const b = atob(s), a = new Int8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };

// ---- the network -----------------------------------------------------------------------------------------
let net = null;
function loadNet() {
  if (net || !E) return net; const m = E.m, C = m.C, P = m.ph.length, un = (q, n) => { const w = i8(q.w), s = f32(q.s), k = w.length / n, o = new Float32Array(w.length); for (let c = 0; c < n; c++) for (let i = 0; i < k; i++) o[c * k + i] = w[c * k + i] * s[c]; return { w: o, b: f32(q.b) }; };
  net = { C, P, ph: m.ph, dil: m.dil, k: m.k, c1: un(m.c1, C), dw: m.dw.map((q) => un(q, C)), pw: m.pw.map((q) => un(q, C)), o: un(m.o, P), at: un(m.at, 2), h1: un(m.h1, m.hd), h2: un(m.h2, m.cls.length), hd: m.hd, cls: m.cls, ci: Object.fromEntries(m.cls.map((p, i) => [p, i])), id: Object.fromEntries(m.ph.map((p, i) => [p, i])) }; return net;
}
// x: frames x 48 features. Returns log-probabilities of every speech sound, one row every 20 ms (lp), and of what the whole answer was (u).
function forward(x, T) {
  const { C, P, dil, k: K } = net, T2 = Math.ceil(T / 2); let h = new Float32Array(T2 * C);
  { const { w, b } = net.c1, pad = new Float32Array((T + 6) * NB); pad.set(x, 2 * NB); for (let t = 0; t < T2; t++) { const s = 2 * t * NB, r = t * C; for (let c = 0; c < C; c++) { let a = b[c]; const q = c * 5 * NB; for (let i = 0; i < 5 * NB; i += 4) a += w[q + i] * pad[s + i] + w[q + i + 1] * pad[s + i + 1] + w[q + i + 2] * pad[s + i + 2] + w[q + i + 3] * pad[s + i + 3]; h[r + c] = a > 0 ? a : 0; } } }
  const y = new Float32Array(T2 * C), row = new Float32Array(C), H = (K - 1) / 2;
  for (let l = 0; l < dil.length; l++) {
    const d = dil[l], A = net.dw[l], B = net.pw[l]; y.fill(0);
    for (let j = 0; j < K; j++) { const o = (j - H) * d; for (let t = Math.max(0, -o); t < Math.min(T2, T2 - o); t++) { const r = t * C, s = (t + o) * C; for (let c = 0; c < C; c++) y[r + c] += A.w[c * K + j] * h[s + c]; } }
    for (let t = 0; t < T2; t++) { const r = t * C; for (let c = 0; c < C; c++) { const v = y[r + c] + A.b[c]; row[c] = v > 0 ? v : 0; } for (let c = 0; c < C; c++) { let a = B.b[c]; const q = c * C; for (let i = 0; i < C; i += 4) a += B.w[q + i] * row[i] + B.w[q + i + 1] * row[i + 1] + B.w[q + i + 2] * row[i + 2] + B.w[q + i + 3] * row[i + 3]; if (a > 0) h[r + c] += a; } }
  }
  const out = new Float32Array(T2 * P); for (let t = 0; t < T2; t++) { const r = t * C, s = t * P; let mx = -1e9; for (let p = 0; p < P; p++) { let a = net.o.b[p]; const q = p * C; for (let i = 0; i < C; i++) a += net.o.w[q + i] * h[r + i]; out[s + p] = a; if (a > mx) mx = a; } let z = 0; for (let p = 0; p < P; p++) z += Math.exp(out[s + p] - mx); z = Math.log(z) + mx; for (let p = 0; p < P; p++) out[s + p] -= z; }
  // the whole answer: two "spotlights" pick the moments that matter, then a small vote
  const v = new Float32Array(2 * C); for (let k = 0; k < 2; k++) { const a = new Float32Array(T2); let mx = -1e9, z = 0; for (let t = 0; t < T2; t++) { let q = net.at.b[k]; for (let c = 0; c < C; c++) q += net.at.w[k * C + c] * h[t * C + c]; a[t] = q; if (q > mx) mx = q; } for (let t = 0; t < T2; t++) z += a[t] = Math.exp(a[t] - mx); for (let t = 0; t < T2; t++) { const g = a[t] / z; for (let c = 0; c < C; c++) v[k * C + c] += g * h[t * C + c]; } }
  const HD = net.hd, m = new Float32Array(HD), K2 = net.cls.length, u = new Float32Array(K2); for (let i = 0; i < HD; i++) { let a = net.h1.b[i]; for (let c = 0; c < 2 * C; c++) a += net.h1.w[i * 2 * C + c] * v[c]; m[i] = a > 0 ? a : 0; } let mu = -1e9, z = 0; for (let i = 0; i < K2; i++) { let a = net.h2.b[i]; for (let c = 0; c < HD; c++) a += net.h2.w[i * HD + c] * m[c]; u[i] = a; if (a > mu) mu = a; } for (const a of u) z += Math.exp(a - mu); z = Math.log(z) + mu; for (let i = 0; i < K2; i++) u[i] -= z;
  return { lp: out, T: T2, u };
}

// ---- sound -> features ---------------------------------------------------------------------------------------
const hann = new Float32Array(WIN); for (let i = 0; i < WIN; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN);
const mel = (() => { const m = (f) => 2595 * Math.log10(1 + f / 700), im = (x) => 700 * (Math.pow(10, x / 2595) - 1), e = Array.from({ length: NB + 2 }, (_, i) => im(m(LO) + ((m(HI) - m(LO)) * i) / (NB + 1))); return Array.from({ length: NB }, (_, b) => { const o = []; for (let k = 0; k <= NF / 2; k++) { const f = (k * SR) / NF, w = Math.min((f - e[b]) / (e[b + 1] - e[b]), (e[b + 2] - f) / (e[b + 2] - e[b + 1])); if (w > 0) o.push([k, w]); } return o; }); })();
const cosT = new Float32Array(NF / 2), sinT = new Float32Array(NF / 2), rev = new Uint16Array(NF); for (let i = 0; i < NF / 2; i++) { cosT[i] = Math.cos((2 * Math.PI * i) / NF); sinT[i] = Math.sin((2 * Math.PI * i) / NF); } for (let i = 0, j = 0; i < NF; i++) { rev[i] = j; let b = NF >> 1; while (b && j & b) { j ^= b; b >>= 1; } j |= b; }
const re = new Float32Array(NF), im = new Float32Array(NF);
function fft() { for (let n = 2; n <= NF; n <<= 1) { const h = n >> 1, s = NF / n; for (let i = 0; i < NF; i += n) for (let j = 0; j < h; j++) { const c = cosT[j * s], d = -sinT[j * s], a = i + j, b = a + h, r = re[b] * c - im[b] * d, q = re[b] * d + im[b] * c; re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q; } } }
function frameDb(x, o, out, at) { re.fill(0); im.fill(0); for (let i = 0; i < WIN; i++) re[rev[i]] = x[o + i] * hann[i]; fft(); let sum = 0; for (let b = 0; b < NB; b++) { let e = 1e-9; for (const [k, w] of mel[b]) e += w * (re[k] * re[k] + im[k] * im[k]); sum += e; out[at + b] = 10 * Math.log10(e); } return 10 * Math.log10(sum); }

// ---- matching ----------------------------------------------------------------------------------------------------
// letter sound -> the speech sounds in it
export const SOUND = { s: 'S', a: 'AE', t: 'T', p: 'P', i: 'IH', n: 'N', m: 'M', d: 'D', g: 'G', o: 'AA', k: 'K', e: 'EH', u: 'AH', r: 'R', h: 'HH', b: 'B', f: 'F', l: 'L', j: 'JH', v: 'V', w: 'W', x: 'K S', y: 'Y', z: 'Z', q: 'K W', sh: 'SH', ch: 'CH', th: 'TH', ng: 'NG' };
// long vowels and letter teams come after the first 29 sounds. They are only checked inside whole words.
const TEAM = { ay: 'EY', eye: 'AY', oh: 'OW', you: 'Y UW', ee: 'IY', oo: 'UW', ar: 'AA R', or: 'AA R' };
// what the letter is called, so the game can tell "ess" from "sss"
const NAME = { a: 'EY', b: 'B IY', c: 'S IY', d: 'D IY', e: 'IY', f: 'EH F', g: 'JH IY', h: 'EY CH', i: 'AY', j: 'JH EY', k: 'K EY', l: 'EH L', m: 'EH M', n: 'EH N', o: 'OW', p: 'P IY', qu: 'K Y UW', r: 'AA R', s: 'EH S', t: 'T IY', u: 'Y UW', v: 'V IY', w: 'D AH B AH L Y UW', x: 'EH K S', y: 'W AY', z: 'Z IY' };
const KEYW = { s: 'S AH N', a: 'AE P AH L', t: 'T AY G ER', p: 'P IH G', i: 'IH N S EH K T', n: 'N OW Z', m: 'M UW N', d: 'D AA G', g: 'G OW T', o: 'AA K T AH P AH S', c: 'K AE T', k: 'K AY T', e: 'EH L AH F AH N T', u: 'AH M B R EH L AH', r: 'R AA K AH T', h: 'HH AE T', b: 'B AA L', f: 'F IH SH', l: 'L AY AH N', j: 'JH UW S', v: 'V AA L K EY N OW', w: 'W EH B', x: 'F AA K S', y: 'Y OW Y OW', z: 'Z IY B R AH', qu: 'K W IY N', sh: 'SH AA R K', ch: 'CH IY Z', th: 'TH AH M', ng: 'R IH NG', ck: 'D AH K' };
export const NUMS = ['Z IH R OW', 'W AH N', 'T UW', 'TH R IY', 'F AA R', 'F AY V', 'S IH K S', 'S EH V AH N', 'EY T', 'N AY N', 'T EH N', 'IH L EH V AH N', 'T W EH L V', 'TH ER T IY N', 'F AA R T IY N', 'F IH F T IY N', 'S IH K S T IY N', 'S EH V AH N T IY N', 'EY T IY N', 'N AY N T IY N', 'T W EH N T IY'];
const TY = [null, null, 'T W EH N T IY', 'TH ER T IY', 'F AA R T IY', 'F IH F T IY', 'S IH K S T IY', 'S EH V AH N T IY', 'EY T IY', 'N AY N T IY'];
// every way of saying a number (a hundred, one hundred)
const numSay = (n) => (n <= 20 ? [NUMS[n]] : n === 100 ? ['W AH N HH AH N D R AH D', 'AH HH AH N D R AH D', 'HH AH N D R AH D'] : [TY[Math.floor(n / 10)] + (n % 10 ? ' ' + NUMS[n % 10] : '')]);
// the speed words are not said the way they are spelled
const SPEED = { the: 'DH AH', is: 'IH Z', it: 'IH T', in: 'IH N', and: 'AE N D', to: 'T UW', go: 'G OW', no: 'N OW', we: 'W IY', me: 'M IY', he: 'HH IY', my: 'M AY', up: 'AH P', you: 'Y UW', see: 'S IY', look: 'L UH K', for: 'F AA R', was: 'W AH Z', she: 'SH IY', are: 'AA R', do: 'D UW', that: 'DH AE T', said: 'S EH D', like: 'L AY K', play: 'P L EY', come: 'K AH M', here: 'HH IH R', have: 'HH AE V',
  a: 'AH', i: 'AY', has: 'HH AE Z', his: 'HH IH Z', with: 'W IH TH', this: 'DH IH S', of: 'AH V', so: 'S OW', they: 'DH EY', what: 'W AH T', put: 'P UH T', all: 'AA L', then: 'DH EH N', her: 'HH ER', now: 'N AW', them: 'DH EH M', day: 'D EY', out: 'AW T', one: 'W AH N', two: 'T UW', say: 'S EY', who: 'HH UW', when: 'W EH N', bix: 'B IH K S', nim: 'N IH M', lug: 'L AH G' };
const wordPh = (w) => { const k = w.toLowerCase(); return WORDS[k] ? WORDS[k][1].split(' ').map((g) => SOUND[G2P[g]] || TEAM[G2P[g]]).join(' ') : SPEED[k] || EXTRA[k]; }, ALL = [...Object.keys(WORDS), ...Object.keys(SIGHT).filter((w) => w !== 'a' && w !== 'I')];
// Swaps that small children make while their speech is still growing, and tiny puffs of air (t, p, k) that a microphone cannot tell apart.
// If one of these is what was heard, it counts, and the game says the right one once more.
const SWAP = { s: 'th z', z: 's th', sh: 's ch', ch: 'sh t', th: 'f s t', f: 'th', v: 'b f', r: 'w', l: 'w y', t: 'k p ch', p: 't k h', k: 't p', g: 'd', b: 'p v', d: 'g', j: 'd ch', y: 'i', w: 'u', x: 's', q: 'k w', ng: 'n', n: 'ng', m: 'n', e: 'i a u', i: 'e', a: 'e u', o: 'u a', u: 'o e a' };
const OTHER = 'EY|OW|IY|UW|AY|AW|ER|UH|OY'.split('|'), VOW = 'aeiou';

/* Best way to line a string of sounds up with what was heard, as a total log-probability. Quiet is allowed before and after,
   and with loop repeats ("t t t") are fine. g: price per moment for skipping other noises before or after ("um... five"). */
function align({ lp, T, mx }, seq, loop, g = 99) {
  const P = net.P, n = seq.length, m = n + 2; let D = new Float32Array(m).fill(-1e9), N = new Float32Array(m); const q0 = (t) => Math.max(lp[t * P], mx[t] - g); D[0] = q0(0); D[1] = lp[seq[0]];
  for (let t = 1; t < T; t++) { const o = t * P, q = q0(t); for (let j = m - 1; j >= 0; j--) { let b = D[j]; if (j && D[j - 1] > b) b = D[j - 1]; if (loop && j === 1) { if (D[n + 1] > b) b = D[n + 1]; if (D[n] > b) b = D[n]; } N[j] = b + (j === 0 || j === n + 1 ? q : lp[o + seq[j - 1]]); } const x = D; D = N; N = x; }
  return Math.max(D[n + 1], D[n]);
}
const ids = (s) => s.split(' ').map((p) => net.id[p]);
// How strict to be. mix: how much it counts to beat the next best sound, and to be likely at all. s: for each letter sound, [passes from, just passes from].
// num and word: [length power, passes from, just passes from, price of skipping other noises]. Worked out from thousands of practice answers.
export const J = E?.judge || { mix: [1, 1], s: {}, d: [-3, -6], num: [0.5, -1, -2, 1.2], word: [0.5, -1, -2, 1.2], clear: 0.6 };
// a sentence: price of other noises, of leaving a word out, the most one moment can cost, how close a word must be, and how many words are enough
export const LINE = { gap: 0.9, skip: 15, clip: 4, ok: 1, pass: 0.62, near: 0.45 }; const TINY = ['a', 'i', 'the', 'of', 'to'];
/* A whole sentence. New readers stop, repeat and sound things out, so quiet and other noises are fine between words, and a word can be missing.
   Finds the best way to lay the sentence over what was heard, then looks at every word by itself. */
export function judgeLine(v, R) {
  const { lp, T } = R, P = net.P, mx = new Float32Array(T), W = v.w.map((w) => ids(wordPh(w))), st = [], first = [], gapAt = [], N0 = W.length; let sp = 0;
  for (let t = 0; t < T; t++) { let b = -1e9; for (let p = 0; p < P; p++) if (lp[t * P + p] > b) b = lp[t * P + p]; mx[t] = b; if (lp[t * P] < -0.7) sp++; } if (sp < 3) return { type: 'unclear', got: W.map(() => false), sp };
  W.forEach((a, i) => { gapAt.push(st.length); st.push([i, -1]); first.push(st.length); for (const p of a) st.push([i, p]); }); gapAt.push(st.length); st.push([N0, -1]);
  const N = st.length, bk = new Uint8Array(T * N); let D = new Float32Array(N).fill(-1e9), E2 = new Float32Array(N); const quiet = (t) => Math.max(lp[t * P], mx[t] - LINE.gap); D[0] = quiet(0); D[1] = lp[st[1][1]]; for (let i = 1; i <= N0; i++) D[gapAt[i]] = -LINE.skip * i + quiet(0);
  for (let t = 1; t < T; t++) { const q = quiet(t), o = t * P; for (let j = 0; j < N; j++) { const [i, p] = st[j]; let b = D[j], k = 0; if (p < 0) { if (j && D[j - 1] > b) { b = D[j - 1]; k = 1; } if (i > 0) { const g = D[gapAt[i - 1]] - LINE.skip; if (g > b) { b = g; k = 2; } } E2[j] = b + q; } else { if (D[j - 1] > b) { b = D[j - 1]; k = 1; } if (j === first[i] && i > 0 && D[j - 2] > b) { b = D[j - 2]; k = 3; } E2[j] = b + Math.max(lp[o + p], mx[t] - LINE.clip); } bk[t * N + j] = k; } const x = D; D = E2; E2 = x; }
  let j = D[N - 1] >= D[N - 2] ? N - 1 : N - 2; const miss = new Float32Array(N0), len = new Int32Array(N0); let lastT = 0;
  for (let t = T - 1; t >= 0; t--) { const [i, p] = st[j]; if (p >= 0) { miss[i] += Math.min(LINE.clip, mx[t] - lp[t * P + p]); len[i]++; if (i === N0 - 1) lastT = Math.max(lastT, t); } const k = bk[t * N + j]; if (k === 1) j--; else if (k === 2) j = gapAt[i - 1]; else if (k === 3) j -= 2; }
  const bad2 = W.map((a, i) => (len[i] ? miss[i] / len[i] : 9)), got = W.map((a, i) => len[i] >= a.length && bad2[i] <= LINE.ok), big = v.w.map((w) => !TINY.includes(w.toLowerCase())); W.forEach((a, i) => { if (!big[i]) got[i] = len[i] > 0 && (got[i - 1] !== false || got[i + 1] !== false); }); // a, I, the: too short to judge alone
  const n = big.filter(Boolean).length || 1, c = got.filter((g, i) => g && big[i]).length, part = c / n; return { type: part >= LINE.pass ? 'ok' : part >= LINE.near ? 'near' : 'unclear', got, part, bad: bad2, sp, end: got[N0 - 1], T };
}
/* Compares what was heard with what was asked.
   Returns { type } : ok, near (close enough), name (the letter's name), other (heard = clip of a different, clearly heard answer) or unclear. */
export function judge(v, R) {
  if (v.k === 'line') return judgeLine(v, R);
  const { lp, T } = R, P = net.P, mx = (R.mx = new Float32Array(T)); let free = 0, sp = 0; for (let t = 0; t < T; t++) { let b = -1e9; for (let p = 0; p < P; p++) if (lp[t * P + p] > b) b = lp[t * P + p]; mx[t] = b; free += b; if (lp[t * P] < -0.7) sp++; } if (sp < (v.k === 'sound' ? 2 : 3)) return { type: 'unclear', sp };
  const n = Math.max(6, sp), tot = (s, loop, g) => align(R, ids(s), loop, g), bad = (x) => (free - x) / n; // bad: how far from a perfect explanation, per moment
  const rule = (d, [pw, ok, near]) => { const s = d / Math.pow(n, pw); return [s >= ok ? 'ok' : s >= near ? 'near' : null, s]; };
  if (v.k === 'sound') {
    const key = G2P[v.g], of = (k) => { const a = SOUND[k]; return VOW.includes(k) ? tot(a, true) : Math.max(tot(a, true), tot(a + ' AH', true) - 1, tot('AH ' + a, false) - 3); };
    const all = Object.keys(SOUND).map((k) => [of(k), k]).sort((a, b) => b[0] - a[0]), t = all.find((x) => x[1] === key)[0], rest = all.filter((x) => x[1] !== key), od = Math.max(...OTHER.map((o) => tot(o, true))), rival = Math.max(rest[0][0], od), top = all[0][1];
    const nm = NAME[v.g] ? tot(NAME[v.g], true) : -1e9, kw = KEYW[v.g] ? tot(KEYW[v.g], false) : -1e9, kw2 = KEYW[v.g] ? tot(SOUND[key] + ' SIL ' + KEYW[v.g], false) : -1e9, best = Math.max(t, rival);
    const U = R.u, ci = net.ci, votes = Object.keys(SOUND).filter((k) => k !== key).map((k) => [U[ci[k]], k]).sort((a, b) => b[0] - a[0]), mine = U[ci[key]], un = U[ci['@' + (key === 'q' ? 'q' : v.g)]] ?? -99;
    const f1 = mine - votes[0][0], f2 = (t - rival) / Math.sqrt(n), s = J.mix[0] * f1 + J.mix[1] * mine, [ok, near] = J.s[key] || J.d, d = { s, f1, f2, mine, best: mine > votes[0][0] ? key : votes[0][1], top, un, uo: U[ci.other], no: U[ci.none], t: bad(t), b: bad(rest[0][0]), nm: bad(nm), kw: bad(kw), od: bad(od), sp, n };
    if (kw2 > best + 4 && kw2 >= kw && bad(kw2) < J.clear + 0.4) return { type: 'ok', kw: true, ...d }; // "sss... sun"
    if (kw > best + 4 && kw > nm && bad(kw) < J.clear + 0.4) return { type: 'near', kw: true, ...d }; // just the word
    if (s >= ok && un < mine + 1.5) return { type: 'ok', ...d };
    if (nm > best + 2 && un > mine + 1 && bad(nm) < J.clear + 0.4) return { type: 'name', ...d };
    if (s >= ok) return { type: 'ok', ...d }; if (s >= near) return { type: 'near', ...d };
    const h = votes[0][1]; if ((SWAP[key] || '').split(' ').includes(h) && votes[0][0] > -1.5) return { type: 'near', swap: true, ...d };
    if (un > mine + 2 && un > votes[0][0] + 1) return { type: 'name', ...d };
    if (h === top && votes[0][0] > -0.7 && votes[0][0] - votes[1][0] > 1 && rest[0][0] > od) return { type: 'other', heard: 'ph_' + h, ...d };
    return { type: 'unclear', ...d };
  }
  const num = v.k === 'num', C = num ? J.num : J.word, me = num ? numSay(v.n) : [wordPh(v.w)], t = Math.max(...me.map((x) => tot(x, true, C[3])));
  // thirty and thirteen sound too alike to hold one against the other
  const pool = !num ? ALL.filter((w) => w !== v.w && wordPh(w) !== me[0]).map((w) => [wordPh(w), w]) : v.n > 20 ? Array.from({ length: 100 }, (_, i) => i + 1).filter((i) => i !== v.n && !(v.n % 10 === 0 && i === v.n / 10 + 10)).map((i) => [numSay(i)[0], i]) : NUMS.map((s, i) => [s, i]).filter(([, i]) => i !== v.n && (v.n > 10 || i <= 10 || i === v.n + 10 || (v.n === 2 && i === 20)));
  const c = pool.map(([s, w]) => [tot(s, true, C[3]), w]).sort((a, b) => b[0] - a[0]), [r, s] = rule(t - c[0][0], C), d = { s, best: t > c[0][0] ? (num ? v.n : v.w) : c[0][1], t: bad(t), b: bad(c[0][0]), rank: c.filter((x) => x[0] > t).length, sp, n, no: R.u[net.ci.none] };
  if (r && d.t < J.clear + (r === 'ok' ? 0.9 : 0.7)) return { type: r, ...d };
  if (c[0][0] - t > 4 && c[0][0] - c[1][0] > 1.5 && d.b < J.clear && (num || window.__VOICE?.['w_' + c[0][1]])) return { type: 'other', heard: (num ? 'n_' : 'w_') + c[0][1], ...d };
  return { type: 'unclear', ...d };
}

// ---- the microphone ------------------------------------------------------------------------------------------------
const MAXF = 2100; let stream = null, src = null, proc = null, sink = null, opening = null, fail = '', ses = null, floorG = null;
const G = 8, db = new Float32Array(MAXF * NB), lv = new Float32Array(MAXF), ge = new Float32Array(MAXF * G), gl = new Float32Array(MAXF * G), gf = new Float32Array(G), gm = new Float32Array(G); let rs = null; // G: eight parts of the sound, from low hum to high hiss
// any microphone rate -> 24 kHz: a gentle low-pass, then read off the points in between
function resampler(rate) {
  const r = rate / SR, K = r > 1.02 ? 2 * Math.round(8 * r) + 1 : 1, h = new Float32Array(K), c = (K - 1) / 2; if (K === 1) h[0] = 1; else { let s = 0; for (let i = 0; i < K; i++) { const x = i - c, w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / (K - 1)) + 0.08 * Math.cos((4 * Math.PI * i) / (K - 1)), f = 0.92 / r; h[i] = (x === 0 ? f : Math.sin(Math.PI * f * x) / (Math.PI * x)) * w; s += h[i]; } for (let i = 0; i < K; i++) h[i] /= s; }
  let buf = new Float32Array(0), pos = 0; return { rate, run(x) { const b = new Float32Array(buf.length + x.length); b.set(buf); b.set(x, buf.length); const out = [], at = (i) => { let a = 0; for (let k = 0; k < K; k++) a += b[i + k] * h[k]; return a; }; let j = -1, A = 0, B = 0; while (Math.floor(pos) + K + 1 < b.length) { const i = Math.floor(pos), f = pos - i; if (i !== j) { A = i === j + 1 && j >= 0 ? B : at(i); B = at(i + 1); j = i; } out.push(A + (B - A) * f); pos += r; } const cut = Math.floor(pos); buf = b.slice(cut); pos -= cut; return out; } };
}
let pcm = new Float32Array(SR), np = 0, lvl = 0;
export function feed(x, rate) {
  if (!rs || rs.rate !== rate) rs = resampler(rate); const y = rs.run(x); if (np + y.length > pcm.length) { const q = new Float32Array((np + y.length) * 2); q.set(pcm.subarray(0, np)); pcm = q; } for (const v of y) pcm[np++] = v; let o = 0;
  while (o + WIN <= np) { step(o); o += HOP; } if (o) { pcm.copyWithin(0, o, np); np -= o; }
}
const tmp = new Float32Array(NB), OUT = Math.pow(10, 0.55), OVER = 0.01; // OUT: an answer stands out from the room by 5.5 dB. OVER: and is over once it is 20 dB below its loudest
function step(o) {
  const l = frameDb(pcm, o, tmp, 0), s = ses; if (!s || s.n >= s.max) { lvl *= 0.9; ear.level = lvl; return; }
  const n = s.n + 1, at = s.n * G; s.live = l < -69 ? 0 : s.live + 1; const k = Math.min(8, s.live - 3); // live: moments since the microphone woke up. Until then there is no sound at all, not even hiss.
  db.set(tmp, s.n * NB); lv[s.n] = l; for (let g = 0; g < G; g++) { let e = 0; for (let b = g * 6; b < g * 6 + 6; b++) e += Math.pow(10, tmp[b] / 10); ge[at + g] = e; gl[at + g] = 10 * Math.log10(e); }
  if (k > 0) { let m = 0; for (let i = n - k; i < n; i++) m += lv[i]; s.floor = Math.min(m / k, s.floor + 0.02); for (let g = 0; g < G; g++) { m = 0; for (let i = n - k; i < n; i++) m += gl[i * G + g]; gf[g] = Math.min(m / k, gf[g] + 0.02); } }
  s.n = n; scan(s); lvl = Math.max(lvl * 0.86, up[n - 1] > OUT ? Math.min(1, Math.log10(up[n - 1]) / 3) : 0); ear.level = lvl;
}
/* Where does the answer start and end? Phones hand over a far quieter sound than computers, and a soft "fff" is a hundred times weaker than "aaa".
   So nothing here depends on how loud something is, only on how far any part of it stands out from the room since listening began.
   If even the quietest moment is much louder than usual, either he was already talking or the room got noisier; result() asks the network which. */
const up = new Float32Array(MAXF), ref = new Float32Array(G);
function scan(s) {
  s.odd = floorG !== null && s.floor > floorG + 8 && !s.noisy; for (let g = 0; g < G; g++) ref[g] = Math.pow(10, -Math.max(-62, s.odd ? Math.min(gf[g], gm[g] + 3) : gf[g]) / 10) / G; let run = 0, pk = 0; s.on = -1; s.act = 0; s.last = 0;
  for (let i = s.from; i < s.n; i++) { let e = 0; for (let g = 0; g < G; g++) e += ref[g] * ge[i * G + g]; up[i] = e; const y = e > OUT; run = y ? run + 1 : Math.max(0, run - 1); if (y) { s.act++; if (e > pk) pk = e; } if (s.on < 0 && run >= 3) s.on = Math.max(s.lo, i - 33); }
  s.pk = pk; if (s.on >= 0) for (let i = s.n - 1, q = Math.max(OUT, pk * OVER); i >= s.on; i--) if (up[i] > q) { s.last = i + 1; break; }
}
// Takes the hum of the room (measured just before and after the answer) out of what was heard.
function clean(s, a, n) {
  const N = new Float32Array(NB), o = new Float32Array((n - a) * NB); let k = 0; const add = (i) => { for (let b = 0; b < NB; b++) N[b] += Math.pow(10, db[i * NB + b] / 10); k++; }; if (s) { for (let i = s.from; i < s.on + 24; i++) add(i); for (let i = s.last + 12; i < s.n; i++) add(i); } if (k < 10) k = 1e9;
  for (let i = a; i < n; i++) for (let b = 0; b < NB; b++) o[(i - a) * NB + b] = Math.max(Math.pow(10, db[i * NB + b] / 10) - (0.7 * N[b]) / k, (0.3 * N[b]) / k, 1e-12); return o;
}
const slice = (s, a, n) => { const E = clean(s, a, n), T = n - a, l = new Float32Array(T), x = E; let L = -99; for (let i = 0; i < T; i++) { let e = 0; for (let b = 0; b < NB; b++) e += E[i * NB + b]; l[i] = 10 * Math.log10(e); if (i > 1) L = Math.max(L, (l[i - 2] + l[i - 1] + l[i]) / 3); } L -= 10; for (let i = 0; i < x.length; i++) { const v = (10 * Math.log10(E[i]) - L + 55) / 55; x[i] = v < 0 ? 0 : v > 1.2 ? 1.2 : v; } return x; }; // measured down from the loudest moment
const isTalk = (s) => { const a = Math.max(0, s.n - 150), R = forward(slice(null, a, s.n), s.n - a); let c = 0; for (let t = 0; t < R.T; t++) if (R.lp[t * net.P] < -0.7) c++; return c / R.T > 0.3; };
// A tap on the phone or a breath is not a wrong answer. If that is all it was, or it was too faint to tell, the game goes on listening.
const LONG = new Set('a e i o u r l m n ng sh z s v th f'.split(' ')), noAnswer = (s, r) => r.type !== 'ok' && r.type !== 'near' && (r.no > -2 || s.pk < 16 || (s.v.k === 'sound' && s.act < 10 && LONG.has(G2P[s.v.g])));
// look at everything heard since just before the child started
// One line for Xcode while testing on a real phone: what was asked, what was heard and how loud it was. Only words and numbers, never sound.
function report(s, r) { let top = -99; for (let i = Math.max(0, s.on); i < s.last; i++) top = Math.max(top, lv[i]); const q = s.v, d = (x) => `${Math.round(x - 50.6)} dB`; tell(`Asked "${q.g ?? q.n ?? (Array.isArray(q.w) ? q.w.join(' ') : q.w)}": ${r.type}${r.best != null ? `, closest "${r.best}"` : ''}. ${s.on < 0 ? 'Nothing stood out' : `Voice ${d(top)}, stood out ${Math.round(10 * Math.log10(s.pk + 1e-9))} dB for ${s.act / 100} s`}. Room ${d(s.floor)}.${ear.lost ? ` Sound lost: ${ear.lost.toFixed(2)} s.` : ''}`); ear.lost = 0; }
let seenLast = null; export const lastLook = () => seenLast;
function look() {
  const s = ses, n = Math.min(s.n, s.last + 60), a = Math.max(s.on, n - (s.v.k === 'line' ? MAXF : 330)), T = n - a; if (T < 12) return null; const x = slice(s, a, n); seenLast = forward(x, T); if (window.__TEST) seenLast.x = x; return judge(s.v, seenLast);
}
export const ear = {
  state: E ? 'idle' : 'none', level: 0, ready: false, sim: null, last: null, tap: null,
  // records a grown-up for a moment (letter sounds in their own voice)
  record(sec = 1.7) { return new Promise((res) => { const c = []; let n = 0, rate = 48000; this.tap = (x, r) => { rate = r; c.push(new Float32Array(x)); n += x.length; if (n >= r * sec) { this.tap = null; const o = new Float32Array(n); let p = 0; for (const a of c) { o.set(a, p); p += a.length; } res({ x: o, rate }); } }; }); },
  why: () => (fail === 'none' ? "This browser can't use a microphone." : fail === 'NotFoundError' || fail === 'OverconstrainedError' ? 'No microphone was found.' : /claude/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && window.top !== window && !/Safari\//.test(navigator.userAgent)) ? "The microphone isn't available inside the Claude app. Open this page in Safari, or use the installed app." : 'The microphone is switched off for this page. Allow it in your browser or in Settings, then try again. If the page just asked you to allow it, it will work next time you start.'),
  async open() {
    if (this.ready && stream?.getAudioTracks().some((t) => t.readyState === 'live')) return true; if (opening) return opening; if (!E || !navigator.mediaDevices?.getUserMedia) { fail = 'none'; return false; }
    opening = (async () => { try { loadNet(); micOn(true); stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); const c = audioCtx(); if (!c) throw new Error('no audio'); if (c.state !== 'running') c.resume(); src = c.createMediaStreamSource(stream); proc = c.createScriptProcessor(4096, 1, 1); sink = c.createGain(); sink.gain.value = 0; this.lost = 0; let due = 0; proc.onaudioprocess = (e) => { const x = e.inputBuffer.getChannelData(0), at = e.playbackTime; if (due && at > due + 0.03) this.lost += at - due; due = at + x.length / c.sampleRate; if (this.tap) this.tap(x, c.sampleRate); feed(x, c.sampleRate); }; src.connect(proc); proc.connect(sink); sink.connect(c.destination); for (const t of stream.getAudioTracks()) { t.onended = () => { this.ready = false; }; const q = t.getSettings?.() || {}; tell(`Microphone open: ${c.sampleRate} Hz, echo cancelling ${q.echoCancellation ? 'on' : 'off'}`); } this.ready = true; return true; } catch (e) { fail = e.name || 'error'; this.close(); return false; } finally { opening = null; } })(); return opening;
  },
  close() { this.ready = false; ses = null; try { src?.disconnect(); proc?.disconnect(); sink?.disconnect(); stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); } catch (e) {} if (stream || src) micOn(false); stream = src = proc = sink = null; this.level = 0; },
  begin(v) { this.got = null; gf.fill(99); ses = { v, max: v.k === 'line' ? MAXF : 760, n: 0, on: -1, act: 0, last: 0, floor: 99, live: 0, pk: 0, from: 10, lo: 0, seen: 0, good: 0, asked: 0, t0: performance.now() }; this.level = 0; this.cnt = 0; },
  end() { if (ses && ses.floor < 90) { const mix = (old, now) => (floorG === null || ses.noisy ? now : old * 0.7 + Math.min(now, old + 8) * 0.3); for (let g = 0; g < G; g++) gm[g] = mix(gm[g], gf[g]); floorG = mix(floorG, ses.floor); } ses = null; this.level = 0; },
  pause(p) { if (!p && ses) this.begin(ses.v); },
  // null while still listening
  result() {
    if (this.sim) { this.cnt = (this.cnt || 0) + 1; if (this.cnt < 14) { this.level = 0.3 + 0.3 * Math.sin(this.cnt); return null; } return this.sim(ses.v); }
    const s = ses, out = (r) => { this.last = { v: s.v, r, sec: s.n / 100, act: s.act, pk: s.pk }; report(s, r); return r; }; if (!s) return { type: 'quiet' }; const el = (performance.now() - s.t0) / 1000; if (!this.ready) return { type: 'quiet' };
    if (s.odd && s.n - s.asked >= 40) { s.asked = s.n; if (s.n >= 60 && !isTalk(s)) { s.noisy = true; scan(s); } }
    if (s.v.k === 'line') { // a sentence: light the words up as they are read, and give him time to think
      if (s.on < 0) return el > 9 ? out({ type: 'quiet' }) : null; const gap = s.n - s.last, late = s.n >= s.max - 4 || el > 24; if (s.act < 12) return gap >= 330 || late ? out({ type: 'quiet' }) : null;
      if ((gap >= 14 && s.last > s.seen) || (gap >= 60 && s.n - s.seen >= 60) || late) { s.seen = s.n; const r = look(); if (!r) return null; this.got = r.got; if (late || gap >= 340 || (gap >= 70 && r.end && r.type === 'ok')) return out(r); } return null;
    }
    if (s.on < 0) return el > 6 ? out({ type: 'quiet' }) : null; const spoke = s.last - s.on - 30, gap = s.n - s.last, held = s.v.k === 'sound', late = s.n >= s.max - 4 || el > 8.5;
    if (gap >= (held ? 42 : 55) || late) { if (s.act >= (held ? 3 : 14)) { const r = look() || { type: 'unclear' }; if (!noAnswer(s, r)) return out(r); } if (late) return out({ type: 'quiet' }); s.from = s.lo = Math.max(s.last, s.n - 12); scan(s); return null; } // a click or a bump is not an answer
    // a held sound that is clearly right wins straight away, without waiting for silence
    if (held && spoke > 26 && s.n - s.seen >= 16) { s.seen = s.n; const r = look(); if (r?.type === 'ok' && !r.kw) { if (++s.good >= 2) return out(r); } else s.good = 0; } return null;
  },
};
if (window.__TEST) { ear.feed = feed; ear.load = loadNet; ear.state = 'idle'; ear.sim = () => ({ type: 'ok' }); const op = ear.open.bind(ear); ear.open = async () => (ear.real ? op() : (ear.ready = true)); }
export { forward, loadNet, frameDb, NB, align, ids, NAME, KEYW, wordPh };
