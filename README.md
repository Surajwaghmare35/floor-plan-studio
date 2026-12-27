# Floor Plan Studio

Open-source floor plan editor that runs entirely in the browser (no build step; `npm run build` makes a single-file copy).

Draw walls, doors, windows, furniture, and rooms. Analyze the plan, compare saved versions, and share a view-only or editable link — no server required for basic use.

## Demo

Open [`index.html`](./index.html) locally, or host it on any static site (S3, CloudFront, GitHub Pages, Netlify, etc.).

## BIM layer (Phase 1)

Additive parallel model in [`bim/`](./bim/) — stable UUIDs, IFC-oriented types, JSON serialize, legacy→BIM converter. **Does not** replace the grid editor or exporters yet. Run `node bim/test-bim.js`. Export via **Export BIM JSON** or ⌘/Ctrl+K → `bim`.

## Drafting standards

| Area | Behaviour |
|---|---|
| Units | Feet-inches, millimetres or metres (Project settings) for dimensions, areas, schedules and exports |
| Walls | Drawn at real thickness: 9″ / 230 mm exterior, 4.5″ / 115 mm interior by default |
| Stairs | Checked against **NBC 2016 Part 4** (riser ≤ 190 mm, tread ≥ 250 mm, width ≥ 900 mm) or **IRC** |
| Print | ISO A4–A1 at 1:50 – 1:200, title block, graphic scale bar, notes, door/window schedule sheet |
| CAD | DXF R12 with `$INSUNITS`, layer table and AIA layers (`A-WALL`, `A-DOOR`, `A-GLAZ`, `A-FLOR-STRS`, `A-ANNO-TEXT`, `A-ANNO-DIMS`, `A-SITE`); AutoLISP uses the same layers |
| Measured lengths | Double-click a wall-run dimension to enter the site-measured length; Analyze flags drawn vs measured gaps |

Geometry is still on a grid (default 3 ft cells); measured lengths are annotations, not geometry. Check stair results against the code your authority enforces (e.g. UDCPR in Maharashtra).

## Project layout

```
index.html        markup + script order
src/styles.css    styles
src/*.js          editor (core → render → plan-io → editor → sheets → shell → cad-export → viewer-share → inspect-walk → walk3d → tools-boot)
vendor/           three.js bundle for the 3D walkthrough (rebuild: npm run vendor)
bim/              BIM model + legacy converter (wall thickness dual-written on save; DXF reads it)
tools/build.mjs   single-file build → dist/
tests/            repo checks + Playwright end-to-end tests
```

## 3D walkthrough

**Walk 3D** in the view bar (or ⌘/Ctrl+K → `walk3d`) opens a WebGL model built from the plan: walls at real thickness with door and window openings, room-coloured floors, roof slab, lofts, stairs, compound wall, and sun shadows from the solar study settings.

| Mode | Controls |
|---|---|
| Orbit | Drag to orbit · right-drag / two fingers to pan · wheel / pinch to zoom · **Roof** hides the slab to look inside |
| Walk | Click to look (mouse lock, Esc releases) · W A S D / arrows · Shift to run · stairs climb to the terrace · phone: left stick moves, drag right side to look |

Collision follows the walls and windows; doors and gates are open. The 3D engine ([three.js](https://threejs.org), MIT) is in `vendor/` and loads only when the view opens, so the app still works offline and from `file://`.

## Features

- Wall / door / window / loft / stairs editing
- Furniture + room templates + room library
- Multi-select move / rotate
- **Inspect** properties panel + structure/room tree (isolate room)
- **Measure** distance, angle, and area
- **Markup** arrows, clouds, text (included in share/JSON)
- Named views (zoom + layers + 3D presets)
- 3D orbit (drag yaw/pitch, top/iso presets, view cube)
- 3D door/window anim — all, one opening, or one room’s openings
- Toggle building slab / bath mini-slabs in 3D for a clearer view
- Architectural L×B dimensions (feet-inches) + areas (persist across reload)
- Site canvas: legal plot 84′×39′, building 34′6″×52′, setback 2′3″ (N/S/E), west gate
- 3D stack 7′ + 0.5′ loft + 3′ = 10.5′ · compound wall 5′ · stairs · porch rail
- Solar study (lat/lon/date + shadows) · first-person walk · finish variants
- Export AutoLISP (.lsp) · OBJ (3D) · standalone shareable 3D viewer HTML
- Flythrough along recorded walk · command palette (⌘/Ctrl+K) · global rename · sheet notes
- Layers: daylight, sun-by-hour, circulation heat, clash check, night mode
- **Analyze** scorecard (areas, egress, kitchen triangle, clashes)
- Named versions with ghost overlay + half-screen compare
- Themes: System / Dark / Light / Mint
- Share links (plan embedded in URL) or load from `?planUrl=`
- Export PNG, DXF, print/PDF sheet, JSON backup, door/window schedule CSV
- Project settings: units, stair code, wall thickness, sheet/scale, site and grid footprint

## Quick start

```bash
# clone
git clone https://github.com/<you>/floor-plan-studio.git
cd floor-plan-studio

# open in browser (any static server works)
python3 -m http.server 8080
# then visit http://localhost:8080
```

Or simply double-click `index.html`.

```bash
npm test                 # unit + repo checks
npm run test:e2e         # browser tests (npx playwright install chromium once)
npm run build            # dist/floor-plan-studio.html
```

## Sharing

| Action | Result |
|---|---|
| **Copy share link** | Others open your plan (editable in their browser only) |
| **View-only link** | Read-only: zoom, layers, analyze, export |
| **Download JSON** | Host the file and open with `index.html?planUrl=https://.../plan.json&mode=view` |

Edits are stored in the visitor’s browser (`localStorage`) unless you add your own backend later.

## Hosting

See [HOSTING.md](./HOSTING.md) for a private S3 + CloudFront pattern (or use GitHub Pages).

## Privacy

- No accounts and no telemetry
- The page loads its fonts from Google Fonts; remove the three `<link>` tags in `index.html` if you need zero third-party requests (system fonts are used instead)
- Plans stay in the browser or in the share URL / JSON you distribute

## License

[MIT](./LICENSE) — use commercially or personally; attribution appreciated but not required beyond the license text.
