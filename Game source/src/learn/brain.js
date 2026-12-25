// The teacher inside the game. It decides what to practise next, how hard to make it,
// and what help to give, based on how each letter, word and number has gone so far.
//
// Each item has a "box" from 0 (new) to 5 (solid). Right first time moves it up, a miss moves it down.
// Items come back after 0, 1, 2, 4, 8 then 16 missions, which is what makes them stick.
import { LETTERS, WORDS, SIGHT, CONFUSE, VOWELS, G2P, SENTENCES, STORIES, PHONICS, PRIZES, READ_LEVELS, MATH_LEVELS, sid, toks, face } from '../content.js';
import { store } from '../core/store.js';
import { pick, shuffle, range, clamp } from '../core/engine.js';

export const MAXR = READ_LEVELS.length, MAXM = MATH_LEVELS.length;

const GAP = [0, 1, 2, 4, 8, 16];
const S = () => store.s;
const rec = (k) => S().items[k];
const box = (k) => rec(k)?.b ?? -1;             // -1 = never seen
const seen = (k) => !!rec(k);
const due = (k) => { const r = rec(k); return !r || S().missions - r.t >= GAP[r.b]; };

export const lettersAt = (lv) => Object.keys(LETTERS).filter((l) => LETTERS[l][0] === lv);
export const wordsAt = (lv, pic = null) => Object.keys(WORDS).filter((w) => WORDS[w][0] === lv && (pic == null || !!WORDS[w][2] === pic));
export const sightAt = (lv) => Object.keys(SIGHT).filter((w) => SIGHT[w] === lv);
export const graphs = (w) => WORDS[w][1].split(' ');
export const picOf = (w) => WORDS[w][2];
const upto = (f, lv) => range(1, lv).flatMap((l) => f(l));
const known = (g) => ['ll', 'ss', 'gg'].includes(g) ? seen('L:' + g[0]) : seen('L:' + g);
const readable = (w) => graphs(w).every(known);
export const numMax = (lv) => (lv <= 1 ? 5 : lv <= 7 ? 10 : 20);
export const linesAt = (lv) => SENTENCES.filter((l) => l[0] === lv);

// ---- results --------------------------------------------------------------------------
// own = he read the word by himself, with nothing said first. Those words count towards sentences.
export function record(key, subject, firstTry, extra = [], own = false) {
  const s = S(), one = (k, w) => { const r = (s.items[k] ||= { n: 0, c: 0, b: 0, t: s.missions }), isNew = r.n === 0; r.n++;
    if (firstTry) { r.c++; r.b = isNew ? (w ? 1 : 2) : Math.min(5, r.b + (w ? (Math.random() < 0.5 ? 1 : 0) : 1)); } else if (!w) r.b = Math.max(0, r.b >= 3 ? 2 : r.b - 1); r.t = s.missions; };
  one(key, false); if (own && firstTry) s.items[key].r = (s.items[key].r || 0) + 1; for (const k of extra) if (seen(k)) one(k, true);
  const q = s.recent[subject]; q.push(firstTry ? 1 : 0); if (q.length > 20) q.shift(); if (atLevel(key, subject)) s.streak[subject] = firstTry ? (s.streak[subject] || 0) + 1 : 0;
  const d = store.today(); d.q++; if (firstTry) d.ok++;
}
// a word inside a sentence he has just read out loud
export function readWord(w) { const k = (WORDS[w] ? 'W:' : SIGHT[w] ? 'S:' : null); if (!k) return; const r = (S().items[k + w] ||= { n: 0, c: 0, b: 0, t: S().missions }); r.n++; r.c++; r.b = Math.min(5, Math.max(1, r.b) + (Math.random() < 0.4 ? 1 : 0)); r.t = S().missions; r.r = (r.r || 0) + 1; }
// Words he reads by himself: read with no help, or, for words that have no picture (the, was, got), found right first time again and again.
export const ownWords = () => Object.entries(S().items).filter(([k, r]) => (k[0] === 'W' || k[0] === 'S') && ((r.r > 0 && r.b >= 1) || (r.b >= 4 && !(k[0] === 'W' && WORDS[k.slice(2)]?.[2])))).map(([k]) => k.slice(2));
// A grown-up moved the level up: treat earlier letters as probably known, and check them soon.
export function assumeKnown(lv) { const s = S(); for (const l of lv > 1 ? upto(lettersAt, lv - 1) : []) if (!(s.items['L:' + l]?.n > 0)) s.items['L:' + l] = { n: 1, c: 1, b: 3, t: s.missions - 4 }; }
export function introduce(key) { if (!seen(key)) S().items[key] = { n: 0, c: 0, b: 0, t: S().missions }; }
export const accuracy = (subject, n = 10) => { const q = S().recent[subject].slice(-n); return q.length < 4 ? 0.8 : q.reduce((a, b) => a + b, 0) / q.length; };

// ---- levels ---------------------------------------------------------------------------
const pairs = (op, list) => list.map(([a, b]) => `${op === '+' ? 'A' : 'T'}:${a}${op}${b}`);
const MK = {};
export function mathKeys(lv) { return (MK[lv] ||= makeKeys(lv)); }
function makeKeys(lv) {
  const o = [];
  switch (lv) {
    case 1: return range(1, 5).flatMap((n) => ['N:' + n, 'C:' + n, 'G:' + n]);
    case 2: return [...range(6, 10).flatMap((n) => ['N:' + n, 'C:' + n, 'G:' + n]), 'V:more', 'V:less'];
    case 3: return [...range(2, 9).map((n) => 'X:' + n), ...range(1, 8).map((n) => 'P:' + n), ...range(2, 9).map((n) => 'M:' + n), ...range(3, 9).map((n) => 'Z:' + n)];
    case 4: for (let a = 1; a <= 4; a++) for (let b = 1; a + b <= 5; b++) o.push(`A:${a}+${b}`); for (const t of [3, 4, 5]) for (let k = 1; k < t; k++) o.push(`B:${t}-${k}`); return o;
    case 5: for (let a = 2; a <= 5; a++) for (let b = 1; b < a; b++) o.push(`T:${a}-${b}`); return o;
    case 6: return [...pairs('+', [[5, 1], [4, 2], [3, 3], [6, 1], [5, 2], [4, 3], [7, 1], [6, 2], [5, 3], [4, 4], [8, 1], [7, 2], [6, 3], [5, 4], [9, 1], [8, 2], [7, 3], [6, 4], [5, 5]]), ...range(5, 9).map((k) => 'B:10-' + k)];
    case 7: return pairs('-', [[6, 1], [6, 2], [6, 3], [7, 2], [7, 3], [7, 5], [8, 2], [8, 3], [8, 4], [8, 5], [9, 1], [9, 3], [9, 4], [9, 5], [10, 1], [10, 2], [10, 3], [10, 4], [10, 5], [10, 7]]);
    case 8: return range(11, 20).flatMap((n) => ['E:' + n, 'N:' + n]).filter((k) => k !== 'E:20');
    case 9: return pairs('+', [[6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [9, 2], [8, 3], [7, 4], [6, 5], [9, 3], [8, 4], [7, 5], [9, 4], [8, 5], [7, 6], [9, 5], [8, 6], [9, 6], [8, 7], [9, 7], [9, 8], [10, 4], [10, 7], [12, 3], [11, 5]]);
    case 10: return pairs('-', [[11, 2], [11, 3], [12, 3], [12, 4], [12, 6], [13, 4], [13, 5], [13, 6], [14, 5], [14, 6], [14, 7], [15, 5], [15, 6], [15, 7], [16, 7], [16, 8], [17, 8], [17, 9], [18, 9], [16, 6], [18, 4], [19, 6], [20, 10], [20, 5]]);
    case 11: return [...[21, 24, 27, 30, 32, 35, 38, 40, 41, 43, 46, 50, 52, 54, 57, 60, 63, 65, 68, 70, 74, 79, 80, 82, 86, 90, 95, 99].map((n) => 'D:' + n), ...[23, 32, 45, 54, 67, 76, 89, 98, 100].map((n) => 'N:' + n), ...range(4, 10).map((n) => 'K:10-' + n)];
    case 12: return [...pairs('+', [[20, 10], [30, 20], [40, 30], [50, 20], [60, 30], [23, 4], [31, 5], [42, 6], [54, 3], [65, 2], [72, 7], [25, 10], [45, 10], [34, 20], [46, 30], [52, 40], [23, 14], [31, 25], [42, 36], [54, 23]]), ...pairs('-', [[30, 10], [50, 20], [80, 30], [90, 40], [28, 5], [37, 4], [49, 6], [56, 3], [45, 10], [67, 20], [83, 30], [95, 40], [48, 25], [59, 34], [76, 42], [88, 55]])];
    case 13: return [2, 5, 10].flatMap((k) => range(3, 10).map((n) => `K:${k}-${n}`));
    case 14: return [...range(2, 10).flatMap((n) => [`Q:${n}x2`, `Q:${n}x5`]), ...range(2, 9).map((n) => `Q:${n}x10`)];
    case 15: return [...range(2, 10).flatMap((n) => [`Q:${n}x3`, `Q:${n}x4`]), ...range(3, 8).flatMap((n) => [`K:3-${n}`, `K:4-${n}`])];
    case 16: return [...range(2, 10).flatMap((n) => [`I:${n * 2}/2`, `I:${n * 5}/5`]), ...range(2, 9).map((n) => `I:${n * 10}/10`)];
    case 17: return range(2, 10).flatMap((n) => [`I:${n * 3}/3`, `I:${n * 4}/4`]);
    default: return [...['6x6', '6x7', '7x7', '7x8', '8x8', '6x8', '9x9', '9x6', '9x7', '9x8'].map((k) => 'Q:' + k), ...['36/6', '42/6', '49/7', '56/7', '64/8', '48/6', '81/9', '54/9', '63/9', '72/9'].map((k) => 'I:' + k), ...pairs('+', [[27, 15], [38, 24], [46, 37], [58, 26], [67, 28]]), ...pairs('-', [[52, 17], [63, 28], [71, 45], [84, 36], [90, 47]])];
  }
}
const lvOf = (sub) => (sub === 'read' ? S().lvR : S().lvM), top = (sub) => (sub === 'read' ? MAXR : MAXM), tkey = (sub, lv = lvOf(sub)) => (sub === 'read' ? 'R' : 'M') + lv;
function atLevel(k, sub) {
  if (sub === 'math') return mathKeys(S().lvM).includes(k); const lv = S().lvR, v = k.slice(2);
  switch (k[0]) { case 'L': return LETTERS[v]?.[0] === lv; case 'W': return WORDS[v]?.[0] === lv; case 'S': return SIGHT[v] === lv; case 'Y': return SENTENCES.some((l) => l[0] === lv && sid(l[1]) === v); case 'H': return lv === MAXR; } return false;
}
const solid = (keys, want) => Math.min(1, keys.reduce((a, k) => a + clamp(box(k) / 2), 0) / Math.min(want, keys.length));
export const wordGoal = () => S().wordGoal || 50;
// What a level still needs: each part goes from 0 to 1. The test opens when every part is full.
export function levelParts(sub) {
  if (sub === 'math') { const k = mathKeys(S().lvM); return { sums: solid(k, Math.min(10, Math.ceil(k.length * 0.5))) }; }
  const lv = S().lvR, L = lettersAt(lv).map((l) => 'L:' + l), W = wordsAt(lv).map((w) => 'W:' + w), Y = linesAt(lv).map((l) => 'Y:' + sid(l[1])), P = {};
  if (L.length) P.sounds = solid(L, Math.ceil(L.length * 0.85)); if (W.length && lv <= 9) P.words = Math.min(1, W.filter((w) => box(w) >= 1).length / Math.min(lv <= 6 ? 6 : 8, W.length));
  if (lv === 6) { P.sounds = PHONICS.reduce((a, l) => a + clamp(box('L:' + l) / 2), 0) / PHONICS.length; P.own = Math.min(1, ownWords().length / wordGoal()); }
  if (Y.length) P.lines = Math.min(1, Y.filter((y) => box(y) >= 1).length / Math.min(lv === 7 ? 8 : lv === 10 ? 5 : 4, Y.length)); if (lv === MAXR) P.stories = Math.min(1, STORIES.filter((x) => box('H:' + x.id) >= 1).length / 4); return P;
}
export function levelProgress(sub) { const p = Object.values(levelParts(sub)); return p.reduce((a, b) => a + b, 0) / p.length; }
export const passed = (sub, lv) => !!S().tests[tkey(sub, lv)]?.ok;
export const trophies = () => Object.values(S().tests).filter((t) => t.ok).length;
// Is it time for the test? Either everything has been practised enough, or he is clearly past this level already.
export function ready(sub) {
  const s = S(), lv = lvOf(sub); if (lv === top(sub) && passed(sub, lv)) return false; // (a grown-up may have moved him back to a level he has passed: then the test simply opens again)
  if (s.force?.[sub]) return true; if (s.up === 'me' || (s.cool?.[sub] || 0) > s.missions) return false; const p = levelParts(sub), done = Object.values(p).every((x) => x >= 0.995);
  if (done && accuracy(sub, 10) >= 0.7) return true; const all = sub === 'math' || lettersAt(lv).every((l) => seen('L:' + l)); return all && (s.streak[sub] || 0) >= 8 && !(sub === 'read' && (lv === 6 || lv >= 7) && !done);
}
export const nextPrize = () => PRIZES.find((p) => p.at > trophies()) || null;
export const gameOpen = (g) => (g === 'story' ? S().lvR >= 7 : S().allGames || !PRIZES.some((p) => p.game === g) || trophies() >= PRIZES.find((p) => p.game === g).at);
// The test is passed: a trophy, the next level, and perhaps a prize.
export function passTest(sub, right, total) {
  const s = S(), lv = lvOf(sub), t0 = trophies(), t = (s.tests[tkey(sub, lv)] ||= { n: 0 }); t.n = (t.n || 0) + 1; t.ok = 1; t.s = `${right}/${total}`; t.d = Date.now(); if (lv < top(sub)) s[sub === 'read' ? 'lvR' : 'lvM']++; s.recent[sub] = []; s.streak[sub] = 0; if (s.force) s.force[sub] = false;
  const T = trophies(), prize = T > t0 ? PRIZES.find((p) => p.at === T) || null : null; if (prize?.car) (s.won ||= {})[prize.car] = 1; return { sub, lv, trophies: T, prize, last: lv === top(sub) };
}
export function failTest(sub, right, total) { const s = S(), t = (s.tests[tkey(sub)] ||= { n: 0 }); t.n = (t.n || 0) + 1; t.s = `${right}/${total}`; (s.cool ||= {})[sub] = s.missions + 2; s.streak[sub] = 0; if (s.force) s.force[sub] = false; return { sub, lv: lvOf(sub) }; }
// Only when a grown-up has turned the tests off: levels move up by themselves.
export function maybeLevelUp() { const up = []; if (S().up !== 'auto') return up; for (const sub of ['read', 'math']) if (ready(sub)) up.push(passTest(sub, 0, 0)); return up; }

// ---- choosing what to practise -------------------------------------------------------------
function choose(keys, used, want = 'any') {
  const c = keys.filter((k) => !used.has(k)); if (!c.length) return null;
  const score = (k) => { const b = box(k); let v = Math.random() * 1.2 + (k[0] === 'W' && b >= 0 && !rec(k).r ? 0.5 : 0); if (b < 0) v += want === 'new' ? 4 : 0.8; else if (b <= 2) v += due(k) ? 3 : 1.2; else v += due(k) ? 2.4 : 0; if (want === 'easy') v = (b >= 2 ? 4 : b >= 0 ? 2 : 0) + Math.random(); return v; };
  return c.map((k) => [score(k), k]).sort((a, b) => b[0] - a[0])[0][1];
}
const must = (keys, used, want) => { const k = choose(keys, used, want) || pick(keys); used.add(k); return k; };
let EXAM = false; // tests always offer three answers and never show anything first
const choices = (subject, k) => { if (EXAM) return 3; const a = accuracy(subject), b = box(k); if (b < 1 || a < 0.55) return 2; if (a > 0.88 && b >= 2) return 4; return 3; };

// ---- wrong answers that teach (close enough to think about, never a trick) -----------------------
function letterOpts(l, n) {
  const lv = LETTERS[l][0], b = box('L:' + l), pool = upto(lettersAt, Math.max(lv, S().lvR)).filter((x) => x !== l && G2P[x] !== G2P[l] && !(l.length > 1 && (l[0] === x || l[l.length - 1] === x)) && !(x.length > 1 && lv < 8 && LETTERS[x][0] >= 8) && !(lv >= 8 && LETTERS[x][0] < 5)), conf = CONFUSE[l] || '';
  let p = b < 3 ? pool.filter((x) => !conf.includes(x)) : pool; const knownP = p.filter((x) => seen('L:' + x)); if (knownP.length >= n - 1) p = knownP;
  let o = shuffle(p).slice(0, n - 1); if (b >= 3) { const c = shuffle(pool.filter((x) => conf.includes(x)))[0]; if (c && !o.includes(c)) o[0] = c; } return o;
}
function wordOpts(w, n, pics) {
  const [lv, , , grp] = WORDS[w], g = graphs(w); let p = upto((l) => wordsAt(l, pics ? true : null), Math.max(lv, Math.min(S().lvR, lv + 1))).filter((x) => x !== w);
  if (pics) p = p.filter((x) => !grp || WORDS[x][3] !== grp); p = p.filter((x) => !picOf(x) || picOf(x) !== picOf(w));
  const near = (x) => { const h = graphs(x); let s = 0; g.forEach((k, i) => { if (h[i] === k) s++; }); return s; };
  const hard = box('W:' + w) >= 2; p = shuffle(p).sort((a, b) => (hard ? near(b) - near(a) : near(a) - near(b))); return shuffle(p.slice(0, Math.max(n + 3, 6))).slice(0, n - 1);
}
// wrong answers for bigger numbers: one step off, ten off, digits swapped, or the slip a child would make
function bigOpts(n, k, slips = []) { const sw = n > 12 && n < 100 && n % 10 && n % 11 ? (n % 10) * 10 + ((n / 10) | 0) : -1, near = shuffle([n - 1, n + 1, n - 10, n + 10, sw, n + 2, n - 2]), all = [...new Set([...shuffle(slips).slice(0, 2), ...near])].filter((x) => x > 0 && x <= 100 && x !== n); return all.slice(0, k); }
function numOpts(n, k, lo = 0, hi = 10) { if (n > 20 || hi > 20) return bigOpts(n, k); const near = shuffle([n - 1, n + 1]).concat(shuffle([n - 2, n + 2, n + 3, n - 3])).filter((x) => x >= lo && x <= hi && x !== n); return near.slice(0, k); }
const mix = (right, wrong) => shuffle([{ ...right, ok: true }, ...wrong]);

// ---- turning an item into a question -------------------------------------------------------------------
// Every question has: prompt (what is said), again (short reminder), hud (what is shown), options, praise, and help for a miss.
const L = (l) => 'ph_' + G2P[l], KW = (l) => 'k_' + l, W = (w) => 'w_' + w, sound = (w) => graphs(w).flatMap((g) => [L(g), 0.12]);
const optL = (l) => ({ text: face(l), say: [L(l)] }), optW = (w) => ({ text: w, say: [W(w)] }), optP = (w) => ({ pic: picOf(w), say: [W(w)] }), optN = (n) => ({ text: String(n), num: n, say: ['n_' + n] }), optD = (n) => ({ dots: n, num: n, say: ['n_' + n] });

export const Q = {
  letter(l) { const n = choices('read', 'L:' + l), fresh = !seen('L:' + l) || rec('L:' + l).n === 0;
    return { key: 'L:' + l, subject: 'read', kind: 'letter', prompt: ['l_find_sound', L(l), 0.3, KW(l)], again: [L(l), 0.3, KW(l)], hud: { t: 'ear', pic: box('L:' + l) < 3 ? LETTERS[l][2] : null }, right: [L(l), 0.25, KW(l)], options: mix(optL(l), letterOpts(l, n).map(optL)), voice: LETTERS[l][0] >= 8 ? { k: 'word', w: LETTERS[l][1] } : { k: 'sound', g: l },
      intro: fresh ? LETTERS[l][0] >= 8 ? { text: face(l), pic: LETTERS[l][2], say: [LETTERS[l][0] === 8 ? 'l_magic_e' : 'l_team', L(l), 0.35, L(l), 0.35, KW(l)] } : { text: l, pic: LETTERS[l][2], say: ['l_new_sound', L(l), 0.4, L(l), 0.35, KW(l)] } : null }; },
  starts(l) { const ws = [LETTERS[l][1], ...Object.keys(WORDS).filter((w) => picOf(w) && graphs(w)[0] === l && WORDS[w][0] <= Math.max(LETTERS[l][0], S().lvR))], w = pick(ws), pic = WORDS[w]?.[2] || LETTERS[l][2];
    return { key: 'L:' + l, subject: 'read', kind: 'starts', prompt: ['l_sound_starts', W(w)], again: [W(w), 0.2, L(l)], hud: { t: 'pic', pic }, right: [L(l), 0.25, W(w)], options: mix(optL(l), letterOpts(l, choices('read', 'L:' + l)).map(optL)), voice: { k: 'sound', g: l, w } }; },
  blend(w) { return { key: 'W:' + w, subject: 'read', kind: 'blend', light: true, prompt: ['l_put_together', 0.1, ...sound(w)], again: sound(w), hud: { t: 'blend', g: graphs(w) }, right: [W(w)], options: mix(optP(w), wordOpts(w, Math.min(3, choices('read', 'W:' + w)), true).map(optP)) }; },
  read(w) { return { key: 'W:' + w, subject: 'read', kind: 'read', own: true, extra: graphs(w).map((g) => 'L:' + g), prompt: ['l_read_pic'], again: sound(w), hud: { t: 'word', w, g: graphs(w) }, right: [W(w)], options: mix(optP(w), wordOpts(w, choices('read', 'W:' + w), true).map(optP)), soundOut: true }; },
  hear(w) { return { key: 'W:' + w, subject: 'read', kind: 'hear', extra: graphs(w).map((g) => 'L:' + g), prompt: ['l_find_word', W(w)], again: [W(w), 0.2, ...sound(w)], hud: { t: picOf(w) ? 'pic' : 'ear', pic: picOf(w) }, right: [...sound(w), W(w)], options: mix(optW(w), wordOpts(w, choices('read', 'W:' + w), false).map(optW)) }; },
  sight(w) { const p = upto(sightAt, S().lvR).filter((x) => x !== w), n = choices('read', 'S:' + w), fresh = !seen('S:' + w); return { key: 'S:' + w, subject: 'read', kind: 'sight', prompt: ['l_speed_word', W(w)], again: [W(w)], hud: { t: 'ear' }, right: [W(w)], options: mix(optW(w), shuffle(p).slice(0, n - 1).map(optW)), intro: fresh ? { text: w, say: ['l_it_says', W(w)] } : null }; },
  // three gates in a row that spell a word
  spellRun(w) { const g = graphs(w); return { key: 'W:' + w, subject: 'read', kind: 'spell', w, g, pic: picOf(w), extra: g.map((x) => 'L:' + x), prompt: ['l_build_word', W(w)], right: [...sound(w), W(w)] }; },
  allOf(l) { const o = letterOpts(l, 4); return { key: 'L:' + l, subject: 'read', kind: 'all', prompt: ['l_blast_all', L(l), 0.3, KW(l)], again: [L(l), 0.3, KW(l)], hud: { t: 'ear', pic: box('L:' + l) < 3 ? LETTERS[l][2] : null }, right: [L(l)], voice: { k: 'sound', g: l }, options: shuffle([...Array(3)].map(() => ({ ...optL(l), ok: true })).concat(shuffle([...o, ...o]).slice(0, 3).map(optL))) }; },

  num(n) { const hi = n > 20 ? 100 : n > 10 ? 20 : numMax(S().lvM) === 5 ? 5 : 10, lo = n > 10 ? 11 : 1, fresh = n > 3 && !seen('N:' + n) && !seen('C:' + n); return { key: 'N:' + n, subject: 'math', kind: 'num', prompt: ['l_find_num', 'n_' + n], again: ['n_' + n], hud: { t: 'ear' }, right: ['n_' + n], options: mix(optN(n), numOpts(n, choices('math', 'N:' + n) - 1, lo, hi).map(optN)), intro: fresh && n <= 20 ? { text: String(n), dots: n <= 10 ? n : 0, say: ['l_new_num', 'n_' + n] } : null }; },
  count(n) { const hi = numMax(S().lvM) === 5 ? 5 : 10; return { key: 'C:' + n, subject: 'math', kind: 'count', prompt: ['l_how_many'], again: ['l_how_many'], hud: { t: 'dots', n }, right: ['n_' + n], options: mix(optN(n), numOpts(n, choices('math', 'C:' + n) - 1, 1, hi).map(optN)), countTo: n }; },
  group(n) { const hi = numMax(S().lvM) === 5 ? 5 : 10; return { key: 'G:' + n, subject: 'math', kind: 'group', prompt: ['l_find_group', 'n_' + n], again: ['n_' + n], hud: { t: 'num', n }, right: ['n_' + n], options: mix(optD(n), numOpts(n, Math.min(3, choices('math', 'G:' + n)) - 1, 1, hi).map(optD)) }; },
  versus(which) { const a = 1 + ((Math.random() * 9) | 0); let b; do b = 1 + ((Math.random() * 10) | 0); while (Math.abs(a - b) < (accuracy('math') > 0.8 ? 1 : 2)); const hi = Math.max(a, b), lo = Math.min(a, b), r = which === 'more' ? hi : lo, w = which === 'more' ? lo : hi; return { key: 'V:' + which, subject: 'math', kind: 'versus', prompt: ['l_' + which], again: ['l_' + which], hud: { t: 'ear' }, right: ['n_' + r], options: mix(optD(r), [optD(w)]) }; },
  next(n) { return { key: 'X:' + n, subject: 'math', kind: 'next', prompt: ['l_comes_next', 0.1, 'c_' + (n - 2), 'c_' + (n - 1)].filter((x) => x !== 'c_-1'), again: ['c_' + Math.max(0, n - 2), 'c_' + (n - 1)], hud: { t: 'seq', s: n >= 2 ? [n - 2, n - 1, null] : [n - 1, null] }, right: ['c_' + (n - 1), 'n_' + n], options: mix(optN(n), numOpts(n, choices('math', 'X:' + n) - 1, 1, 10).map(optN)) }; },
  missing(n) { return { key: 'Z:' + n, subject: 'math', kind: 'missing', prompt: ['l_missing'], again: ['c_' + (n - 1), 0.5, 'n_' + (n + 1)], hud: { t: 'seq', s: [n - 1, null, n + 1] }, right: ['c_' + (n - 1), 'c_' + n, 'n_' + (n + 1)], options: mix(optN(n), shuffle(range(1, 10).filter((x) => Math.abs(x - n) > 1 && Math.abs(x - n) <= 4)).slice(0, choices('math', 'Z:' + n) - 1).map(optN)) }; },
  oneMore(n) { return { key: 'P:' + n, subject: 'math', kind: 'plus1', prompt: ['l_one_more', 'n_' + n], again: ['l_one_more', 'n_' + n], hud: { t: 'eq', a: n, op: '+', b: 1 }, right: ['n_' + n, 'l_plus', 'n_1', 'l_makes', 'n_' + (n + 1)], options: mix(optN(n + 1), numOpts(n + 1, choices('math', 'P:' + n) - 1, 1, 10).map(optN)), countTo: n + 1 }; },
  oneLess(n) { return { key: 'M:' + n, subject: 'math', kind: 'minus1', prompt: ['l_one_less', 'n_' + n], again: ['l_one_less', 'n_' + n], hud: { t: 'eq', a: n, op: '-', b: 1 }, right: ['n_' + n, 'l_take_away', 'n_1', 'l_leaves', 'n_' + (n - 1)], options: mix(optN(n - 1), numOpts(n - 1, choices('math', 'M:' + n) - 1, 0, 10).map(optN)), countTo: n - 1 }; },
  add(a, b) { const t = a + b, k = `A:${a}+${b}`; return { key: k, subject: 'math', kind: 'add', prompt: ['n_' + a, 'l_plus', 'n_' + b, 'l_makes_q'], again: ['n_' + a, 'l_plus', 'n_' + b], hud: { t: t > 20 ? 'sum' : 'eq', a, op: '+', b }, right: ['n_' + a, 'l_plus', 'n_' + b, 'l_makes', 'n_' + t], options: mix(optN(t), (t > 20 ? bigOpts(t, choices('math', k) - 1, (a % 10) + (b % 10) > 9 ? [t - 10] : [t + 10, t - 10]) : numOpts(t, choices('math', k) - 1, 1, t > 10 ? 20 : 10)).map(optN)), countTo: t }; },
  sub(a, b) { const t = a - b, k = `T:${a}-${b}`; return { key: k, subject: 'math', kind: 'sub', prompt: ['n_' + a, 'l_take_away', 'n_' + b, 0.1, 'l_leaves_q'], again: ['n_' + a, 'l_take_away', 'n_' + b], hud: { t: a > 20 ? 'sum' : 'eq', a, op: '-', b }, right: ['n_' + a, 'l_take_away', 'n_' + b, 'l_leaves', 'n_' + t], options: mix(optN(t), (a > 20 ? bigOpts(t, choices('math', k) - 1, (a % 10) < (b % 10) ? [t + 10] : [t + 10, t - 10]) : numOpts(t, choices('math', k) - 1, 0, a > 10 ? 20 : 10)).map(optN)), countTo: t }; },
  teen(n) { return { key: 'E:' + n, subject: 'math', kind: 'teen', prompt: ['l_how_many', 0.15, 'n_10', 'l_and_w', 'n_' + (n - 10)], again: ['n_10', 'l_and_w', 'n_' + (n - 10)], hud: { t: 'eq', a: 10, op: '+', b: n - 10 }, right: ['n_10', 'l_and_w', 'n_' + (n - 10), 'l_makes', 'n_' + n], options: mix(optN(n), numOpts(n, choices('math', 'E:' + n) - 1, 11, 20).map(optN)), countTo: n }; },
  tens(n) { const a = Math.floor(n / 10) * 10, b = n % 10; return { key: 'D:' + n, subject: 'math', kind: 'tens', prompt: b ? ['l_how_many', 0.15, 'n_' + a, 'l_and_w', 'n_' + b] : ['l_how_many'], again: b ? ['n_' + a, 'l_and_w', 'n_' + b] : ['l_how_many'], hud: { t: 'tens', a: a / 10, b }, right: b ? ['n_' + a, 'l_and_w', 'n_' + b, 'l_makes', 'n_' + n] : ['n_' + n], options: mix(optN(n), bigOpts(n, choices('math', 'D:' + n) - 1, [a / 10 + b, b * 10 + a / 10]).map(optN)) }; },
  // counting in jumps: 5, 10, 15, ?
  skip(k, n) { const q = [n - 3, n - 2, n - 1].filter((x) => x > 0).map((x) => x * k), t = n * k; return { key: `K:${k}-${n}`, subject: 'math', kind: 'skip', step: k, prompt: ['l_by_' + k, 0.1, ...q.map((x) => 'n_' + x), 'l_comes_next'], again: [...q.map((x) => 'n_' + x), 'l_comes_next'], hud: { t: 'seq', s: [...q.slice(-2), null] }, right: ['n_' + q[q.length - 1], 'n_' + t], options: mix(optN(t), bigOpts(t, choices('math', `K:${k}-${n}`) - 1, [q[q.length - 1] + 1, t + k, t - 1]).map(optN)) }; },
  // a equal groups of b
  times(a, b) { const t = a * b, k = `Q:${a}x${b}`, soft = box(k) < 2 && a <= 6 && b <= 6; return { key: k, subject: 'math', kind: 'times', a, b, prompt: soft ? ['n_' + a, 'l_groups_of', 'n_' + b, 0.1, 'l_in_all'] : ['n_' + a, 'l_times', 'n_' + b, 'l_makes_q'], again: ['n_' + a, 'l_times', 'n_' + b, 'l_makes_q'], hud: { t: 'grp', a, b }, right: ['n_' + a, 'l_times', 'n_' + b, 'l_makes', 'n_' + t], options: mix(optN(t), bigOpts(t, choices('math', k) - 1, [t + b, t - b, a + b]).map(optN)) }; },
  // t shared between k
  share(t, k) { const r = t / k, id = `I:${t}/${k}`; return { key: id, subject: 'math', kind: 'share', t, k, r, prompt: ['n_' + t, 'l_shared', 'n_' + k, 0.1, 'l_each_q'], again: ['n_' + t, 'l_divided', 'n_' + k, 'l_makes_q'], hud: { t: 'shr', n: t, k }, right: ['n_' + t, 'l_divided', 'n_' + k, 'l_makes', 'n_' + r], options: mix(optN(r), shuffle([r - 1, r + 1, r + 2, k !== r ? k : r - 2]).filter((x, i, A) => x > 0 && x !== r && A.indexOf(x) === i).slice(0, choices('math', id) - 1).map(optN)) }; },
  // brick puzzles for Build and Blast
  gap(t, k) { const need = t - k; let o = shuffle(range(1, Math.min(5, t)).filter((x) => x !== need)).slice(0, 2); if (need > 5) o = shuffle([need - 1, need + 1, need - 2]).slice(0, 2); return { key: `B:${t}-${k}`, subject: 'math', kind: 'gap', total: t, have: k, need, prompt: ['l_we_need', 'n_' + t, 0.1, 'l_we_have', 'n_' + k, 0.1, 'l_gap'], again: ['l_we_have', 'n_' + k, 0.1, 'l_we_need', 'n_' + t], right: ['n_' + k, 'l_and_w', 'n_' + need, 'l_makes', 'n_' + t], options: mix({ len: need, num: need, say: ['n_' + need] }, o.map((x) => ({ len: x, num: x, say: ['n_' + x] }))) }; },
  tower(n) { return { key: 'C:' + n, subject: 'math', kind: 'tower', n, prompt: ['l_tower', 'n_' + n], again: ['l_tower', 'n_' + n], right: ['n_' + n] }; },
  order(a, k = 1) { const s = [a, a + k, a + 2 * k]; return { key: k === 1 && a <= 8 ? 'Z:' + (a + 1) : `O:${a}-${k}`, subject: 'math', kind: 'order', seq: s, prompt: ['l_order'], again: ['l_order'], right: s.map((x) => (x <= 20 ? 'c_' : 'n_') + x) }; },
  load(n) { return { key: 'G:' + n, subject: 'math', kind: 'load', n, prompt: ['l_load', 'n_' + n], again: ['l_load', 'n_' + n], hud: { t: 'num', n }, right: ['n_' + n] }; },
  rocks(a, b) { return { key: `T:${a}-${b}`, subject: 'math', kind: 'rocks', a, b, prompt: ['n_' + a, 'l_rocks', 0.1, 'l_blast_n', 'n_' + b], again: ['l_blast_n', 'n_' + b], hud: { t: 'num', n: b, op: '-' }, right: ['n_' + a, 'l_take_away', 'n_' + b, 'l_leaves', 'n_' + (a - b)] }; },
};
export function fromKey(k) { const [t, v] = [k[0], k.slice(2)], n = +v;
  switch (t) { case 'N': return Q.num(n); case 'C': return Q.count(n); case 'G': return Q.group(n); case 'V': return Q.versus(v); case 'X': return Q.next(n); case 'Z': return Q.missing(n); case 'P': return Q.oneMore(n); case 'M': return Q.oneLess(n); case 'E': return Q.teen(n); case 'D': return Q.tens(n); case 'K': return Q.skip(...v.split('-').map(Number)); case 'Q': return Q.times(...v.split('x').map(Number)); case 'I': return Q.share(...v.split('/').map(Number));
    case 'A': return Q.add(...v.split('+').map(Number)); case 'T': return Q.sub(...v.split('-').map(Number)); case 'B': { const [a, b] = v.split('-').map(Number); return Q.gap(a, b); } } return null; }

// ---- a reading question for Race or Blast -------------------------------------------------------------
function readChoice(used, want, allowNew) {
  const lv = S().lvR, letters = upto(lettersAt, lv), fresh = letters.filter((l) => !seen('L:' + l)); let k;
  if (allowNew && fresh.length && want !== 'easy') { const l = fresh[0]; used.add('L:' + l); return Q.letter(l); }
  const have = letters.filter((l) => seen('L:' + l)), learning = have.filter((l) => box('L:' + l) < 3), can = upto((l) => wordsAt(l), lv).filter(readable), canPic = can.filter((w) => picOf(w)), pics = upto((l) => wordsAt(l, true), lv), sight = upto(sightAt, lv), r = Math.random();
  if (r < (learning.length ? 0.38 : 0.12) && have.length) { k = choose(have.map((l) => 'L:' + l), used, want); if (k) { used.add(k); const l = k.slice(2); return l !== 'ck' && l !== 'x' && l !== 'ng' && !(VOWELS.includes(l) && l !== 'a' && l !== 'e' && l !== 'o' && l !== 'u') && box(k) >= 1 && Math.random() < 0.45 ? Q.starts(l) : Q.letter(l); } }
  if (r < 0.52) { k = choose(pics.map((w) => 'W:' + w), used, want); if (k) { used.add(k); return Q.blend(k.slice(2)); } }
  if (r < 0.76 && canPic.length > 2) { k = choose(canPic.map((w) => 'W:' + w), used, want); if (k) { used.add(k); return Q.read(k.slice(2)); } }
  if (r < 0.9 && can.length > 2) { k = choose(can.map((w) => 'W:' + w), used, want); if (k) { used.add(k); return Q.hear(k.slice(2)); } }
  if (have.length >= 4) { k = choose(sight.map((w) => 'S:' + w), used, want); if (k) { used.add(k); return Q.sight(k.slice(2)); } }
  k = choose(have.length ? have.map((l) => 'L:' + l) : ['L:' + letters[0]], used, want) || 'L:' + pick(have.length ? have : letters); used.add(k); return Q.letter(k.slice(2));
}
function mathChoice(used, want, skip = 'B') { const lv = S().lvM, cur = mathKeys(lv).filter((k) => !skip.includes(k[0])), old = lv > 1 ? range(Math.max(1, lv - 5), lv - 1).flatMap(mathKeys).filter((k) => !skip.includes(k[0])) : [];
  const pool = want === 'easy' ? (old.length ? old : cur.filter((k) => 'NC'.includes(k[0]) && +k.slice(2) <= 3)) : want === 'new' || Math.random() < 0.75 || !old.length ? cur : old; const vs = ['V:more', 'V:less'].filter((x) => !used.has(x)); const k = want !== 'easy' && lv === 2 && vs.length && Math.random() < 0.2 ? pick(vs) : choose(pool, used, want) || pick(cur); used.add(k); return fromKey(k); }

// ---- the secret word ------------------------------------------------------------------------------------------
// Every mission hunts for the letters of one word, in order, and ends with the child reading it.
export const base = (g) => ({ ll: 'l', ss: 's', gg: 'g' }[g] || g);
const single = (w) => !graphs(w).some((g) => base(g) !== g);
export function missionWord() {
  const s = S(), lv = s.lvR, first = !Object.keys(s.items).some((k) => k[0] === 'L'), order = Object.keys(LETTERS), last = s.lastWords || [];
  const c = upto((l) => wordsAt(l, true), lv).filter(single).map((w) => {
    const g = [...new Set(graphs(w))], fresh = g.filter((x) => !seen('L:' + x)), weak = g.filter((x) => seen('L:' + x) && box('L:' + x) < 3), i = last.lastIndexOf(w); let v = Math.random() * 1.4;
    v += WORDS[w][0] === lv ? 1.2 : 0; v += Math.min(1, fresh.length) * 1.6 + weak.length * 0.7; if (fresh.length > (first ? 3 : 2)) v -= 9; else if (fresh.length === 2 && !first) v -= 0.8;
    if (fresh.length) v -= fresh.reduce((a, x) => a + order.indexOf(x), 0) * (first ? 0.5 : 0.06); v += box('W:' + w) < 3 ? 0.5 : -0.4; if (i >= 0) { const ago = last.length - 1 - i; v -= ago < 3 ? 12 - ago : 5 - Math.min(4, ago * 0.5); } return [v, w]; });
  return c.sort((a, b) => b[0] - a[0])[0][1];
}
export function usedWord(w) { const s = S(); (s.lastWords ||= []).push(w); if (s.lastWords.length > 10) s.lastWords.shift(); }

// ---- plan a whole mission ---------------------------------------------------------------------------------
const VOICED = { blend: 1, read: 1, hear: 1, sight: 1 };
// what the child says out loud once a question is answered
export function voiceOf(q) {
  if (q.voice) return q.voice; if (VOICED[q.kind]) return { k: 'word', w: q.key.slice(2) }; if (q.subject !== 'math' || q.kind === 'order') return null;
  const n = q.kind === 'gap' ? q.need : q.kind === 'rocks' ? q.a - q.b : q.n ?? q.options?.find((o) => o.ok)?.num; return n == null ? null : { k: 'num', n };
}
function letterStep(x, i, used, mode, st) {
  const l = base(x), k = 'L:' + l, b = box(k), twin = used.has(k); used.add(k); let q;
  // Once he knows the letter well, he wins it by reading a whole word that starts with it.
  const W2 = b >= 3 && S().lvR >= 3 ? upto((v) => wordsAt(v, true), S().lvR).filter((w) => graphs(w)[0] === x && w !== st.word && !used.has('W:' + w) && readable(w)) : [];
  if (W2.length && Math.random() < (S().lvR >= 5 ? 0.85 : 0.6)) { const w = choose(W2.map((w) => 'W:' + w), used, 'any').slice(2); used.add('W:' + w); q = Q.read(w); }
  else if (mode === 'blast' && b >= 1 && !st.all && i > 0) { st.all = true; q = Q.allOf(l); } else if (b >= 2 && !twin && !['ck', 'x', 'ng'].includes(l) && Math.random() < 0.5) q = Q.starts(l); else q = Q.letter(l);
  if (twin) q.intro = null; q.slot = i; return q;
}
// ---- the secret sentence: from "First sentences" on, every mission hunts for words instead of letters -----------------
const HERO = ['bix', 'nim', 'lug'];
export const lineOf = ([lv, text, pic, a, b]) => ({ lv, id: sid(text), text, toks: toks(text), pic, alt: [a, b] });
export function missionLine() {
  const s = S(), last = s.lastLines || [], c = SENTENCES.filter((l) => l[0] <= s.lvR && toks(l[1]).length <= 5 && !toks(l[1]).some((t) => HERO.includes(t))).map((l) => { const id = sid(l[1]), i = last.lastIndexOf(id); return [Math.random() * 1.5 + (l[0] === s.lvR ? 1 : 0) + (box('Y:' + id) < 2 ? 0.8 : 0) - (i >= 0 ? 6 - Math.min(5, (last.length - 1 - i) * 0.6) : 0), l]; });
  return lineOf(c.sort((a, b) => b[0] - a[0])[0][1]);
}
export function usedLine(id) { const s = S(); (s.lastLines ||= []).push(id); if (s.lastLines.length > 12) s.lastLines.shift(); }
function wordStep(w, i, used) { const k = (WORDS[w] ? 'W:' : 'S:') + w; used.add(k); const q = WORDS[w] ? (picOf(w) && Math.random() < 0.3 ? Q.read(w) : Q.hear(w)) : Q.sight(w); q.slot = i; return q; }
// Sentences to read in the Story game: mostly the ones he has not managed yet
export function storyPlan(n, exam = false) {
  const s = S(), lv = clamp(s.lvR, 7, MAXR), used = new Set(), out = []; const add = (keys, want) => { const k = choose(keys, used, want); if (k) { used.add(k); out.push(k.slice(2)); } };
  const now = linesAt(Math.min(lv, 10)).map((l) => 'Y:' + sid(l[1])), old = SENTENCES.filter((l) => l[0] < Math.min(lv, 10)).map((l) => 'Y:' + sid(l[1])); for (let i = 0; i < n; i++) add(!exam && old.length && i === 0 ? old : now, 'any');
  return out.map((id) => lineOf(SENTENCES.find((l) => sid(l[1]) === id)));
}
export function pickStory(used = new Set()) { const k = choose(STORIES.map((x) => 'H:' + x.id), used, 'any'); used.add(k); return STORIES.find((x) => 'H:' + x.id === k); }
// a word he has not read by himself yet: these are what sentences wait for
function soloWord(used, not) { const lv = S().lvR, c = upto((v) => wordsAt(v, true), lv).filter((w) => w !== not && !used.has('W:' + w) && !(rec('W:' + w)?.r > 0) && readable(w)); if (!c.length) return null; const k = choose(c.map((w) => 'W:' + w), used, 'any'); used.add(k); return Q.read(k.slice(2)); }
// letters in order, with maths in between, and never two maths in a row unless the letters have run out
function weave(R, M, X) { const out = []; let r = 0, m = 0; while (r < R.length || m < M.length) { if (r < R.length) out.push(R[r++]); if (m < M.length && (r >= R.length || M.length - m >= R.length - r)) out.push(M[m++]); } if (X) out.splice(out.length - 1, 0, X); return out; }
// a letter that no picture word uses (z, qu) still has to be learned, so it gets a question of its own
const orphans = (lv) => upto(lettersAt, lv).filter((l) => !upto((v) => wordsAt(v, true), lv).some((w) => single(w) && graphs(w).includes(l)));
export function plan(mode) {
  const used = new Set(), s = S(), lv = s.lvR, lm = s.lvM; let out, w = null, line = null, R, n, X = null; const st = {};
  if (lv >= 7) { line = missionLine(); n = line.toks.length; R = line.toks.map((x, i) => wordStep(x, i, used)); if (lv >= 8 && n < 5) { const L2 = lettersAt(Math.min(lv, 9)).concat(lv > 8 ? lettersAt(8) : []), news = L2.filter((l) => !seen('L:' + l)).map((l) => 'L:' + l), k = news.length && Math.random() < 0.6 ? news[0] : choose(L2.filter((l) => seen('L:' + l) || !news.length).map((l) => 'L:' + l), used, 'any') || news[0]; if (k) { used.add(k); X = Q.letter(k.slice(2)); } } }
  else { w = st.word = missionWord(); const g = graphs(w); n = g.length; R = g.map((x, i) => letterStep(x, i, used, mode, st)); used.add('W:' + w); const lone = orphans(lv).filter((l) => !used.has('L:' + l) && box('L:' + l) < 3 && due('L:' + l))[0]; if (lone) { used.add('L:' + lone); X = Q.letter(lone); } else if (lv >= 5 && n < 5) { X = soloWord(used, w) || (s.balance !== 'math' ? readChoice(used, 'any', false) : null); } else if (lv >= 3 && s.balance !== 'math' && n < 5) { X = readChoice(used, 'any', false); if (X.key === 'W:' + w) X = null; } }
  let nM = { read: 2, both: 3, math: 4 }[s.balance] ?? 3; if (n >= 4 && nM > 2) nM--; if (n >= 5) nM = 2; const M = [];
  for (let i = 0; i < nM; i++) M.push(mode === 'build' ? buildMath(used, lm) : (mode === 'blast' || mode === 'smash') && i === 0 ? blastMath(used, lm, mode) : mode === 'train' && i !== 1 ? trainMath(used, lm) : mathChoice(used, i === 0 && lm > 1 && Math.random() < 0.6 ? 'easy' : Math.random() < 0.5 ? 'new' : 'any'));
  out = weave(R, M, X); if (mode === 'build') out.push(line ? { key: 'Y:' + line.id, subject: 'read', kind: 'build', line, last: true } : { ...Q.spellRun(w), kind: 'build', last: true });
  out.word = w; out.line = line; out.slots = line ? line.toks.map((t, i) => (i ? t : t[0].toUpperCase() + t.slice(1))) : graphs(w); return out;
}
// ---- the champion test: eight questions about this level and a little of what came before --------------------------------
export function examPlan(sub) {
  const s = S(), used = new Set(), out = []; EXAM = true;
  try {
    if (sub === 'math') {
      let fresh = 2; const by = {}, K = shuffle(mathKeys(s.lvM).filter((k) => !'BV'.includes(k[0]))), known = K.filter(seen), rest = K.filter((k) => !seen(k)); for (const k of [...(known.length >= 5 ? rest.slice(0, fresh) : rest), ...known]) (by[k[0]] ||= []).push(k); // mostly what he has met, plus one or two he has not
      const groups = shuffle(Object.values(by)); for (let i = 0; out.length < (s.lvM > 1 ? 6 : 8) && i < 40; i++) { const k = groups[i % groups.length].pop(); if (k) { used.add(k); out.push(fromKey(k)); } }
      const old = shuffle(range(Math.max(1, s.lvM - 3), s.lvM - 1).flatMap((l) => (l < s.lvM ? mathKeys(l) : []))).filter((k) => !'BV'.includes(k[0]) && !used.has(k)); const more = K.filter((k) => !used.has(k)); while (out.length < 8) out.push(fromKey(old.pop() ?? more.pop() ?? pick(K)));
    } else {
      const lv = s.lvR, L = shuffle(lettersAt(lv)).slice(0, 4), add = (keys, make, n) => { for (const k of shuffle(keys)) { if (n-- <= 0) return; if (used.has(k)) { n++; continue; } used.add(k); out.push(make(k)); } };
      for (const l of L) { used.add('L:' + l); out.push(!['ck', 'x', 'ng'].includes(l) && !VOWELS.includes(l) && Math.random() < 0.4 ? Q.starts(l) : Q.letter(l)); }
      add(wordsAt(lv, true).filter(readable), (w) => Q.read(w), Math.min(3, 7 - out.length + (L.length ? 0 : 3))); add(sightAt(lv).filter((w) => seen('S:' + w)), (w) => Q.sight(w), 1); add(upto((l) => wordsAt(l, true), lv).filter(readable), (w) => Q.read(w), 8 - out.length); add(upto(lettersAt, lv).filter((l) => !used.has('L:' + l)), (l) => Q.letter(l), 8 - out.length); for (const l of shuffle(upto(lettersAt, lv))) if (out.length < 8) out.push(Q.letter(l));
    }
  } finally { EXAM = false; }
  const P = shuffle(out).slice(0, 8); for (const q of P) { q.intro = null; q.exam = true; } P.exam = sub; P.slots = []; P.word = P.line = null; return P;
}
export const examMode = (sub) => (sub === 'read' && S().lvR >= 7 ? 'story' : 'race');
const takeKeys = (lvs, max) => lvs.flatMap(mathKeys).filter((k) => k[0] === 'T' && +k.slice(2).split('-')[0] <= max);
function blastMath(used, lm, mode) {
  if (mode === 'smash') return mathChoice(used, 'any'); // Castle Crash shows every sum as a wall of bricks instead
  if (lm >= 11 && Math.random() > 0.3) return mathChoice(used, 'any');
  if (lm >= 5 && Math.random() < 0.65) { const k = must(takeKeys(lm >= 7 ? [5, 7] : [5], lm >= 7 ? 8 : 6), used), [a, b] = k.slice(2).split('-').map(Number); return Q.rocks(a, b); }
  const hi = lm === 1 ? 5 : lm === 2 ? 8 : 10; return Q.load(+must(range(lm >= 5 ? 5 : 2, hi).map((n) => 'G:' + n), used).slice(2));
}
function buildMath(used, lm) {
  const r = Math.random(), B = [...mathKeys(4), ...(lm >= 6 ? mathKeys(6) : [])].filter((k) => k[0] === 'B'), ord = (a, k) => { const id = 'O' + a + k; if (used.has(id)) return null; used.add(id); return Q.order(a, k); }; let q = null;
  if (lm >= 9 && r < 0.5) return mathChoice(used, 'any');
  if (lm >= 13 && r < 0.75) q = ord(...pick([[2, 2], [4, 2], [5, 5], [10, 5], [10, 10], [20, 10], [6, 3], [8, 4], [15, 5], [40, 10]])); else if (lm >= 11 && r < 0.75) { const a = 21 + ((Math.random() * 70) | 0); q = pick([0, 1]) ? ord(a, 1) : ord(10 * (1 + ((Math.random() * 7) | 0)), 10); } else if (lm >= 8 && r < 0.72) q = ord(9 + ((Math.random() * 9) | 0), 1);
  if (q) return q;
  if ((lm >= 3 && r < 0.5) || (lm >= 4 && r < 0.65) || lm >= 9) { const k = choose(lm >= 9 ? B.filter((x) => x.startsWith('B:10')) : B, used); if (k) { used.add(k); return fromKey(k); } }
  if (lm >= 2 && r > 0.72) { q = ord(1 + ((Math.random() * (lm === 2 ? 5 : 8)) | 0), 1); if (q) return q; }
  if (lm === 1 && r < 0.35) { const t = 3 + ((Math.random() * 2) | 0), k = 1 + ((Math.random() * (t - 1)) | 0), key = `B:${t}-${k}`; if (!used.has(key)) { used.add(key); return Q.gap(t, k); } }
  if (lm >= 9) return mathChoice(used, 'easy'); const hi = lm === 1 ? 5 : lm === 2 ? 8 : 10; return Q.tower(+must(range(lm > 2 ? 4 : 2, hi).map((n) => 'C:' + n), used).slice(2));
}
/* The brick train: load wagons, then answer.
   fill = the same number in every wagon,  two = a in one wagon and b in the other (adding),  wagons = equal groups (times),  deal = share out (dividing) */
export function trainMath(used, lm) {
  const small = (k) => { const [a, b] = k.slice(2).split(k[0] === 'Q' ? 'x' : '/').map(Number); return k[0] === 'Q' ? a <= 4 && b <= 5 : b <= 4 && a <= 12; };
  if (lm >= 16 && Math.random() < 0.6) { const [t, k] = must(['I:4/2', 'I:6/2', 'I:8/2', 'I:10/2', 'I:12/2', 'I:6/3', 'I:9/3', 'I:12/3', 'I:8/4', 'I:12/4'], used).slice(2).split('/').map(Number); return { ...Q.share(t, k), kind: 'deal', prompt: ['l_share_all'], again: ['l_share_all'] }; }
  if (lm >= 13) { const k = must(['Q:2x2', 'Q:2x5', 'Q:3x2', 'Q:4x2', 'Q:3x5', 'Q:2x3', 'Q:3x3', 'Q:4x3', 'Q:2x4', 'Q:3x4', 'Q:4x4'].filter(small), used), [a, b] = k.slice(2).split('x').map(Number); return { ...Q.times(a, b), kind: 'wagons', load: Array(a).fill(b), prompt: ['l_put', 'n_' + b, 'l_in_each'], again: ['l_put', 'n_' + b, 'l_in_each'] }; }
  if (lm >= 4) { const k = must([...mathKeys(4), ...(lm >= 6 ? mathKeys(6) : [])].filter((x) => x[0] === 'A' && x.slice(2).split('+').every((v) => +v <= 6)), used), [a, b] = k.slice(2).split('+').map(Number); return { ...Q.add(a, b), kind: 'wagons', load: [a, b], prompt: ['l_load_two', 'n_' + a, 'l_and_w', 'n_' + b], again: ['l_we_need', 'n_' + a, 'l_and_w', 'n_' + b] }; }
  const n = +must(range(1, lm === 1 ? 4 : 5).map((v) => 'G:' + v), used).slice(2), g = lm === 1 ? 2 : pick([2, 3]); return { key: 'G:' + n, subject: 'math', kind: 'fill', n, load: Array(g).fill(n), prompt: ['l_put', 'n_' + n, 'l_in_each'], again: ['l_put', 'n_' + n, 'l_in_each'], right: ['n_' + n] };
}
// three pictures for reading the secret word without a microphone
export function wordPics(w) { return mix(optP(w), wordOpts(w, 3, true).map(optP)); }
export { rec, box, seen };
