// A goal set by a grown-up, with a reward. The game counts, the child sees how far it is, and the grown-up hands over the reward.
import { store } from './core/store.js';
import { ownWords } from './learn/brain.js';
import { REWARDS } from './content.js';

const S = () => store.s, wins = (c) => Object.entries(S().tests).filter(([k, t]) => k[0] === c && t.ok && t.n > 0).length;
const daysWith = (since) => Object.entries(S().days).filter(([d, x]) => d >= since && x.g > 0).length;
// kind: [title, how many can be asked for, what it means, short unit]
export const GOALS = {
  math: { name: 'Pass maths tests', n: [1, 2, 3], unit: (n) => (n === 1 ? 'maths test' : 'maths tests'), now: () => wins('M') },
  read: { name: 'Pass reading tests', n: [1, 2, 3], unit: (n) => (n === 1 ? 'reading test' : 'reading tests'), now: () => wins('R') },
  words: { name: 'Read words alone', n: [10, 25, 50, 75, 100], unit: () => 'words read alone', now: () => ownWords().length, whole: true },
  days: { name: 'Play on different days', n: [3, 5, 7, 10], unit: () => 'different days', now: (g) => daysWith(g.since) },
  games: { name: 'Finish games', n: [5, 10, 20, 30], unit: () => 'games', now: () => S().missions },
};
export const reward = (id) => REWARDS.find((r) => r.id === id) || REWARDS[REWARDS.length - 1];
export function setGoal(kind, n, pic, text) {
  const d = new Date(), since = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, g = { kind, n, pic, text: (text || '').trim().slice(0, 40), since, made: Date.now(), done: 0, seen: 0 };
  g.base = GOALS[kind].whole || kind === 'days' ? 0 : GOALS[kind].now(g); S().goal = g; store.save(); return g;
}
export function progress(g = S().goal) { if (!g) return null; const have = Math.max(0, Math.min(g.n, GOALS[g.kind].now(g) - (g.base || 0))); return { have, need: g.n, part: have / g.n, done: !!g.done || have >= g.n }; }
// called after every game: true just once, when the goal has been reached
export function reached() { const g = S().goal; if (!g || g.done || !progress(g).done) return false; g.done = Date.now(); store.save(); return true; }
export function given() { const g = S().goal; if (!g) return; S().goalsDone.unshift({ kind: g.kind, n: g.n, pic: g.pic, text: g.text, done: g.done || Date.now() }); S().goalsDone.length = Math.min(30, S().goalsDone.length); S().goal = null; store.save(); }
export const spoken = (g) => ['l_goal_is', 'l_g_' + g.kind, 0.25, 'l_prize_is', 'l_r_' + g.pic];
