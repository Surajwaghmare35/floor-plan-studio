// Regressions: loading must not rewrite plans, share links must not eat saved data, hostile input stays inert.
import { test, expect } from '@playwright/test';

const boot = async (page, url = '/') => { await page.goto(url); await page.waitForFunction(() => typeof chromeReady !== 'undefined' && chromeReady); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tiny = { w: ['h:1:1', 'h:2:1'], lab: [['1:1', 'Mine']], fn: [] };

test('a saved plan reloads exactly as stored (no healing, presets or migrations)', async ({ page }) => {
  await boot(page);
  const before = await page.evaluate(() => {
    walls.delete('h:6:7'); walls.add('h:10:16'); doors.set('h:10:16', { s: 0, id: 99 }); stairs.clear(); landings.clear();
    [...furniture].forEach(([k, v]) => { if (ELEC_TYPES[v.t]) furniture.delete(k); });
    ftPerCell = 4; saveLS(); return snap();
  });
  await page.reload();
  await page.waitForFunction(() => typeof chromeReady !== 'undefined' && chromeReady);
  expect(await page.evaluate(() => snap())).toBe(before);
});

test('a small plan is not replaced by the sample, and a label may contain DATA:', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { restore(JSON.stringify({ w: ['h:1:1'], lab: [['1:1', 'DATA: room']] })); saveLS(); });
  await page.reload();
  await page.waitForFunction(() => typeof chromeReady !== 'undefined' && chromeReady);
  expect(await page.evaluate(() => [walls.size, labels.get('1:1')])).toEqual([1, 'DATA: room']);
});

test('view-only share link leaves the saved plan untouched', async ({ page }) => {
  await boot(page);
  const mine = await page.evaluate(() => { labels.set('3:3', 'Keep me'); saveLS(); return localStorage.getItem(LSKEY); });
  await boot(page, '/?mode=view#p=' + b64(tiny));
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('fps_plan_v13'))).toBe(mine);
});

test('editable share link keeps the old plan recoverable and keeps edits across reload', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { labels.set('3:3', 'Keep me'); saveLS(); });
  await boot(page, '/#p=' + b64(tiny));
  expect(await page.evaluate(() => [location.hash, localStorage.getItem(LSKEY + '_preshare').includes('Keep me')])).toEqual(['', true]);
  await page.evaluate(() => { labels.set('2:2', 'edit'); saveLS(); });
  await page.reload();
  await page.waitForFunction(() => typeof chromeReady !== 'undefined' && chromeReady);
  expect(await page.evaluate(() => [labels.get('1:1'), labels.get('2:2')])).toEqual(['Mine', 'edit']);
});

test('hostile markup and furniture fields are dropped', async ({ page }) => {
  let dialogs = 0;
  page.on('dialog', (d) => { dialogs++; d.dismiss(); });
  const evil = { ...tiny, fn: [['2:2', { t: '__proto__' }]], mk: [
    { type: 'text', pts: [[1, 1]], text: 'a', color: '"><img src alt=\'' }, { type: 'text', pts: [[2, 2]], text: 'b', color: "' onerror=alert(1) " },
    { type: 'arrow', pts: [null, null] }, { type: 'highlight', view: 'iso', pts: [['"/><image href=x onerror=alert(2)>', 0]] } ] };
  await boot(page, '/#p=' + b64(evil));
  expect(await page.evaluate(() => [markups.length, markups.every((m) => m.color === ''), furniture.has('2:2'), !!document.querySelector('#svg img, #svg image')])).toEqual([2, true, false, false]);
  expect(dialogs).toBe(0);
});

test('dialogs take Escape and block tool shortcuts', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => { setMode('door'); openModal(2, 2); });
  await page.locator('#mCancel').focus();
  await page.keyboard.press('w');
  expect(await page.evaluate(() => mode)).toBe('door');
  await page.keyboard.press('Escape');
  await expect(page.locator('#modal')).not.toHaveClass(/show/);
});

test('two rooms never share a key (BIM export survives a walled-off corner)', async ({ page }) => {
  await boot(page);
  const r = await page.evaluate(() => {
    restore(JSON.stringify({ w: ['v:1:0', 'h:0:1'] }));
    const keys = computeRooms().map(roomSizeKey);
    return { unique: new Set(keys).size === keys.length, bim: !!refreshFpsBim() };
  });
  expect(r).toEqual({ unique: true, bim: true });
});

test('reopening the 3D view many times keeps its WebGL context', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => openWalk3D('orbit'));
  await page.waitForFunction(() => W3D.built);
  const lost = await page.evaluate(async () => {
    for (let i = 0; i < 24; i++) { closeWalk3D(); openWalk3D('orbit'); await new Promise((r) => setTimeout(r, 20)); }
    return W3D.renderer.getContext().isContextLost();
  });
  expect(lost).toBe(false);
});
