# Snowjelly

Real-time snow and jelly simulation with MLS-MPM in the browser, on WebGPU.
CS 184 Fall 2026 final project. Proposal: https://ziniuzheng.github.io/snowjelly/

**Live demo:** https://ziniuzheng.github.io/snowjelly/demo/sim3d.html (Chrome or Edge with WebGPU).
**Final report:** https://ziniuzheng.github.io/snowjelly/report/ (source in `report/`).
Drag to orbit, wheel to zoom, Shift+drag to move the sphere collider;
keys: Space pause, R reset, J drop jelly, S throw a snowball from the camera.

## Run it

Needs Node 20+ and a WebGPU browser (recent Chrome or Edge) for the GPU pages.

```sh
npm install
npm run dev        # http://localhost:5173
```

- `http://localhost:5173/sim3d.html`: the 3D GPU simulator (four demo scenes, real-time mode with automatic CFL time step, sliders, "run solver checks", "run benchmark").
- `http://localhost:5173/cpu2d.html`: 2D CPU MLS-MPM reference with jelly. Drag on the canvas to push things; "save PNG" writes to `screenshots/`.
- `http://localhost:5173/gpu.html`: WebGPU self-tests (particle layout, 3x3 SVD) and a static render.

Other scripts: `npm run typecheck`, `npm run build` (outputs `dist/`), `npm run build:pages` (rebuilds `demo/`, which GitHub Pages serves; commit it after changing the app), `node scripts/check-mpm2d.mjs` (headless solver checks: stress sanity, momentum conservation, stability), `node scripts/check-svd3.mjs` (3x3 SVD prototype: reconstruction, orthogonality, det and sign convention).

## Layout

```
index.html                  proposal page (served by GitHub Pages, leave it at the root)
app/                        Vite root
  sim3d.html, cpu2d.html, gpu.html   entry pages
  src/common/particleFormat.ts   shared particle buffer format (read docs/particle-format.md)
  src/gpu/device.ts         WebGPU init helpers
  src/gpu/main.ts           gpu.html: layout and SVD self-tests
  src/gpu/renderer.ts       renderer: sphere impostors, orbit camera, walls, shadow map
  src/gpu/surfaces.ts       screen-space surfaces: per-material depth, blur, jelly thickness, composite
  src/gpu/sceneShader.ts    WGSL shared by both (scene uniforms, lighting, shadow lookup)
  src/sim3d/mpm3d.wgsl.ts   3D MLS-MPM compute kernels (P2G, grid update, G2P, snow plasticity)
  src/sim3d/mpm3d.ts        solver host code: buffers, pipelines, parameters
  src/sim3d/scenes3d.ts     particle seeding and the four demo scenes
  src/sim3d/checks.ts       solver checks and benchmark (numbers in docs/performance.md)
  src/sim2d/mpm2d.ts        2D CPU MLS-MPM solver (APIC, quadratic B-splines)
  src/sim2d/materials2d.ts  2D stress models (neo-Hookean, fixed corotated)
  src/sim3d/svd3.ts         3x3 SVD CPU prototype (two-sided Kogbetliantz Jacobi)
  src/gpu/svd3.wgsl.ts      the same 3x3 SVD in WGSL, exercised by a self-test on gpu.html
docs/particle-format.md     particle buffer format spec
scripts/check-mpm2d.mjs     headless solver checks
demo/                       built site for GitHub Pages (npm run build:pages)
report/                     final report page (plain HTML, figures in report/img)
```

## Working together

Each of us commits under our own GitHub account. Small, focused commits on a
branch, then merge to `main`. Don't change the particle format without posting
in the group first.
