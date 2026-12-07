// @ts-check
const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  use: { baseURL: 'http://127.0.0.1:8765', viewport: { width: 1400, height: 900 } },
  webServer: { command: 'node tools/serve.mjs 8765', url: 'http://127.0.0.1:8765/index.html', reuseExistingServer: true },
  projects: [
    // SwiftShader flags let headless Chrome run WebGL (the 3D walkthrough) on machines/CI without a GPU
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 }, launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /smoke/ }
  ]
});
