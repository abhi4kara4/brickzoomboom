// Reading whole sentences: the words found in a game join up, he reads them out loud (or picks the picture that fits),
// and every word he managed by himself is counted.
import { say, voice, sfx, haptic, quiet, clipLen } from './core/audio.js';
import { el, on, talk } from './ui.js';
import { crew } from './heroes.js';
import { ear } from './learn/ear.js';
import { speakMode, nimSpot } from './learn/speak.js';
import { record, readWord, usedLine } from './learn/brain.js';
import { store } from './core/store.js';
import { V, shuffle, pick } from './core/engine.js';
import { card } from './cards.js';

const $ = (id) => document.getElementById(id), COL = ['#e8252f', '#ff8416', '#1a69e6', '#8a42dc', '#27a844', '#ff4f9a'];
// the sentence on its card, with pictures to choose from underneath
export const lineUI = {
  open(L, { bricks = false, hold = false } = {}) {
    this.close(); const w = L.text.split(' '), n = L.text.length; this.L = L; this.helped = new Set(); this.b0 = bricks;
    const d = el(`<div id="line" class="${n <= 14 ? 'xl' : n <= 24 ? 'lg' : n <= 38 ? 'md' : 'sm'} ${bricks ? 'bricks' : ''}"><div class="lcard brick">${w.map((t, i) => `<button class="w ${bricks ? 'brick' : ''} ${hold ? 'hid' : ''}" data-i="${i}" style="--c:${COL[i % COL.length]}">${t}</button>`).join('')}</div><div class="cards"></div></div>`);
    $('ui').appendChild(d); this.n = d; this.w = [...d.querySelectorAll('.w')]; this.w.forEach((b, i) => on(b, () => this.tap(i))); this.fit();
  },
  // small screens and long sentences: shrink everything on this card together until it fits
  fit() { const n = this.n; if (!n) return; const U = Math.min(11, Math.max(5.6, Math.min(V.w, V.h) * 0.0172)), end = V.h - Math.max(V.sb * 0.6, 6), low = () => Math.max(...[...n.querySelectorAll('.lcard,.cards button,.bigp')].map((e) => e.offsetTop + e.offsetHeight)); n.style.removeProperty('--u'); for (let k = 1; k > 0.5 && low() > end; k -= 0.03) n.style.setProperty('--u', (U * k).toFixed(2) + 'px'); },
  can: false, // may he tap a word to hear it?
  tap(i) { if (!this.can) return; this.helped.add(i); this.lit(i); this.onTap?.(); voice.say('w_' + this.L.toks[i]); setTimeout(() => this.lit(-1), 700); },
  pop(i) { this.w?.[i]?.classList.remove('hid'); }, lit(i) { this.w?.forEach((b, k) => b.classList.toggle('lit', k === i)); }, mark(got) { this.w?.forEach((b, k) => { if (got[k]) b.classList.add('ok'); }); }, unmark() { this.w?.forEach((b) => b.classList.remove('ok', 'lit')); },
  plain() { this.n?.classList.remove('bricks'); this.w?.forEach((b) => b.classList.remove('brick')); },
  cards(list, f) { const c = this.n?.querySelector('.cards'); if (!c) return; c.innerHTML = ''; this.n.classList.add('pick'); list.forEach((o, i) => { const b = el(`<button class="brick" aria-label="Picture ${i + 1}">${card(o.pic)}</button>`); b.style.animationDelay = i * 0.08 + 's'; c.appendChild(b); on(b, () => { if (!b.classList.contains('no')) f(i); }); }); this.fit(); },
  card(i) { return this.n?.querySelectorAll('.cards button')[i]; }, wrong(i) { this.card(i)?.classList.add('no'); }, right(i) { this.n?.classList.add('won'); this.card(i)?.classList.add('yes'); }, glow(i) { this.card(i)?.classList.add('glow'); }, noCards() { this.n?.classList.remove('pick', 'won'); const c = this.n?.querySelector('.cards'); if (c) c.innerHTML = ''; },
  // one big picture of what the sentence says
  show(pic) { const c = this.n?.querySelector('.cards'); if (!c) return; this.n.classList.add('pick', 'solo'); c.innerHTML = `<div class="brick bigp">${card(pic)}</div>`; this.fit(); },
  close() { this.n?.remove(); $('line')?.remove(); this.n = this.w = null; this.can = false; this.onTap = null; },
};
window.addEventListener('resize', () => setTimeout(() => lineUI.fit(), 60));
// the whole sentence, read by the game, with each word lighting up as it is said
export function* readAloud(L) {
  const id = 'y_' + L.id, d = clipLen(id) || 0.4 * L.toks.length, k = L.toks.map((t) => t.length + 1.6), all = k.reduce((a, b) => a + b, 0); let done = false, t = 0; const tk = voice.say(id); yield () => tk.done || voice.cur?.id === id;
  const t0 = performance.now(); let at = -1; while (!tk.done && !done) { t = window.__TEST ? t + 1 / 30 : (performance.now() - t0) / 1000; let a = 0, i = 0; const p = (t / d) * all; while (i < k.length - 1 && a + k[i] < p) a += k[i++]; if (i !== at) { at = i; lineUI.lit(i); } yield; } lineUI.lit(-1);
}
const nimIn = (act = 'talk') => { const s = nimSpot(), a = V.w / V.h, p = a < 1.15 ? { ...s, y: V.h * 0.86, px: s.px * 0.84 } : (() => { const px = Math.min(V.h * 0.58, V.w * 0.27); return { ...s, x: V.sl + px * 0.43, px }; })(); if (crew.has('nim')) crew.move('nim', p.x, p.y, p.px, 0.35, act); else { crew.enter('nim', { ...p, from: 'bottom', act }); sfx('whoosh'); } };
/* He reads the sentence into the microphone. Words turn green as they are heard. Returns { tries, got } */
export function* hearLine(L, { ask = 'l_read_line', test = false } = {}) {
  const nim = () => crew.get('nim'), n = L.toks.length; let tries = 0, still = 0, got = L.toks.map(() => false); crew.shade(0.5); nimIn(); talk.open(null); talk.mode('hear'); lineUI.can = !test; yield 0.25; yield* say(ask); if (!test && (store.s.count.lines || 0) < 3) yield* say('l_tap_word');
  for (;;) {
    nim().do('listen'); quiet(true); yield 0.1; sfx('ding'); haptic('light'); yield 0.46; talk.mode('say'); const v = { k: 'line', w: L.toks }; ear.begin(v); let again = false; lineUI.onTap = () => { again = true; };
    let r = null; while (!(r = ear.result()) && !again) { talk.level(ear.level); nim().level = ear.level; if (ear.got) lineUI.mark(ear.got); yield; } ear.end(); quiet(false); nim().level = 0; lineUI.onTap = null;
    if (again) { talk.mode('hear'); yield 0.2; yield () => !voice.busy; yield 0.2; continue; } // he tapped a word to hear it: start listening afresh
    if (r.got) got = got.map((g, i) => g || r.got[i]);
    if (r.type === 'ok' || r.type === 'near') { lineUI.mark(L.toks.map(() => true)); talk.mode('ok'); sfx('yay'); haptic('success'); nim().do('power', 0.8); if (!window.__EAR || !r.got) got = L.toks.map(() => true); yield 0.35; break; }
    talk.mode('hear'); nim().do('talk'); sfx('pop');
    if (r.type === 'quiet') { still++; if (still >= 3) { tries = 3; break; } yield* say('l_louder'); if (still > 1 && !test) yield* say('l_tap_word'); continue; }
    tries++; if (test || tries >= 2) break; const miss = L.toks.map((t, i) => [t, i]).filter(([, i]) => !got[i]).slice(0, 2); lineUI.unmark(); lineUI.mark(got); for (const [t, i] of miss) { lineUI.helped.add(i); lineUI.lit(i); yield* say('l_this_word', 'w_' + t); lineUI.lit(-1); yield 0.15; } yield* say('l_try_again');
  }
  lineUI.can = false; if (tries >= 2) { lineUI.unmark(); yield* say('l_it_all'); yield* readAloud(L); } talk.close(); return { tries, got: got.map((g, i) => (g || (n > 0 && tries < 2 && !lineUI.helped.has(i))) && !lineUI.helped.has(i)) };
}
/* Which picture fits? Returns how many wrong ones he tapped. */
export function* pickCard(L, { test = false, ask = 'l_tap_card' } = {}) {
  const o = shuffle([{ pic: L.pic, ok: true }, ...L.alt.map((pic) => ({ pic }))]); let hit = null, miss = 0; lineUI.can = !test; lineUI.cards(o, (k) => { hit = k; }); this_.o = o; this_.pick = (k) => { hit = k; }; const tk = voice.say(ask); let idle = 0; yield 0.3; void tk;
  for (;;) {
    yield () => hit !== null || ((idle += 1 / 60) > 11 && !voice.busy); if (hit === null) { idle = 0; if (!test) yield* say('l_tap_word'); else yield* say(ask); continue; } const k = hit; hit = null; idle = 0; voice.stop();
    if (o[k].ok) { lineUI.right(k); sfx('yay'); haptic('success'); break; } miss++; lineUI.wrong(k); sfx('bonk'); haptic('light');
    if (test) { const r = o.findIndex((x) => x.ok); lineUI.glow(r); yield* say('l_test_right'); yield* readAloud(L); break; }
    yield* say('l_try_again'); if (miss >= 2) { yield* say('l_it_all'); yield* readAloud(L); lineUI.glow(o.findIndex((x) => x.ok)); }
  }
  lineUI.can = false; this_.o = null; return miss;
}
export const this_ = { o: null, pick: null }; // lets the test robot see the choices
/* Read, then choose. Returns { miss } and notes down which words he read alone. */
export function* readAndPick(L, { test = false } = {}) {
  const live = speakMode() === 'on'; let r = null; if (live) { r = yield* hearLine(L, { test }); crew.leave('nim'); crew.shade(0); } else { lineUI.can = !test; yield* say('l_read_self'); if (!test && (store.s.count.lines || 0) < 3) yield* say('l_tap_word'); }
  const miss = yield* pickCard(L, { test }), first = miss === 0 && (!r || r.tries < 2); store.s.count.lines = (store.s.count.lines || 0) + 1; record('Y:' + L.id, 'read', first); if (!test) usedLine(L.id);
  const ok = r ? r.got : L.toks.map((_, i) => miss === 0 && !lineUI.helped.has(i)); L.toks.forEach((t, i) => { if (ok[i]) readWord(t); }); return { miss: first ? 0 : Math.max(1, miss), wrong: miss };
}
export const praiseLine = () => pick(['l_read1', 'l_read2', 'l_read3']);
