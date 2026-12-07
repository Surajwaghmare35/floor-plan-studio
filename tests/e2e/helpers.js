// Shared helpers: open the app with a clean localStorage and collect page errors.
async function openApp(page, url = '/index.html') {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_INTERNET|net::/.test(m.text())) errors.push(m.text()); });
  const failed = [];
  page.on('requestfailed', (r) => { if (!/fonts\.g/.test(r.url())) failed.push(r.url().replace(/^https?:\/\/[^/]+/, '') + ' (' + (r.failure() || {}).errorText + ')'); });
  await page.addInitScript(() => { if (!sessionStorage.getItem('__fps_init')) { localStorage.clear(); sessionStorage.setItem('__fps_init', '1'); } });
  await page.goto(url);
  try {
    await page.waitForFunction(() => typeof render === 'function' && typeof walls !== 'undefined' && walls.size > 0, null, { timeout: 15000 });
  } catch (e) {
    throw new Error('App did not boot. Failed requests: ' + (failed.join(', ') || 'none') + '. Page errors: ' + (errors.join(' | ') || 'none'));
  }
  return errors;
}
async function download(page, fn) {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(fn)]);
  const fs = require('fs');
  return fs.readFileSync(await dl.path(), 'utf8');
}
module.exports = { openApp, download };
