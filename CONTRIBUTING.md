# Contributing

Thanks for helping improve Floor Plan Studio.

## Development

1. Markup is in `index.html`, styles in `src/styles.css`, code in `src/*.js` (classic scripts that share one global scope).
2. Open `index.html` in a browser or serve with `npm run serve` (Node static server; `python3 -m http.server` drops connections under parallel test load).
3. **Load order matters**: a top-level line in one file cannot use a function declared in a later file. Wrap it (`onclick=function(){ fn(); }`) or run it on `DOMContentLoaded`. `npm test` checks this.
4. `npm run build` writes the single-file `dist/floor-plan-studio.html` (the 3D engine is embedded and loaded on demand).
5. The 3D walkthrough lives in `src/walk3d.js`; `window.__w3d` exposes open/move/state hooks for tests.

## Tests

```bash
npm test            # BIM model + repo checks (syntax, load order, build)
npx playwright install chromium   # once
npm run test:e2e    # browser tests: drawing, undo, units, stairs, DXF/LISP, share links, print, a11y
```
3. Keep changes focused; prefer small PRs.

## Guidelines

- No analytics or tracking by default.
- Do not add proprietary / company branding.
- Prefer vanilla JS (no build step) unless there is a strong reason.
- Test share links (`mode=view`, `#z=...`, legacy `#p=...`, `?planUrl=`) after storage or boot changes.
- Loading a saved, shared or undone plan must reproduce it exactly. Sample-plan completion belongs in the `preset` branch of `applyNormalizedPlan`.
- Lengths and areas go through `fmtLen` / `fmtArea` so the unit setting applies; stair limits come from `stairCode()`.

## Pull requests

Describe **why** the change helps users. Screenshots help for UI work.
