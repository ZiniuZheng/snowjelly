# Performance

Measured with the **run benchmark** button on `sim3d.html`
(`runBenchmark` in `app/src/sim3d/checks.ts`). Scene: the "Jelly drop" block
(0.3 × 0.3 × 0.3 of the domain) sampled at different particle densities on
the same 64³ grid; dt = 2e-4 s, 40 substeps per frame. Times are wall-clock
throughput over thousands of queued substeps; render time includes the
2048² shadow pass and the camera pass at 1200 × 900.

Machine: NVIDIA Ampere laptop GPU (D3D12 backend), Chrome, Windows 11, 2026-12-05.
Median of three runs; runs vary by about 10% (GPU clocks). Run it with the
tab in front: a background tab is throttled and reads several times slower.

| particles | particles / cell (per axis) | ms / substep | ms / render | fps at 40 substeps/frame |
|---:|---:|---:|---:|---:|
| 6,859   | 1   | 0.125 | 0.36 | 182 |
| 24,389  | 1.5 | 0.240 | 0.49 | 99 |
| 54,872  | 2   | 0.445 | 0.57 | 54 |
| 110,592 | 2.5 | 0.828 | 1.05 | 29 |
| 195,112 | 3   | 1.402 | 1.75 | 17 |

Proposal target: at least 20k particles at 30 fps. 24k particles run at
99 fps, 55k at 54 fps; the 30 fps budget is reached at about 110k.

Notes:
- Cost is nearly linear in particle count above ~20k particles: P2G and G2P
  dominate, and P2G is bound by i32 atomic adds into the grid.
- The ~0.1 ms floor at small counts is the grid update over all 64³ nodes
  (it also clears the atomics for the next substep).
- At 40 substeps × 2e-4 s the simulation advances 8 ms per frame, so 54 fps
  is about 0.4× real time. Raise "substeps / frame" for real time on faster
  GPUs.

Solver checks (**run solver checks** button): mass conserved exactly;
momentum drift 8.7e-5 relative over 1000 substeps of a mid-air jelly
collision with gravity off (fixed-point atomics, see `fixedScale()` in
`mpm3d.ts`); all demo scenes stay finite and inside the domain for 3 s.

Other measurements (2026-12-05, same machine):
- Largest stable dt, jelly drop (E = 600): 7e-4 stable, 8e-4 blows up
  (CFL estimate dx / c = 5.5e-4). Snowball scene: stable up to 1.5e-3
  (largest tested); the plastic clamp bounds the elastic stress.
- 2D CPU reference (single thread, float64, 96² grid, 5,929 particles):
  0.635 ms/substep = 107 ns per particle-substep. 3D GPU at 54,872
  particles: 8.1 ns per particle-substep.
