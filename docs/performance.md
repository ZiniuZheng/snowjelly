# Performance

Measured with the **run benchmark** button on `sim3d.html`
(`runBenchmark` in `app/src/sim3d/checks.ts`). Scene: the "Jelly drop" block
(0.3 × 0.3 × 0.3 of the domain) sampled at different particle densities on
the same 64³ grid; dt = 2e-4 s, 40 substeps per frame. Times are wall-clock
throughput over thousands of queued substeps; render time includes the
2048² shadow pass and the camera pass at 1200 × 900.

Machine: NVIDIA Ampere laptop GPU (D3D12 backend), Chrome, Windows 11, 2026-12-05.

| particles | particles / cell (per axis) | ms / substep | ms / render | fps at 40 substeps/frame |
|---:|---:|---:|---:|---:|
| 6,859   | 1   | 0.101 | 0.15 | 238 |
| 24,389  | 1.5 | 0.220 | 0.26 | 110 |
| 54,872  | 2   | 0.405 | 0.52 | 60 |
| 110,592 | 2.5 | 0.758 | 0.99 | 32 |
| 195,112 | 3   | 1.339 | 1.65 | 18 |

Proposal target: at least 20k particles at 30 fps. The default scenes
(19k–55k particles) run at 60–110 fps.

Notes:
- Cost is nearly linear in particle count above ~20k particles: P2G and G2P
  dominate, and P2G is bound by i32 atomic adds into the grid.
- The ~0.1 ms floor at small counts is the grid update over all 64³ nodes
  (it also clears the atomics for the next substep).
- At 40 substeps × 2e-4 s the simulation advances 8 ms per frame, so 60 fps
  is about half real time. Raise "substeps / frame" for real time on faster
  GPUs.

Solver checks (**run solver checks** button): mass conserved exactly;
momentum drift 8.7e-5 relative over 1000 substeps of a mid-air jelly
collision with gravity off (fixed-point atomics, see `fixedScale()` in
`mpm3d.ts`); all demo scenes stay finite and inside the domain for 3 s.
