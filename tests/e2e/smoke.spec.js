const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('boots without errors and draws the sample plan', async ({ page }) => {
  const errors = await openApp(page);
  expect(await page.evaluate(() => walls.size)).toBeGreaterThan(50);
  expect(await page.locator('#svg line').count()).toBeGreaterThan(50);
  expect(errors).toEqual([]);
});

test('single-file build boots the same', async ({ page }) => {
  const fs = require('fs');
  test.skip(!fs.existsSync('dist/floor-plan-studio.html'), 'run npm run build first');
  const errors = await openApp(page, '/dist/floor-plan-studio.html');
  expect(await page.evaluate(() => typeof exportDXF)).toBe('function');
  expect(errors).toEqual([]);
});
