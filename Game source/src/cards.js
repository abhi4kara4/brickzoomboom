// Little moving pictures for sentences, put together from the picture set:  "cat on bed"  "duck swim"  "moon+star"  "nim has bell"
import { WORDS } from './content.js';

const HERO = ['bix', 'nim', 'lug'], MORE = { wind: '1f32c', man: '1f468' }, all = () => window.__PICS || {};
const src = (w) => all()[HERO.includes(w) ? w : MORE[w] || WORDS[w]?.[2]] || '';
const many = (names) => names.split('+').map((w) => `<img alt="" src="${src(w)}">`).join(''), box = (names, cls) => `<div class="sp ${cls} k${names.split('+').length}">${many(names)}</div>`, ico = (c, cls) => `<div class="sp ${cls}"><img alt="" src="${all()[c] || ''}"></div>`;
const MOOD = { sad: '1f622', mad: '1f620', glad: '1f604' };
export function card(d) {
  const [who, b, what] = d.split(' '); let H = '', cls = '';
  if (!b) H = box(who, 'one');
  else if (!what) { cls = 'act-' + b; H = box(who, 'one a-' + b); if (MOOD[b]) H += `<div class="sp bub">${ico(MOOD[b], 'in')}</div>`; else if (b === 'nap') H += ico('1f4a4', 'zz'); else if (b === 'sing') H += ico('1f3b5', 'nt n1') + ico('1f3b5', 'nt n2'); else if (b === 'run') H += ico('1f4a8', 'puff'); else if (b === 'dig') H = '<div class="sp dirt"></div>' + H + '<div class="sp crumbs"><i></i><i></i><i></i></div>'; else if (b === 'swim') H += '<div class="sp water"></div>'; else if (b === 'sit') H = '<div class="sp mat"></div>' + H; else if (b === 'up' || b === 'down') H += `<div class="sp arrow ${b}"></div>`; }
  else { cls = 'rel-' + b + ' at-' + what; H = b === 'in' ? box(who, 'w') + box(what, 'x') : box(what, 'x') + box(who, 'w'); if (b === 'to') H += ico('1f4a8', 'puff'); }
  return `<div class="scn ${cls}">${H}</div>`;
}
