# vendor/

`three-walk.js` — [three.js](https://threejs.org) (MIT) r187: only the classes `src/walk3d.js` uses, plus OrbitControls, PointerLockControls and mergeGeometries, bundled as a classic script exposing `window.FPSThree`. A classic script loads from `file://` (ES modules do not) and inlines into the single-file build.

Rebuild: bump `three` in package.json, then `npm install && npm run vendor`.
