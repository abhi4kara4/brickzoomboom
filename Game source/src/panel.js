// The boards that carry a letter, word, picture or number of studs. Used by Race, Blast and Build.
import { THREE, onDispose } from './core/engine.js';
import { C, build, letterGeo, dotsGeo, mats, bendy, chamferBox, tint } from './core/bricks.js';
import { picUrl } from './ui.js';

const tex = new Map();
onDispose.push(() => { for (const t of tex.values()) t.dispose(); });
export function picTex(code) {
  if (tex.has(code)) return tex.get(code); const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = picUrl(code); tex.set(code, t); return t;
}
const mat = new Map();
function picMat(code, bent) { const k = code + bent; if (mat.has(k)) return mat.get(k); const m = new THREE.MeshBasicMaterial({ map: picTex(code), transparent: true, alphaTest: 0.35, toneMapped: false }); if (bent) bendy(m); mat.set(k, m); return m; }
const plane = new THREE.PlaneGeometry(1, 1);
export const BOARD = [C.blue, C.purple, C.green, C.orange, C.red, C.pink];

export function board(opt, { w = 3.5, h = 3.5, d = 0.4, color = C.blue, bent = false, letter = 0 } = {}) {
  const g = new THREE.Group(), M = bent ? mats.plasticBend : mats.plastic, pic = !!opt.pic, bc = pic ? C.white : opt.dots != null ? C.navy : color;
  const b = build([['t', 0, 0, 0, w, d, h, bc, { ch: 0.12 }], ...(pic ? [['t', 0, -0.12, -0.1, w + 0.3, d * 0.8, h + 0.24, color, { ch: 0.12 }]] : [])], M); b.position.y = -h / 2; g.add(b); let c;
  if (pic) { c = new THREE.Mesh(plane, picMat(opt.pic, bent)); c.scale.setScalar(Math.min(w, h) * 0.86); c.position.z = d / 2 + 0.06; }
  else if (opt.dots != null) { c = new THREE.Mesh(dotsGeo(opt.dots, { w: w * 0.92, h: h * 0.8 }), M); c.position.z = d / 2 - 0.02; }
  else { const t = String(opt.text ?? ''); c = new THREE.Mesh(letterGeo(t, { size: letter || (t.length > 1 ? h * 0.5 : h * 0.64), depth: 0.3, face: C.white, maxW: w * 0.84 }), M); c.position.z = d / 2 - 0.04; c.castShadow = true; }
  g.add(c); g.userData = { board: b, content: c, color, opt }; return g;
}
export { chamferBox, tint };
