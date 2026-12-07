const { test, expect } = require('@playwright/test');
const { openApp, download } = require('./helpers');

test('draw a wall, undo, redo', async ({ page }) => {
  const errors = await openApp(page);
  const before = await page.evaluate(() => walls.size);
  await page.click('[data-mode="wall"]');
  // pick an edge hot-spot that is not a wall yet
  const key = await page.evaluate(() => { const el = [...document.querySelectorAll('.edgehot')].find(e => !walls.has(e.dataset.e)); return el && el.dataset.e; });
  expect(key).toBeTruthy();
  await page.locator(`.edgehot[data-e="${key}"]`).dispatchEvent('click');
  expect(await page.evaluate(k => walls.has(k), key)).toBe(true);
  expect(await page.evaluate(() => walls.size)).toBe(before + 1);
  await page.keyboard.press('Control+z');
  expect(await page.evaluate(() => walls.size)).toBe(before);
  await page.keyboard.press('Control+y');
  expect(await page.evaluate(() => walls.size)).toBe(before + 1);
  expect(errors).toEqual([]);
});

test('units: mm lengths and m² areas, persisted in plan JSON', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => openProj());
  await page.selectOption('#pj_units', 'mm');
  await page.click('#pjSave');
  expect(await page.evaluate(() => fmtLen(10))).toBe('3050');
  expect(await page.evaluate(() => fmtArea(100))).toBe('9.3 m²');
  expect(await page.evaluate(() => JSON.parse(snap()).pj.units)).toBe('mm');
  expect(await page.evaluate(() => parseFtIn('3048'))).toBeCloseTo(10, 5);
});

test('stair code: NBC by default, IRC selectable', async ({ page }) => {
  await openApp(page);
  expect(await page.evaluate(() => stairCode().id)).toBe('NBC');
  // 10.5 ft rise / 17 risers = 7.41" (188 mm): passes NBC (<=190 mm)
  expect(await page.evaluate(() => stairPack(17, 12, 3).riserOk)).toBe(true);
  // 16 risers = 7.875" (200 mm): fails NBC and IRC
  expect(await page.evaluate(() => stairPack(16, 12, 3).riserOk)).toBe(false);
  // tread 9.9" (251 mm) passes NBC (>=250 mm) but fails IRC (>=10")
  expect(await page.evaluate(() => { PROJ.code = 'NBC'; return stairPack(17, 9.9 * 16 / 12, 3).treadOk; })).toBe(true);
  expect(await page.evaluate(() => { PROJ.code = 'IRC'; return stairPack(17, 9.9 * 16 / 12, 3).treadOk; })).toBe(false);
});

test('walls drawn at real thickness', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const ext = [...walls].find(k => isExteriorWall(k) && !isCompoundEdge(k) && !doors.has(k) && !windows.has(k));
    const int = [...walls].find(k => !isExteriorWall(k) && !doors.has(k) && !windows.has(k));
    return { ext: wallPx(ext), int: wallPx(int), ppf: pxPerFt() };
  });
  expect(r.ext).toBeCloseTo(9 / 12 * r.ppf, 5);
  expect(r.int).toBeCloseTo(4.5 / 12 * r.ppf, 5);
});

test('DXF: header units, AIA layer table, walls, door arcs, EOF', async ({ page }) => {
  await openApp(page);
  const dxf = await download(page, () => exportDXF());
  const lines = dxf.split(/\r?\n/);
  expect(lines[1]).toBe('SECTION');
  expect(dxf).toContain('$INSUNITS\r\n70\r\n2');
  for (const l of ['A-WALL', 'A-DOOR', 'A-GLAZ', 'A-ANNO-TEXT', 'A-ANNO-DIMS']) expect(dxf).toContain('LAYER\r\n2\r\n' + l);
  expect((dxf.match(/\r\nARC\r\n/g) || []).length).toBe(await page.evaluate(() => doors.size));
  expect(dxf).toMatch(/POLYLINE\r\n8\r\nA-WALL/);
  expect(lines[lines.length - 1]).toBe('EOF');
  expect(/[^\x00-\x7f]/.test(dxf)).toBe(false); // R12 text must be ASCII
  // metric: mm units
  await page.evaluate(() => { PROJ.units = 'mm'; });
  const mm = await download(page, () => exportDXF());
  expect(mm).toContain('$INSUNITS\r\n70\r\n4');
});

test('AutoLISP uses the same layers and sets the wall layer before walls', async ({ page }) => {
  await openApp(page);
  const lsp = await download(page, () => exportAutoLISP());
  expect(lsp).toContain('"A-WALL"');
  expect(lsp).not.toContain('FPS-WALLS');
  const setWall = lsp.indexOf('(setvar "CLAYER" "A-WALL")'), firstPline = lsp.indexOf('_.PLINE');
  expect(setWall).toBeGreaterThan(0);
  expect(firstPline).toBeGreaterThan(setWall);
});

test('compressed share link round-trips in view-only mode', async ({ page, context }) => {
  await openApp(page);
  await page.evaluate(() => { PROJ.units = 'mm'; });
  const info = await page.evaluate(() => buildShareUrlAsync(true));
  const old = await page.evaluate(() => buildShareUrl(true).len);
  expect(info.url).toContain('#z=');
  expect(info.len).toBeLessThan(old / 2);
  const walls = await page.evaluate(() => walls.size);
  const p2 = await context.newPage();
  const errors = await openApp(p2, info.url.replace(/^.*?\/index\.html/, '/index.html'));
  await p2.waitForFunction(() => viewOnly === true);
  expect(await p2.evaluate(() => walls.size)).toBe(walls);
  expect(await p2.evaluate(() => PROJ.units)).toBe('mm');
  expect(errors).toEqual([]);
});

test('print sheet: ISO page, true scale, title block, schedule page', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => { window.print = () => {}; });
  const [pop] = await Promise.all([page.waitForEvent('popup'), page.evaluate(() => printPlan())]);
  await pop.waitForLoadState();
  const html = await pop.content();
  expect(html).toContain('size:A3 landscape');
  expect(html).toContain('1:100 @ A3');
  expect(html).toContain('Door &amp; window schedule');
  const w = await pop.evaluate(() => document.querySelector('.plan svg').getAttribute('width'));
  // 760 px grid at 16 px/ft = 47.5 ft -> 144.78 mm at 1:100
  expect(parseFloat(w)).toBeCloseTo(144.78, 1);
});

test('schedule CSV lists every door and window with sizes', async ({ page }) => {
  await openApp(page);
  const csv = await page.evaluate(() => scheduleCsv());
  const rows = csv.trim().split('\n');
  expect(rows[0]).toBe('Mark,Category,Type,Width,Height,Sill,Location,Wall thickness');
  expect(rows.length - 1).toBe(await page.evaluate(() => doors.size + windows.size));
  expect(rows[1]).toMatch(/^D\d+,Door,/);
});

test('measured wall length shows on plan and survives reload', async ({ page }) => {
  await openApp(page);
  const rk = await page.evaluate(() => runKey(wallRuns().find(r => r.len >= 9 && r.t === 'v' && r.c > 0 && r.c < COLS)));
  await page.evaluate((k) => { window.prompt = () => "11'2\""; editRunLength(k); }, rk);
  await expect(page.locator(`.dimhot[data-run="${rk}"] text`)).toHaveText("11'2\"");
  await page.reload();
  await page.waitForFunction(() => typeof wallLens !== 'undefined' && wallLens.size > 0);
  expect(await page.evaluate((k) => wallLens.get(k), rk)).toBeCloseTo(11 + 2 / 12, 5);
});

test('accessibility: every button has an accessible name', async ({ page }) => {
  await openApp(page);
  const unnamed = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => !b.getAttribute('aria-label') && !(b.textContent || '').trim()).length);
  expect(unnamed).toBe(0);
  expect(await page.locator('#svg').getAttribute('role')).toBe('img');
});
