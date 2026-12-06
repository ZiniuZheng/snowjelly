# Performance

Measured with the **run benchmark** button on `sim3d.html`
(`runBenchmark` in `app/src/sim3d/checks.ts`). Scene: the "Jelly drop" block
(0.3 × 0.3 × 0.3 of the domain) sampled at different particle densities on
the same 64³ grid; 40 substeps per frame. Cost per substep does not
depend on dt. Times are wall-clock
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
- Cost is nearly linear in particle count above ~20k particles.
- Per kernel (`profileKernels`, each kernel dispatched alone 1000 times at
  54,872 particles): P2G 0.41 ms, G2P 0.10 ms, grid update 0.06 ms; the full
  substep is 0.42 ms (the isolated times overlap, so they do not sum).
  P2G dominates. It computes the stress (with the SVD) and does 108 i32
  atomic adds per particle; we have not separated those two costs.
- The grid update over all 64³ nodes (it also clears the atomics) sets the
  floor at small counts.

## Real time

The time step is chosen automatically from the CFL condition:
dt = min(5e-4, 0.8 · dx / c), with c = sqrt((λ + 2μ) / ρ) the fastest
elastic wave speed over jelly and snow. At the default stiffness (E = 600)
dt = 4.4e-4 s. In "real time" mode each frame runs
clamp(round(elapsed / dt), 1, 48) substeps, with elapsed capped at 50 ms, and
the HUD shows the ratio of simulated to wall-clock time.

Real time needs about 2,300 substeps per second, which this GPU sustains up
to about 55k particles. All four demo scenes (7k–41k particles) run at
1.00–1.01× real time at 150+ fps. The jelly drop at E = 3000 (dt 1.97e-4)
and E = 100 (dt 4.84e-4), snow at E = 3000, four 15 m/s snowballs, and a
collider dragged at 4 m/s all stay stable.

Snow plasticity depends on dt, because the plastic projection runs once per
substep: going from dt 2e-4 to 4.4e-4 makes the snowball compact less
(minimum J_P 0.21 → 0.71). θc = 0.035 was tuned at the old dt and kept.

Solver checks (**run solver checks** button): mass conserved exactly;
momentum drift 8.7e-5 relative over 1000 substeps (fixed dt = 2e-4) of a
mid-air jelly collision with gravity off (fixed-point atomics, see `fixedScale()` in
`mpm3d.ts`); all demo scenes stay finite and inside the domain for 3 s.

Other measurements (2026-12-05, same machine):
- Largest stable dt, jelly drop (E = 600): 7e-4 stable, 8e-4 blows up
  (dx / c = 5.5e-4, so 7e-4 is 1.27 dx / c; the auto dt of 4.4e-4 leaves a
  1.6× margin). Snowball scene: stable up to 1.5e-3
  (largest tested); the plastic clamp bounds the elastic stress.
- 2D CPU reference (single thread, float64, 96² grid, 5,929 particles):
  0.635 ms/substep = 107 ns per particle-substep. 3D GPU at 54,872
  particles: 8.1 ns per particle-substep.
