// Saves progress on this device only. Nothing is ever sent anywhere.
const KEY = 'brickzoomboom.v1';
const fresh = () => ({
  v: 2, name: '', voice: true, sound: true, music: true, haptics: true, balance: 'both', up: 'test', breakMin: 0,
  tests: {}, streak: { read: 0, math: 0 }, cool: {}, force: {}, won: {}, pass: 7, wordGoal: 50, allGames: false, goal: null, goalsDone: [], lastLines: [], wordsAt: 0,
  lvR: 1, lvM: 1, missions: 0, gold: 0, stars: 0, coins: 0, paint: {}, car: 'racer', models: {}, seenCars: ['racer', 'buggy'], items: {}, recent: { read: [], math: [] },
  speak: null, letters: 'real', said: {}, made: {}, lastWords: [], days: {}, count: { race: 0, blast: 0, build: 0, fly: 0, smash: 0, train: 0, story: 0 }, next: { race: 0, blast: 0, build: 0, fly: 0, smash: 0, train: 0, story: 0 }, firstRun: true,
});
function read() {
  try { if (window.__SAVED_STATE__) return typeof window.__SAVED_STATE__ === 'string' ? JSON.parse(window.__SAVED_STATE__) : window.__SAVED_STATE__; } catch (e) {}
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
  return null;
}
// Progress from the first version: its six maths levels are spread over the new ladder, and levels already left behind count as passed.
export function upgrade(o) {
  if (!o || (o.v || 1) >= 2) return o; const f = fresh(), n = { ...o, v: 2 }; n.lvM = [1, 1, 2, 3, 4, 5, 8][o.lvM || 1] || 1; n.up = o.autoLevel === false ? 'me' : 'test'; delete n.autoLevel;
  n.tests = {}; for (let i = 1; i < (o.lvR || 1); i++) n.tests['R' + i] = { ok: 1, n: 0, s: '' }; for (let i = 1; i < n.lvM; i++) n.tests['M' + i] = { ok: 1, n: 0, s: '' };
  n.items = {}; for (const [k, r] of Object.entries(o.items || {})) n.items[k] = (k[0] === 'W' || k[0] === 'S') && r.b >= 2 ? { ...r, r: 1 } : r; for (const k of ['count', 'next']) n[k] = { ...f[k], ...(o[k] || {}) }; return n;
}
export const store = {
  fresh, s: { ...fresh(), ...(upgrade(read()) || {}) },
  save() {
    const j = JSON.stringify(this.s);
    try { localStorage.setItem(KEY, j); } catch (e) {}
    try { window.webkit?.messageHandlers?.native?.postMessage({ type: 'save', json: j }); } catch (e) {}
  },
  reset() { const k = { name: this.s.name, voice: this.s.voice, sound: this.s.sound, music: this.s.music, haptics: this.s.haptics, balance: this.s.balance, up: this.s.up, pass: this.s.pass, wordGoal: this.s.wordGoal, breakMin: this.s.breakMin, speak: this.s.speak, letters: this.s.letters }; this.s = { ...fresh(), ...k, firstRun: false }; this.save(); },
  today() { const d = new Date(), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return (this.s.days[k] ||= { min: 0, q: 0, ok: 0 }); },
};
