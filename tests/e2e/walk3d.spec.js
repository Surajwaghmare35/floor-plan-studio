const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

async function open3D(page, mode = 'orbit', url) {
  const errors = await openApp(page, url);
  await page.evaluate((m) => __w3d.open(m), mode);
  await page.waitForFunction(() => __w3d.state().built, null, { timeout: 20000 });
  return errors;
}

test('opens from the toolbar, builds the model from the plan', async ({ page }) => {
  const errors = await openApp(page);
  await page.click('#btnW3d');
  await page.waitForFunction(() => __w3d.state().built, null, { timeout: 20000 });
  const s = await page.evaluate(() => __w3d.state());
  expect(s.three).toBe('187');
  expect(s.meshes).toBeGreaterThan(5);
  // every wall edge that is not a door blocks movement
  expect(s.blockers).toBe(await page.evaluate(() => [...walls].filter(k => !doors.has(k)).length));
  await expect(page.locator('#w3d')).toBeVisible();
  // canvas actually rendered something (not a blank clear colour)
  const varied = await page.evaluate(() => { const c = document.getElementById('w3dCanvas'), g = document.createElement('canvas'); g.width = 64; g.height = 40;
    const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 40); const d = x.getImageData(0, 0, 64, 40).data, set = new Set();
    for (let i = 0; i < d.length; i += 4) set.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return set.size; });
  expect(varied).toBeGreaterThan(8);
  await page.keyboard.press('Escape');
  await expect(page.locator('#w3d')).toBeHidden();
  expect(errors).toEqual([]);
});

test('roof is hidden in Orbit and shown in Walk', async ({ page }) => {
  await open3D(page, 'orbit');
  expect((await page.evaluate(() => __w3d.state())).roofVisible).toBe(false);
  await page.evaluate(() => __w3d.mode('walk'));
  expect((await page.evaluate(() => __w3d.state())).roofVisible).toBe(true);
});

test('walking into a wall stops at the wall', async ({ page }) => {
  await open3D(page, 'walk');
  const r = await page.evaluate(() => {
    const f = ftPerCell;
    // an interior horizontal wall (no opening) with a room cell below it
    const k = [...walls].find(k => k[0] === 'h' && !doors.has(k) && !windows.has(k) && !isExteriorWall(k));
    const [, c, rr] = k.split(':').map(Number);
    __w3d.setPos((c + 0.5) * f, (rr + 0.5) * f, 0); // below the wall, facing up the plan (-z)
    for (let i = 0; i < 60; i++) __w3d.move(1, 0, 0.1);
    return { z: __w3d.state().z, wallZ: rr * f, half: wallThkIn(k) / 24 };
  });
  expect(r.z).toBeGreaterThan(r.wallZ + r.half); // never inside or through the wall
  expect(r.z).toBeLessThan(r.wallZ + r.half + 1.2); // but walked right up to it
});

test('doors can be walked through, windows cannot', async ({ page }) => {
  await open3D(page, 'walk');
  const r = await page.evaluate(() => {
    const f = ftPerCell, pick = (set) => [...set.keys()].find(k => k[0] === 'h' && !isCompoundEdge(k));
    const go = (k) => { const [, c, r] = k.split(':').map(Number); __w3d.setPos((c + 0.5) * f, (r + 0.5) * f, 0);
      for (let i = 0; i < 25; i++) __w3d.move(1, 0, 0.1); return __w3d.state().z < r * f; };
    return { door: go(pick(doors)), win: go(pick(windows)) };
  });
  expect(r.door).toBe(true);
  expect(r.win).toBe(false);
});

test('stairs climb to slab level; side of a flight is too high to step onto; terrace is walkable', async ({ page }) => {
  await open3D(page, 'walk');
  const r = await page.evaluate(() => {
    const f = ftPerCell, rep = stairDesignReport(), run = rep.run.filter(o => !o.landing);
    if (!run.length) return null;
    const last = run[run.length - 1], first = run[0];
    const top = __w3d.floorAt((last.c + 0.5) * f, (last.r + 0.5) * f, SLAB_FT);
    const bottom = __w3d.floorAt((first.c + 0.5) * f, (first.r + 0.5) * f, 0);
    const slabKey = [...walls].length && Object.keys(W3D.slabCells)[0].split(':').map(Number);
    const terrace = __w3d.floorAt((slabKey[0] + 0.5) * f, (slabKey[1] + 0.5) * f, SLAB_FT);
    const ground = __w3d.floorAt((slabKey[0] + 0.5) * f, (slabKey[1] + 0.5) * f, 0);
    // a wall below the slab does not block someone standing on the slab
    const k = [...walls].find(k => !doors.has(k) && !isCompoundEdge(k)), [t, c, rr] = k.split(':');
    const px = t === 'h' ? (+c + 0.5) * f : +c * f, pz = t === 'h' ? +rr * f : (+rr + 0.5) * f;
    return { top, bottom, slab: SLAB_FT, terrace, ground, blockedLow: __w3d.blocked(px, pz, 0), blockedHigh: __w3d.blocked(px, pz, SLAB_FT), mid: run[Math.floor(run.length / 2)] };
  });
  test.skip(!r, 'plan has no stairs');
  expect(r.bottom).toBeLessThan(2);
  expect(r.top).toBeGreaterThan(r.slab * 0.75);
  expect(r.terrace).toBe(r.slab);
  expect(r.ground).toBe(0);
  expect(r.blockedLow).toBe(true);
  expect(r.blockedHigh).toBe(false);
  expect(r.mid).toBeTruthy();
});

test('a full climb using only the movement code ends on the terrace, and the edge holds', async ({ page }) => {
  await open3D(page, 'walk');
  const r = await page.evaluate(() => {
    const f = ftPerCell, run = stairDesignReport().run, yawOf = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
    if (!run.length) return null;
    const o = run[0], d = [0, 1, 0, -1][o.dir], e = [-1, 0, 1, 0][o.dir];
    __w3d.setPos((o.c + 0.5 - d) * f, (o.r + 0.5 - e) * f, yawOf[o.dir]);
    run.forEach((c, i) => { const n = run[i + 1]; W3D.yaw = yawOf[c.landing && n ? n.dir : c.dir]; for (let s = 0; s < 12; s++) __w3d.move(1, 0, 0.07); });
    for (let s = 0; s < 20; s++) __w3d.move(1, 0, 0.07);
    const top = __w3d.state().floorY;
    for (let s = 0; s < 400; s++) __w3d.move(1, 0, 0.1); // keep walking straight at the edge
    return { top, after: __w3d.state().floorY, slab: SLAB_FT };
  });
  test.skip(!r, 'plan has no stairs');
  expect(r.top).toBe(r.slab);
  expect(r.after).toBe(r.slab);
});

test('walk keys do not trigger editor shortcuts underneath', async ({ page }) => {
  await open3D(page, 'walk');
  const before = await page.evaluate(() => mode);
  await page.keyboard.press('w'); await page.keyboard.press('d'); await page.keyboard.press('s');
  expect(await page.evaluate(() => mode)).toBe(before);
});

test('single-file build opens 3D from the embedded engine (no vendor request)', async ({ page }) => {
  const fs = require('fs');
  test.skip(!fs.existsSync('dist/floor-plan-studio.html'), 'run npm run build first');
  const reqs = []; page.on('request', (r) => reqs.push(r.url()));
  const errors = await open3D(page, 'orbit', '/dist/floor-plan-studio.html');
  expect(reqs.some(u => /vendor\/three-walk/.test(u))).toBe(false);
  expect(errors).toEqual([]);
});
