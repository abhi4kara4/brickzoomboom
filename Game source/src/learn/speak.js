// "Your turn!" The child says a sound, number or word out loud. The game listens, helps, and only then moves on.
import { ear } from './ear.js';
import { say, voice, sfx, haptic, quiet } from '../core/audio.js';
import { talk } from '../ui.js';
import { crew, SHAPE } from '../heroes.js';
import { store } from '../core/store.js';
import { LETTERS, G2P, WORDS, CREW_LINES } from '../content.js';
import { V, pick } from '../core/engine.js';
import { box } from './brain.js';

// 'on' = listens.  'with' = no microphone, so the child joins in without being checked.  'off' = a grown-up turned speaking off.
export const speakMode = () => (store.s.speak === 'off' ? 'off' : ear.ready ? 'on' : 'with');
const HEARD = ['l_heard1', 'l_heard2', 'l_heard3', 'l_heard4', 'l_heard5']; let lastH = '';
const heard = () => { let h; do h = pick(HEARD); while (h === lastH); lastH = h; return h; };

// where Nim stands while she listens
export const nimSpot = () => { const a = V.w / V.h; return a < 0.8 ? { x: V.w * 0.5, y: V.h * 0.795, px: Math.min(V.h * 0.36, V.w * 0.82) } : a < 1.15 ? { x: V.w * 0.5, y: V.h * 0.8, px: V.h * 0.38 } : { x: V.w * 0.27 + V.sl * 0.5, y: V.h * 1.0, px: V.h * 0.82 }; };
export function noteSaid(v, ok) { const k = v.k === 'sound' ? 'L:' + v.g : v.k === 'num' ? 'N:' + v.n : 'W:' + v.w, s = (store.s.said ||= {}), r = (s[k] ||= { n: 0, c: 0 }); r.n++; if (ok) r.c++; store.today().say = (store.today().say || 0) + 1; }

/* v: { k:'sound', g } | { k:'num', n } | { k:'word', w }
   Returns how many extra tries it took. Always ends: after three real tries the game models it once more and moves on. */
export function* sayIt(v, { why = null, row = false } = {}) {
  const mode = speakMode(); if (mode === 'off') return 0; const nim = () => crew.get('nim');
  const key = v.k === 'sound' ? G2P[v.g] : null, model = v.k === 'sound' ? ['ph_' + key] : v.k === 'num' ? ['n_' + v.n] : ['w_' + v.w], kw = v.k === 'sound' ? ['k_' + v.g] : [], tip = key ? ['t_' + key] : [];
  if (mode === 'with' && v.k === 'num') return 0;
  crew.shade(0.5); if (!crew.has('nim')) { crew.enter('nim', { ...nimSpot(), from: 'bottom', act: 'talk' }); sfx('whoosh'); } else crew.move('nim', nimSpot().x, nimSpot().y, nimSpot().px, 0.4, 'talk');
  if (!row) talk.open(v.k === 'sound' ? { text: v.g, pic: LETTERS[v.g]?.[2] } : v.k === 'num' ? { text: String(v.n), num: true } : { text: v.w, word: true }); else talk.open(null); talk.mode('hear');
  const shape = () => { nim().shape = key ? SHAPE[key] : null; };
  yield 0.3; if (why) yield* say(why, 0.1);

  if (mode === 'with') { // no microphone: join in together
    if (v.k === 'sound') yield* say('l_with_me', 0.15, ...model); else yield* say('l_with_me'); talk.mode('with'); shape(); nim().do('listen'); yield v.k === 'word' ? 2 : 1.7; nim().shape = null; yield* say(...model, 0.15, ...kw); nim().do('cheer', 0.9); yield 0.35; yield* done(row); return 0; }

  // A new sound is shown first. One he knows better he has to remember by himself.
  const fresh = v.k === 'sound' && box('L:' + v.g) < 3; if (v.k === 'sound') yield* say(...(fresh ? ['l_your_turn', 0.05, ...model] : ['l_what_sound'])); else yield* say(v.k === 'num' ? 'l_say_num' : 'l_say_word');
  let tries = 0, silent = 0;
  for (;;) {
    // --- listen
    nim().do('listen'); if (fresh || tries) shape(); yield 0.12; quiet(true); yield 0.1; sfx('ding'); haptic('light'); yield 0.46; talk.mode('say'); ear.begin(v);
    let r = null; while (!(r = ear.result())) { talk.level(ear.level); nim().level = ear.level; yield; } ear.end(); quiet(false); nim().level = 0; nim().shape = null;
    // --- answer
    if (r.type === 'ok' || r.type === 'near') { talk.mode('ok'); sfx('yay'); haptic('success'); nim().do('power', 0.8); noteSaid(v, r.type === 'ok'); yield 0.3; if (r.type === 'near') yield* say('l_good_say', 0.1, ...model); else yield* say(tries || Math.random() < 0.6 ? heard() : 'hn_y' + (1 + ((Math.random() * 4) | 0))); yield* done(row); return tries; }
    talk.mode('hear'); nim().do('talk'); sfx('pop');
    if (r.type === 'quiet') { silent++; if (silent >= 3) { yield* say('l_with_me', 0.1, ...model); yield 1.2; noteSaid(v, false); yield* done(row); return 3; } yield* say('l_louder', 0.1, ...(silent > 1 || fresh || tries ? model : [])); continue; }
    tries++; if (tries >= 3) { yield* say('l_good_try', 0.15, ...model, 0.2, ...kw); noteSaid(v, false); nim().do('clap', 1); yield* done(row); return tries; }
    if (r.type === 'name') yield* say('l_its_name', 0.1, ...model, 0.3, ...model);
    else if (r.type === 'other' && r.heard) yield* say('l_i_heard', 0.05, r.heard, 0.3, v.k === 'sound' ? 'l_this_says' : 'l_this_is', 0.05, ...model, 0.25, ...(tries > 1 ? tip : kw));
    else yield* say('l_so_close', 0.05, ...model, 0.25, ...(tries > 1 ? tip : kw));
    yield 0.1;
  }
}
function* done(row) { yield 0.12; talk.close(); if (!row) { crew.leave('nim'); crew.shade(0); yield 0.18; } }

// ---- a hero pops up to celebrate --------------------------------------------------------------------------------
let lastC = ''; const MOVES = ['cheer', 'fist', 'spin', 'dance', 'clap'];
export function cameo(who = null, { act = pick(MOVES), hold = 1.25 } = {}) {
  if (!who) { do who = pick(['bix', 'nim', 'lug']); while (who === lastC); } lastC = who; const a = V.w / V.h, side = Math.random() < 0.5, px = a < 0.8 ? Math.min(V.h * 0.23, V.w * 0.46) : a < 1.4 ? V.h * 0.27 : V.h * 0.46, m = px * (who === 'lug' ? 0.5 : 0.38);
  crew.enter(who, { x: side ? m + V.sl : V.w - m - V.sr, y: V.h - Math.max(V.sb * 0.4, 4), px, from: who === 'bix' && side ? 'roll' : 'bottom', act, dur: 0.32 }); crew.later(who, hold); return who;
}
export const heroLine = (who) => 'h' + who[0] + '_' + pick(['y1', 'y2', 'y3', 'y4']);
export { voice, WORDS, CREW_LINES };
