// Repo-level checks that need no browser: syntax of every script, load order, single-file build.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert';

let passed = 0;
const t = (name, fn) => { try { fn(); passed++; console.log('  OK  ' + name); } catch (e) { console.error('  FAIL  ' + name + '\n        ' + e.message); process.exitCode = 1; } };

const html = readFileSync('index.html', 'utf8');
const srcFiles = readdirSync('src').filter((f) => f.endsWith('.js'));
const loaded = [...html.matchAll(/<script src="src\/([^"]+)"><\/script>/g)].map((m) => m[1]);

t('every src/*.js passes node --check', () => { for (const f of srcFiles) execFileSync('node', ['--check', 'src/' + f]); });
t('index.html loads every src file exactly once', () => { assert.deepStrictEqual([...loaded].sort(), [...srcFiles].sort()); });
t('bim scripts load before src scripts', () => { assert.ok(html.indexOf('bim/legacy-convert.js') < html.indexOf('src/core.js')); });
t('core.js loads first and tools-boot.js (boot) last', () => { assert.strictEqual(loaded[0], 'core.js'); assert.strictEqual(loaded.at(-1), 'tools-boot.js'); });
t('no literal </script> inside scripts (would break the single-file build)', () => { for (const f of srcFiles) assert.ok(!/<\/script/i.test(readFileSync('src/' + f, 'utf8')), f); });
t('load order: no top-level line uses a function from a later file (hoisting stops at file edges)', () => {
  const defs = {};
  loaded.forEach((f, i) => { for (const m of readFileSync('src/' + f, 'utf8').matchAll(/^(?:async )?function (\w+)/gm)) defs[m[1]] = i; });
  const bad = [];
  loaded.forEach((f, i) => readFileSync('src/' + f, 'utf8').split('\n').forEach((line, n) => {
    if (!line || /^[\s}/*]/.test(line) || /^(async )?function /.test(line)) return;
    // only calls or bare references outside a function literal on the same line
    const outside = line.replace(/function\s*\([^)]*\)\s*\{.*$/, '');
    for (const name of new Set(outside.match(/\b[A-Za-z_]\w*\b/g) || [])) {
      if (defs[name] > i && new RegExp('(^|[^.\\w])' + name + '\\s*(\\(|;|$)').test(outside)) bad.push(`${f}:${n + 1} uses ${name} from ${loaded[defs[name]]}`);
    }
  }));
  assert.deepStrictEqual(bad, []);
});
t('single-file build inlines everything', () => {
  execFileSync('node', ['tools/build.mjs']);
  const out = readFileSync('dist/floor-plan-studio.html', 'utf8');
  assert.ok(!/<script src=/.test(out) && !/href="src\//.test(out));
  assert.ok(existsSync('dist/floor-plan-studio.html'));
});

console.log(`\n${passed} repo checks passed`);
