// Turns the font's letters into outlines so the game can extrude real 3D plastic letters.
import opentype from 'opentype.js';
import fs from 'fs';
const buf = fs.readFileSync(new URL('../node_modules/@fontsource/fredoka/files/fredoka-latin-600-normal.woff', import.meta.url));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+=?!-';
const out = { upm: font.unitsPerEm, asc: font.ascender, desc: font.descender, g: {} };
const r = (n) => Math.round(n);
for (const ch of chars) {
  const g = font.charToGlyph(ch);
  const cmds = [];
  for (const c of g.path.commands) {
    if (c.type === 'M' || c.type === 'L') cmds.push([c.type, r(c.x), r(c.y)]);
    else if (c.type === 'Q') cmds.push(['Q', r(c.x1), r(c.y1), r(c.x), r(c.y)]);
    else if (c.type === 'C') cmds.push(['C', r(c.x1), r(c.y1), r(c.x2), r(c.y2), r(c.x), r(c.y)]);
    else cmds.push(['Z']);
  }
  out.g[ch] = { a: r(g.advanceWidth), c: cmds };
}
fs.writeFileSync(new URL('../src/gen/glyphs.json', import.meta.url), JSON.stringify(out));
console.log('glyphs', Object.keys(out.g).length, 'upm', out.upm, 'asc', out.asc, 'desc', out.desc);
