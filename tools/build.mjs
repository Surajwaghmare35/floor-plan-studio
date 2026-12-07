#!/usr/bin/env node
// Inline src/*.js, src/styles.css and bim/*.js into one self-contained HTML file.
// Usage: node tools/build.mjs   ->  dist/floor-plan-studio.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let html = readFileSync(join(root, 'index.html'), 'utf8');
const read = (p) => readFileSync(join(root, p), 'utf8');
const safe = (js, file) => {
  if (/<\/script/i.test(js)) throw new Error(`${file} contains a literal </script>; split it as '</scr'+'ipt>'`);
  return js;
};
let n = 0;
html = html.replace(/<link rel="stylesheet" href="(src\/[^"]+\.css)">/g, (_, p) => { n++; return `<style>\n${read(p)}</style>`; });
html = html.replace(/<script src="((?:src|bim)\/[^"]+\.js)"><\/script>/g, (_, p) => { n++; return `<script>\n${safe(read(p), p)}</script>`; });
// 3D engine: embedded as base64 and only evaluated when the 3D walkthrough opens (see loadThree in src/walk3d.js)
const three = readFileSync(join(root, 'vendor', 'three-walk.js'));
const at = html.lastIndexOf('</body>');
if (at < 0) throw new Error('index.html needs a closing </body>');
html = html.slice(0, at) + `<script type="text/plain" id="fps-three-b64">${three.toString('base64')}</script>\n` + html.slice(at);
n++;
mkdirSync(join(root, 'dist'), { recursive: true });
const out = join(root, 'dist', 'floor-plan-studio.html');
writeFileSync(out, html);
console.log(`Inlined ${n} files -> dist/floor-plan-studio.html (${(html.length / 1024).toFixed(0)} KB)`);
