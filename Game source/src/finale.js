// The end of every game: the letters he found join up into a word, he says it, and the Boom Crew goes wild.
import { say, sfx, haptic } from './core/audio.js';
import { wordUI, fx, picUrl } from './ui.js';
import { crew } from './heroes.js';
import { graphs, picOf, record, usedWord, wordPics, base } from './learn/brain.js';
import { P } from './learn/coach.js';
import { sayIt, speakMode, nimSpot, noteSaid } from './learn/speak.js';
import { store } from './core/store.js';
import { V, pick } from './core/engine.js';
import { lineUI, readAndPick, praiseLine } from './lines.js';

export function* wordShow(w, { made = false } = {}) {
  const g = graphs(w), pic = picOf(w); let tries = 0; crew.shade(0.55); crew.enter('nim', { ...nimSpot(), from: 'bottom', act: 'cheer' }); wordUI.open(g); sfx('whoosh'); yield 0.35;
  if (!made) { for (let i = 0; i < g.length; i++) { wordUI.pop(i); sfx('snap'); haptic('light'); yield 0.22; } yield* say('l_all_letters'); } else { for (let i = 0; i < g.length; i++) wordUI.pop(i); yield 0.2; }
  crew.get('nim').do('talk'); if (!made) yield* say('l_blend1');
  for (let i = 0; i < g.length; i++) { wordUI.lit(i); yield* say(P(g[i])); yield 0.22; } wordUI.lit(-1); wordUI.gap(0.35); yield 0.25; yield* say('l_blend2');
  for (let i = 0; i < g.length; i++) { wordUI.lit(i); yield* say(P(g[i])); } wordUI.lit(-1); yield 0.15;
  // he reads it: out loud if the microphone is on, otherwise by choosing the picture
  if (speakMode() === 'on') tries = yield* sayIt({ k: 'word', w }, { row: true });
  else { yield* say('l_which_pic'); const o = wordPics(w); let got = null; crew.get('nim').do('point'); crew.leave('nim'); wordUI.pics(o, (k) => { got = k; }); for (;;) { yield () => got !== null; const k = got; got = null; if (o[k].ok) { wordUI.right(k); sfx('yay'); break; } tries++; wordUI.wrong(k); sfx('bonk'); yield* say('l_oops2', ...o[k].say, 0.15); for (let i = 0; i < g.length; i++) { wordUI.lit(i); yield* say(P(g[i])); } wordUI.lit(-1); } yield 0.3; if (speakMode() === 'with') noteSaid({ k: 'word', w }, tries === 0); wordUI.picsOff(); }
  record('W:' + w, 'read', tries === 0, g.map((x) => 'L:' + base(x)), true); usedWord(w); (store.s.made ||= {})[w] = (store.s.made[w] || 0) + 1; store.save();
  // boom!
  crew.leave('nim', 'top', 0.25); wordUI.join(); yield 0.24; sfx('bigboom'); haptic('success'); wordUI.boom(picUrl(pic)); confettiRow(3); yield 0.3; yield* say('l_made', 0.05, 'w_' + w); yield* crewShow(w); wordUI.close(); crew.shade(0); return tries;
}
// from "First sentences" on, a game ends with a sentence made of the words he found
export function* lineShow(L, { made = false } = {}) {
  crew.shade(0.55); lineUI.open(L, { bricks: true, hold: !made }); sfx('whoosh'); yield 0.35; if (!made) { for (let i = 0; i < lineUI.w.length; i++) { lineUI.pop(i); sfx('snap'); haptic('light'); yield 0.24; } yield* say('l_all_words'); } lineUI.plain(); yield 0.15;
  const r = yield* readAndPick(L); yield 0.35; lineUI.noCards(); lineUI.show(L.pic); lineUI.mark(L.toks.map(() => true)); crew.shade(0.35); sfx('bigboom'); haptic('success'); confettiRow(3); yield 0.25; yield* say('y_' + L.id, 0.1, praiseLine()); yield* crewShow(); lineUI.close(); crew.shade(0); return r.miss;
}
// a game's ending, whichever it was hunting for
export const ending = (plan, o) => (plan.line ? lineShow(plan.line, o) : wordShow(plan.word, o));
const confettiRow = (n) => { for (let i = 0; i < n; i++) crew.confetti(V.w * ((i + 0.5) / n), V.h * 0.42); };

// all three heroes rush in and dance around the word
function* crewShow() {
  const p = V.w / V.h < 0.9, y = V.h - Math.max(V.sb * 0.6, 8), px = p ? Math.min(V.h * 0.27, V.w * 0.52) : V.h * (V.w / V.h > 1.5 ? 0.52 : 0.36), X = p ? [0.2, 0.52, 0.8] : [0.13, 0.31, 0.81];
  sfx('fanfare'); crew.enter('bix', { x: V.w * X[0], y, px: px * 0.92, from: 'roll', act: 'fist' }); sfx('whoosh'); yield 0.35; crew.enter('lug', { x: V.w * X[2], y, px: px * 1.12, from: 'top', act: 'power', dur: 0.4 }); yield 0.4; sfx('crash'); haptic('heavy'); yield 0.1; crew.enter('nim', { x: V.w * X[1], y: y - V.h * 0.02, px, from: 'fly', act: 'power' }); yield 0.45; confettiRow(4); sfx('star', 1);
  const who = pick(['bix', 'nim', 'lug']); yield* say('h' + who[0] + '_win'); for (const [h, a] of [['bix', 'dance'], ['nim', 'dance'], ['lug', 'dance']]) crew.get(h).do(a); confettiRow(3); sfx('yay'); yield 1.5; for (const h of ['bix', 'nim', 'lug']) crew.get(h).do('cheer'); confettiRow(4); sfx('star', 2); yield 0.95;
}
// on the results screen the crew stands on top of the score board
export function crewOnBoard(top, left, right) {
  if (V.w / V.h > 1.2) { const px = Math.min(V.h * 0.46, Math.max(left - V.sl, V.w - right - V.sr) * 1.12), l = Math.max(V.sl + px * 0.42, left * 0.42), r = Math.min(V.w - V.sr - px * 0.55, right + (V.w - right) * 0.55); crew.shade(0); crew.enter('bix', { x: l, y: V.h * 0.97, px, from: 'roll', act: 'hero' }); crew.enter('lug', { x: r, y: V.h * 0.97, px: px * 1.12, from: 'bottom', act: 'clap', delay: 0.2 }); crew.enter('nim', { x: l, y: V.h * 0.5, px: px * 0.9, from: 'fly', act: 'cheer', delay: 0.1 }); return; }
  const w = right - left, px = Math.min(top - V.st - V.h * 0.03, w * 0.62, V.h * 0.32); if (px < 60) return; crew.shade(0); crew.enter('bix', { x: left + w * 0.18, y: top + 2, px: px * 0.9, from: 'roll', act: 'hero' }); crew.enter('lug', { x: right - w * 0.19, y: top + 2, px: px * 1.04, from: 'top', act: 'clap', delay: 0.25 }); crew.enter('nim', { x: left + w * 0.5, y: top + 2, px: px * 0.98, from: 'fly', act: 'cheer', delay: 0.1 }); }
export { fx };
