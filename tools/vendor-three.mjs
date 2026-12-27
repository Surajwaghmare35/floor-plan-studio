#!/usr/bin/env node
// Rebuild vendor/three-walk.js: a classic (non-module) script, so it loads from file:// and
// can be inlined by tools/build.mjs. Run after bumping "three" in package.json:
//   npm install && npm run vendor
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ver = JSON.parse(readFileSync(new URL('../node_modules/three/package.json', import.meta.url))).version;
await build({
  entryPoints: [fileURLToPath(new URL('./three-entry.mjs', import.meta.url))],
  bundle: true, minify: true, format: 'iife', globalName: 'FPSThree', target: 'es2019',
  legalComments: 'inline',
  banner: { js: `/* three.js r${ver.split('.')[1]} (MIT, https://threejs.org) — vendored for Floor Plan Studio by tools/vendor-three.mjs */` },
  outfile: fileURLToPath(new URL('../vendor/three-walk.js', import.meta.url))
});
console.log('vendor/three-walk.js built from three ' + ver);
