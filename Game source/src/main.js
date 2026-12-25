// Brick Zoom Boom: starts everything, moves between screens, and hands out rewards.
import { V, initEngine, resize, renderer, watchSpeed, THREE } from './core/engine.js';
import { voice, unlockAudio, suspendAudio, music, sfx, sfxLog, haptic, engine, quiet, saveRec, dropRec } from './core/audio.js';
import { store } from './core/store.js';
import { G2P, WORDS, LETTERS, TIPS } from './content.js';
import { screens, wipe, hud, GAMES } from './ui.js';
import * as brain from './learn/brain.js';
import { reached, progress, reward, spoken, setGoal, given } from './goals.js';
import { CARS, CAR_ORDER, PAINTS, makeCar } from './models.js';
import { Race, tracks } from './scenes/race.js';
import { Blast } from './scenes/blast.js';
import { Build } from './scenes/build.js';
import { Smash } from './scenes/smash.js';
import { Train } from './scenes/train.js';
import { Story } from './scenes/story.js';
import { Home, Gallery } from './scenes/home.js';
import { crew } from './heroes.js';
import { build, C, mats } from './core/bricks.js';
import { ear } from './learn/ear.js';
import { crewOnBoard } from './finale.js';
import { this_, lineUI } from './lines.js';
import { card } from './cards.js';
import * as content from './content.js';

const { maybeLevelUp, plan, Q, record, introduce, levelProgress, voiceOf, usedWord, ready, gameOpen, passTest, failTest, examMode, ownWords, trophies } = brain, PLAY = ['race', 'blast', 'build', 'fly', 'smash', 'train', 'story'], MILES = [10, 25, 50, 75, 100, 150];

const app = {
  g2p: G2P, stage: null, res: [], play: 0, session: 0, mode: 'home', busy: false,
  set(make, after) { if (this.busy) return; this.busy = true; voice.stop(); wipe(() => { screens.clear(); crew.clear(); quiet(false); this.stage?.dispose(); this.stage = make(); this.busy = false; after?.(); }); },
  home() { store.save(); ear.close(); this.mode = 'home'; this.set(() => new Home(this), () => { screens.home((m) => this.go(m)); this.hello(); }); },
  // a greeting, then the one thing that matters most right now
  hello() {
    const s = store.s, g = s.goal, t = ['read', 'math'].find(ready), first = !this.greeted; this.greeted = true; const hi = first ? ['l_title', 0.25, 'l_crew_here', 0.1] : [];
    if (g && !g.seen) { g.seen = 1; store.save(); voice.say(...hi, 'l_goal_new', 0.2, ...spoken(g)); } else if (t && this.told !== t + s.missions) { this.told = t + s.missions; voice.say(...hi, 'l_test_ready'); } else if (first) voice.say(...hi, 'l_hello');
  },
  map() { this.mode = 'map'; crew.clear(); screens.map({ act: (m) => this.go(m), home: () => this.home(), talk: (sub, lv, cl) => voice.say('l_l' + (sub === 'read' ? 'r' : 'm') + lv, ...(cl.contains('now') ? [0.15, 'l_next_test'] : [])) }); voice.say('l_map'); },
  go(m) {
    if (this.busy) return; if (m === 'grown') { screens.gate(() => screens.adult(() => { this.mode = 'home'; this.stage.dispose(); this.stage = new Home(this); screens.home((x) => this.go(x)); this.hello(); }), null); return; }
    if (m === 'goal') { const g = store.s.goal; if (g) voice.say(...(progress(g).done ? ['l_goal_done'] : [...spoken(g), 0.2, 'l_goal_go'])); return; } if (m === 'map') { this.map(); return; } if (m.startsWith('test-')) { this.start('test', m.slice(5)); return; }
    if (m === 'garage') { this.mode = m; this.set(() => new Gallery(this, 'cars')); return; } if (m === 'models') { this.mode = m; this.set(() => new Gallery(this, 'models')); return; } if (!gameOpen(m)) { sfx('bonk'); voice.say(m === 'story' ? 'l_locked_story' : 'l_locked_game'); return; } this.start(m);
  },
  start(m, sub = null) {
    if (store.s.speak == null && !this.asked && ear.state !== 'none') { this.askMic(() => this.start(m, sub)); return; } if (store.s.speak === 'on') ear.open(); // opens straight from this tap, as iPhones require
    this.mode = m === 'test' ? 'race' : m; this.sub = sub; this.res = []; const s = store.s; s.firstRun = false;
    const make = { race: () => { const L = tracks(trophies()); return new Race(this, L[s.next.race % L.length]); }, fly: () => new Race(this, 'sky', { fly: true }), blast: () => new Blast(this, s.next.blast), build: () => new Build(this), smash: () => new Smash(this, s.next.smash), train: () => new Train(this, s.next.train), story: () => new Story(this), test: () => (examMode(sub) === 'story' ? new Story(this, { exam: true }) : new Race(this, 'arena', { exam: sub })) }[m]; this.set(make, null); },
  // Speaking needs the microphone, so the first time a grown-up is asked. 'on' is saved before asking, because some browsers reload the page after a yes.
  askMic(then) {
    this.asked = true; voice.say('l_mic_ask');
    screens.micAsk({ no: () => { store.s.speak = 'with'; store.save(); voice.stop(); then(); }, yes: async (ui) => { ui.busy(); store.s.speak = 'on'; store.save(); const ok = await ear.open(); if (ok) { voice.stop(); ui.done(); voice.say('l_mic_ok'); setTimeout(then, window.__TEST ? 0 : 1500); } else { ui.fail(ear.why()); } } });
  },
  tally(tries) { this.res.push(tries ? 1 : 0); },
  // the next game to suggest: one that is open and has been played least
  next(mode) { const o = PLAY.filter((m) => gameOpen(m) && m !== mode), c = store.s.count, low = Math.min(...o.map((m) => c[m] || 0)); return o.find((m) => (c[m] || 0) === low); },
  finish(mode, { coins = 0, model = null } = {}) {
    const s = store.s, ok = this.res.filter((x) => !x).length / Math.max(1, this.res.length), stars = ok >= 0.7 ? 3 : 2, before = s.gold; s.gold++; s.stars += stars; s.missions++; s.count[mode] = (s.count[mode] || 0) + 1; s.next[mode] = (s.next[mode] || 0) + 1; const c0 = s.coins; s.coins += coins; const paint = PAINTS.some((p) => p.at > c0 && p.at <= s.coins); this.clock(); const up = maybeLevelUp(), nw = this.newCar(before), w = ownWords().length, mile = MILES.filter((x) => x > (s.wordsAt || 0) && x <= w).pop(); if (mile) s.wordsAt = mile; const hit = reached(); store.save(); this.last = { stars, coins, up, nw, model, mile, hit };
    const show = () => { if (this.tired()) return; this.mode = 'results'; crew.clear(); const tests = ['read', 'math'].filter(ready), nx = () => { const p = document.querySelector('#res .panel'); if (p) crewOnBoard(p.offsetTop, p.offsetLeft, p.offsetLeft + p.offsetWidth); }; setTimeout(() => { if (this.mode === 'results') nx(); }, window.__TEST ? 0 : 450); screens.results({ stars, coins, paint, tests, act: (a) => (a === 'home' ? this.home() : a.startsWith('test-') ? this.start('test', a.slice(5)) : this.start(a === 'again' ? mode : this.next(mode))) }); voice.say(stars === 3 ? 'l_stars3' : 'l_all_done', 0.1, ...(up.length ? ['l_level_up', 0.1] : []), ...(mile ? ['l_w' + mile, 0.1] : ['l_gold']), ...(paint ? [0.15, 'l_new_paint'] : []), ...(tests.length ? [0.2, 'l_test_ready'] : [])); };
    const gift = up.find((u) => u.prize), after = () => (nw ? this.reveal(nw) : show()), then = () => (gift ? this.prize(gift.prize, after) : after()); if (hit) this.goalCard(then); else then();
  },
  clock() { const d = store.today(); d.min += this.play / 60; d.g = (d.g || 0) + 1; this.play = 0; },
  tired() { const s = store.s; if (!s.breakMin || this.session / 60 < s.breakMin) return false; this.rest(); return true; },
  newCar(before) { const n = CAR_ORDER.filter((c) => CARS[c].need > before && CARS[c].need <= store.s.gold).pop(); if (n) { store.s.car = n; } return n; },
  reveal(car) { this.mode = 'garage'; this.set(() => new Gallery(this, 'cars', car, true)); },
  // the grown-up's goal has been reached
  goalCard(then) { const g = store.s.goal; crew.clear(); hud.close(); sfx('fanfare'); haptic('success'); voice.say('l_goal_done', 0.2, 'l_prize_is', 'l_r_' + g.pic); screens.prize({ pic: reward(g.pic).pic, title: g.text || reward(g.pic).name, lines: 'Show this to your <span style="white-space:nowrap">grown-up!</span>', ticket: true, done: then }); this.cheer(); },
  cheer() { setTimeout(() => { const p = document.querySelector('#prize .panel'); if (p) crewOnBoard(p.offsetTop, p.offsetLeft, p.offsetLeft + p.offsetWidth); }, window.__TEST ? 0 : 450); },
  // something new was won with a trophy
  prize(p, then) { if (p.car) { store.s.car = p.car; store.save(); this.reveal(p.car); return; } const g = GAMES[p.game]; sfx('unlock'); haptic('success'); voice.say('l_new_game', 0.1, { fly: 'l_fly', smash: 'l_smash_g', train: 'l_train' }[p.game]); crew.clear(); screens.prize({ pic: g.pic, title: g.name, done: () => { crew.clear(); then ? then() : this.start(p.game); } }); this.cheer(); },
  // the end of a champion test
  tested(sub, right, total) {
    const s = store.s, need = total === 8 ? s.pass || 7 : Math.ceil(total * 0.75), ok = right >= need, before = s.gold; s.missions++; this.clock(); hud.close(); crew.clear(); this.mode = 'results';
    if (!ok) { failTest(sub, right, total); store.save(); this.last = { test: sub, ok, right, total }; voice.say('l_test_close'); screens.prize({ pic: '1f4aa', stars: right, total, done: () => { crew.clear(); this.home(); } }); this.cheer(); return; }
    const r = passTest(sub, right, total); s.gold += 3; const nw = this.newCar(before), hit = reached(); store.save(); this.last = { test: sub, ok, right, total, nw, hit, ...r }; sfx('fanfare'); haptic('success'); const lv = sub === 'read' ? s.lvR : s.lvM;
    voice.say('l_test_pass', 0.1, 'l_trophy', ...(r.last ? [0.1, 'l_champ'] : [0.15, 'l_new_level', 0.05, 'l_l' + (sub === 'read' ? 'r' : 'm') + lv])); const go = () => { crew.clear(); if (this.tired()) return; if (r.prize) this.prize(r.prize); else if (nw) this.reveal(nw); else { this.home(); } };
    screens.prize({ pic: '1f3c6', title: r.last ? '' : (sub === 'read' ? content.READ_LEVELS : content.MATH_LEVELS)[lv - 1].name, stars: right, total, done: () => (hit ? this.goalCard(go) : go()) }); this.cheer();
  },
  rest() { this.mode = 'rest'; screens.clear(); hud.close(); this.session = 0; voice.say('l_break_'); screens.results({ stars: 3, act: () => screens.gate(() => this.home(), () => {}) }); },
};

// --- run ----------------------------------------------------------------------------------------
let last = 0, on = true, raf = 0; const TEST = !!window.__TEST;
// Only ever one drawing loop, even if iOS freezes the app between frames and wakes it later.
const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
function tick(dt) { voice.update(dt); app.stage?.tick(dt); crew.update(dt); if (PLAY.includes(app.mode)) { app.play += dt; app.session += dt; } }
function draw() { if (app.stage) renderer.render(app.stage.scene, app.stage.camera); crew.draw(renderer); }
function loop(t) { if (!on) return; raf = requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw > 0.5) return; tick(Math.min(0.05, Math.max(0.001, raw))); draw(); watchSpeed(raw); }
function boot() {
  const cv = document.getElementById('c'); initEngine(cv); music.want = 'home'; app.stage = new Home(app); let id = null;
  // A small child often rests a thumb on the screen, so the newest finger wins, unless the first one is dragging a brick.
  const letGo = () => { id = null; app.stage?.pointer('cancel', 0, 0); };
  const pt = (type) => (e) => {
    if (e.pointerType === 'mouse' && e.button > 0) return; if (type === 'down') { unlockAudio(); if (id !== null) { if (!e.isPrimary && app.stage?.dragging?.()) return; letGo(); } id = e.pointerId; } else if (e.pointerId !== id) return;
    if (type === 'cancel') { letGo(); return; } if (type === 'up') id = null; e.preventDefault(); if (!app.busy) app.stage?.pointer(type, e.clientX, e.clientY);
  };
  cv.addEventListener('pointerdown', pt('down')); window.addEventListener('pointermove', pt('move')); window.addEventListener('pointerup', pt('up')); window.addEventListener('pointercancel', pt('cancel')); for (const n of ['touchend', 'click', 'keydown']) window.addEventListener(n, unlockAudio, { capture: true, passive: true }); document.addEventListener('touchstart', () => {}, { passive: true }); for (const n of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false }); document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('#adult,#map .col')) e.preventDefault(); }, { passive: false });
  let rz; const re = () => { resize(); app.stage?.layout(); crew.layout(); if (TEST) draw(); }; window.addEventListener('resize', () => { re(); clearTimeout(rz); rz = setTimeout(re, 250); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); ear.pause(true); on = false; suspendAudio(true); store.save(); } else { suspendAudio(false); ear.pause(false); if (!on && !TEST) { on = true; run(); } } }); window.addEventListener('pagehide', () => store.save());
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); on = false; store.save(); }); cv.addEventListener('webglcontextrestored', () => location.reload());
  window.__bzbPause = (p) => { ear.pause(p); if (p) { letGo(); on = false; suspendAudio(true); store.save(); } else { suspendAudio(false); if (!on) { on = true; run(); } } };
  screens.start(() => { screens.home((m) => app.go(m)); app.hello(); }); if (!TEST) run(); else draw(); document.getElementById('boot')?.remove(); window.__ready = true;
}
if (TEST) window.__bzb = { app, crew, ear, build, C, mats, hudShow: (h) => hud.show(h), V, store, voice, sfxLog, plan, Q, voiceOf, usedWord, letters: LETTERS, tips: TIPS, THREE, record, introduce, levelProgress, maybeLevelUp, words: WORDS, tick, draw, step(sec, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) tick(dt); }, renderer: () => renderer, screens, haptic, sfx, engine, resize, saveRec, dropRec, brain, content, makeCar, CARS, CAR_ORDER, goals: { setGoal, given, progress, reached }, lines: { this_, lineUI, card } };
if (document.fonts?.load) document.fonts.load('600 20px Fredoka').then(boot, boot); else boot();
