// How the game talks a child through a question: asking, sounding out, counting aloud, helping after a miss.
import { say, voice, sfx } from '../core/audio.js';
import { hud } from '../ui.js';
import { G2P, PRAISE } from '../content.js';
import { pick } from '../core/engine.js';
import { cameo, heroLine } from './speak.js';

const P = (g) => 'ph_' + G2P[g];
export function* soundOut(g, gap = 0.12, keep = false) { for (let i = 0; i < g.length; i++) { hud.lit(i, keep); yield* say(P(g[i])); yield gap; } if (!keep) hud.unlit(); }
export function* countAloud(from, to) { for (let i = from; i <= to; i++) { hud.lit(i - 1, true); sfx('count', i); yield* say('c_' + i); yield 0.04; } }
export function* ask(q, short = false) {
  hud.talk(true);
  if (q.kind === 'blend') { if (!short) yield* say('l_put_together', 0.15); yield* soundOut(q.hud.g, 0.2); }
  else if (q.kind === 'read' && short) yield* soundOut(q.hud.g, 0.16);
  else yield* say(...(short ? q.again : q.prompt));
  hud.talk(false);
}
let lastP = '';
export const praise = () => { let p; do p = pick(PRAISE); while (p === lastP); lastP = p; return 'l_' + p; };
// spoke = he has just said the answer out loud himself, so only whole sums are repeated
export function* cheer(q, tries, spoke = false) {
  if (spoke) { if (['add', 'sub', 'teen', 'plus1', 'minus1', 'tens', 'times', 'share'].includes(q.kind)) yield* say(...q.right); }
  else if (q.kind === 'blend' || q.kind === 'hear') { hud.show({ t: 'word', g: q.hud.g || q.gs || [q.right.at(-1).slice(2)] }); yield* say(...q.right); }
  else if (q.kind === 'read') { hud.show(q.hud); yield* say(...q.right); }
  else if (q.right.length) yield* say(...q.right);
  yield* yay(tries, spoke);
}
// praise, often from one of the heroes
export function* yay(tries, spoke = false) { const who = Math.random() < 0.62 ? cameo(spoke ? pick(['bix', 'lug']) : null) : null; yield* say(0.06, tries > 0 ? 'l_kept' : who && Math.random() < 0.75 ? heroLine(who) : praise()); }
// ---- bigger sums, worked out in small steps he already knows -------------------------------------------------------
const N = (n) => 'n_' + n;
function* upBy(from, n) { yield* say(N(from), 0.1); for (let i = 1; i <= n; i++) { sfx('count', i); yield* say((from + i <= 20 ? 'c_' : 'n_') + (from + i)); yield 0.03; } }
function* downBy(from, n) { yield* say(N(from), 0.1); for (let i = 1; i <= n; i++) { sfx('count', i); yield* say((from - i <= 20 ? 'c_' : 'n_') + (from - i)); yield 0.03; } }
export function* work(q) {
  const v = q.key.slice(2);
  if (q.kind === 'add' || q.kind === 'teen') {
    const [a, b] = q.kind === 'teen' ? [10, +v - 10] : v.split('+').map(Number), hi = Math.max(a, b), lo = Math.min(a, b);
    if (a + b <= 20 || lo <= 5) { yield* say('l_count_with'); yield* upBy(hi, lo); return; }
    const ta = a - (a % 10), tb = b - (b % 10), oa = a % 10, ob = b % 10; if (ta && tb) yield* say(N(ta), 'l_plus', N(tb), 'l_makes', N(ta + tb), 0.3); if (oa && ob) yield* say(N(oa), 'l_plus', N(ob), 'l_makes', N(oa + ob), 0.3); if ((ta || tb) && (oa || ob)) yield* say(N(ta + tb), 'l_plus', N(oa + ob), 'l_makes', N(a + b)); return;
  }
  if (q.kind === 'sub') {
    const [a, b] = v.split('-').map(Number); if (b <= 10 && b % 10) { yield* say('l_count_with'); yield* downBy(a, b); return; } const tb = b - (b % 10), ob = b % 10;
    yield* say(N(a), 'l_take_away', N(tb), 'l_leaves', N(a - tb), 0.3); if (ob) yield* say(N(a - tb), 'l_take_away', N(ob), 'l_leaves', N(a - b)); return;
  }
  if (q.kind === 'skip') { const [k, n] = v.split('-').map(Number); yield* say('l_by_' + k, 0.1); for (let i = 1; i <= n; i++) { sfx('count', Math.min(i, 10)); yield* say(N(i * k)); yield 0.05; } return; }
  if (q.kind === 'times') { yield* say('l_groups_say'); for (let i = 1; i <= q.a; i++) { hud.lit(i - 1, true); sfx('count', Math.min(i, 10)); yield* say(N(i * q.b)); yield 0.05; } yield 0.2; hud.unlit(); return; }
  if (q.kind === 'share') { yield* say(N(q.r), 'l_groups_of', N(q.k), 'l_makes', N(q.t)); return; }
  if (q.kind === 'tens') { const n = +v, a = n - (n % 10); hud.unlit(); yield* say('l_count_with'); for (let i = 10; i <= a; i += 10) { hud.lit(i / 10 - 1, true); sfx('count', i / 10); yield* say(N(i)); yield 0.05; } if (n % 10) yield* say('l_and_w', N(n % 10)); hud.unlit(); return; }
  yield* say(...q.again);
}
const HARD = ['add', 'sub', 'teen', 'skip', 'times', 'share', 'tens'];
// After a miss: name what was picked, then teach. Never a buzzer, never "wrong".
export function* help(q, opt, tries) {
  hud.talk(true); const named = q.subject === 'math' || q.kind === 'blend' || q.kind === 'read' ? 'l_oops2' : 'l_oops'; yield* say(named, ...opt.say);
  yield 0.15;
  if (q.countTo && q.countTo <= 10 && ['dots', 'eq'].includes(q.hud.t)) { hud.unlit(); yield* say('l_count_with'); yield* countAloud(1, q.countTo); yield 0.3; }
  else if (['next', 'missing'].includes(q.kind)) { const n = +q.key.slice(2); yield* say('l_count_with', ...Array.from({ length: Math.min(n, 9) }, (_, i) => 'c_' + (i + 1)).slice(0, -1), 0.5); }
  else if (HARD.includes(q.kind)) { yield* work(q); if (tries < 2) yield* say(0.15, ...q.again); }
  else if (q.kind === 'blend' || q.kind === 'read') { yield* say('l_sound_out'); yield* soundOut(q.hud.g, 0.12); }
  else yield* say(tries > 1 ? 'l_listen' : 'l_try_again', ...q.again);
  if (tries >= 2) yield* say('l_this_one'); hud.talk(false);
}
export { P, voice };
