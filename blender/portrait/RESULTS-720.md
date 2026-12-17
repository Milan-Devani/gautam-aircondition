# Mobile showroom release · 17 December 2026

## Assets and rendering

The 301 portrait WebPs in `public/showroom/portrait-mobile720-1752db0e91bc365d/720` have 301 unique SHA-256 hashes. Each file is 720 × 1280 at quality 92. The opening picture is 124,994 bytes. All 301 together are 27,336,316 bytes (26.07 MiB). The browser starts with the poster and loads nearby frames progressively.

The same portrait camera and 128-sample adaptive Cycles ceiling apply throughout. Blender rendered 262 missing frames at 720 × 1280. The other 39 were already complete at 1080 × 1920 and were downsampled once with Lanczos before WebP encoding. The original PNGs remain available locally. No frames use a landscape crop, synthesized intermediate pose or low-resolution draft.

The Cycles logs for all 262 new frames identify the RTX 3050 Laptop GPU using OptiX for both path tracing and denoising. Median elapsed time was 34.3 seconds per native frame, including any cooling delay. Frame 289 includes a laptop sleep interval and took 991.9 seconds of wall time. A Windows display-driver timeout interrupted an earlier batch. The job resumed from verified files in eight-frame batches with cooling breaks. Sampled GPU memory peaked at 1,362 MiB and GPU temperature at 87.3 °C. Available system memory briefly fell to 4 MiB, so rendering and browser tests ran separately. Telemetry is sampled, not an allocation limit.

## Playback

The original landscape sequence had to fit inside a tall display or lose the sides of the storefront. Reusing the desktop loading strategy also risked decoding unnecessary frames after a quick change of direction. The portrait camera frames the entrance and product displays vertically. The player uses the same story index on rotation, keeps the last good frame on screen, and lets the browser handle native scrolling.

The build verifies individual hashes, dimensions and ordering before packing frames 2–301 into 50 progressively readable groups. The worker prioritizes the current pose, nearby frames for reversals and a small predictive window. It limits compressed data to 4 or 9 MiB and the player budgets 18 or 42 MiB for decoded images. These budgets exclude the canvas, network buffers, in-flight decodes and browser overhead. Constrained connections and browsers without worker support can fetch individual WebPs. Resolution stays at 720 × 1280 during motion and at rest. On exceptionally tall or wide screens, centered cover can trim peripheral scenery.

Desktop uses the original `front-16a5cd8e79` release. The desktop test checked all 301 original 1920 × 1080 WebPs against their stored hashes. Phones in landscape continue to use 1280 × 720. The logo remains the original 763 × 405 RGBA PNG with alpha values from 0 to 255.

## Local measurements

Chrome 158.0.8127.108 on Windows ran the local Next.js production builds. The baseline comes from `work/portrait/prior.json` and the portrait run from `work/portrait/mobile720-performance.json`. The 1× and 4× runs emulate 390 × 844 and the 6× and network runs emulate 360 × 800, all at 2× pixel density. The throttled runs also report two cores and 2 GB of memory to the player.

Each pair shows **previous landscape → new portrait**. Ready time ends when the canvas is present and the intro is hidden. Frame rates count changes to the displayed source frame per second. The fast trace reverses three times at a speed of 180 source frames per second. The standard trace runs afterward at 60 source frames per second. Peak JS heap is measured during the fast trace and excludes the worker, graphics allocations and browser caches.

| CPU and cache | Ready ms | Fast changes/s | Standard changes/s | Peak JS MiB | New fast gap p95 / worst ms |
|---|---:|---:|---:|---:|---:|
| 1× cold | 2348 → 521 | 87.2 → 73.1 | 59.9 → 59.9 | 13 → 11.3 | 25 / 165 |
| 1× warm | 621 → 472 | 89 → 90.9 | 59.8 → 59.8 | 12.7 → 11.4 | 17 / 26 |
| 4× cold | 4062 → 2166 | 73.5 → 45.3 | 58.9 → 59.1 | 12.4 → 12.1 | 39 / 69 |
| 4× warm | 4182 → 2233 | 53.2 → 76.3 | 58 → 59.3 | 11.9 → 12.4 | 22 / 35 |
| 6× cold | 4688 → 2984 | 50.6 → 42.6 | 40.8 → 57.5 | 11.9 → 12 | 35 / 54 |
| 6× warm | 5852 → 3767 | 41.6 → 40.9 | 45 → 54 | 11.7 → 12 | 43 / 68 |
| 4× cold, simulated 3G | 5687 → 4601 | 3.5 → 1.2 | — | 13.3 → 10.9 | 1547 / 1547 |

The portrait sequence became ready sooner in these runs, with zero measured cumulative layout shift. The 1× cold test reported a 584 ms largest contentful paint and 113.6 animation callbacks per second. Three callback intervals exceeded 34 ms, and a gap between picture changes reached 165 ms. Some traces delivered fewer unique changes than the previous player. On the simulated 1.6 Mbps link with 200 ms latency, even a single average frame needs about 450 ms of transfer. The player keeps the last sharp image visible and scrolls the page while new data arrives. Slow first visits cannot sustain 60 unique frames per second.

The first phone test exposed a 177.5 ms wait for the first change. With the opening packet starting during hydration and transferred to the worker, the repeat measured 31.5 ms. Cold and warm full-tour sweeps starting immediately at 60 source frames/s measured 59.82 and 59.86 changes/s. At 180 source frames/s they measured 75.47 and 90.38. All sweeps landed on the requested frame. Browser-generated fast touch reversals took 9.6–12.6 ms to change direction, with 43.65 cold and 51.02 warm visible changes/s. The source remained 720 × 1280 across every gesture. The phone run is separate from the standard trace above, which starts after a fast traversal.

These measurements depend on system load and are samples from a laptop. No physical Android phone, iPhone, touchscreen, trackpad or mobile Safari session was available. They do not establish a fixed display FPS on every device.

## Network delivery

Testing the first deployment exposed an issue that localhost did not reproduce. A cold edge lookup could push the player into single-file mode, and a fast swipe could cancel every incoming group before any picture became usable. One warm reversal failed with a 2,960 ms gap. The revised player measures transfer time after the first byte, adjusts its lookahead to packet time, completes bounded in-flight groups during flings and displays the nearest received pose between the last picture and the target.

With an artificial 250 ms delay on every packet, the revised fast trace measured 33.8 changes/s and a worst gap of 255 ms. The local app using actual CDN images through a loopback test proxy passed all swipe reversals. The standard cold and warm sweeps measured 37.64 and 52.32 changes/s in that test. These are separate from the local measurements above. Real throughput, browser cache state and CDN latency affect the result.

Subsequent live tests still showed repeated HTTP requests for previously viewed image groups. The worker now stores complete compressed packets in Cache Storage for the current release. The cache fills on demand and can hold at most 50 packets for this release. A repeat visit in the local benchmark made no packet requests. An additional test confirmed that a previously viewed group was available with its URL blocked, then verified the individual-image fallback after evicting that group. Browsers that restrict storage continue to use the network.

## Verification and scope

- A production build and ten release and streaming tests passed. Local HTTP checks matched all 50 packet bodies to the complete frame manifest.
- Chrome, Firefox 159 and Playwright WebKit 27.2 passed the mobile layout checks at eight viewport sizes from 320 × 568 to 430 × 932. Checks included orientation changes, shorter viewport heights, reduced motion and loading the About photograph.
- Chrome reached all 601 positions from 1 to 301 and back on the portrait camera, current desktop camera and legacy desktop camera. Desktop wheel input, navigation, product inspection, a worker failure, a timed-out seek, keyboard input and repeated traversal passed. Normal and fallback decoding retained sharp pixels after each tested stop. A forced freeze and resume succeeded, although headless Chrome did not emit a real tab-hidden event.
- The first and fourth post-collection heap samples in the repeated traversal test were 7.10 and 7.26 MiB. This is a short-run memory check. Device-wide memory and thermal behavior still need measurement on physical phones.
- Visual inspection covered the entrance, interior, display wall, open split AC, airflow, condenser and lounge. The existing showroom groups the outdoor units under a “Cassette AC” wall sign, visible around stop 265. The mobile version preserves this scene and the desktop assets.

The production scripts and local Blender files are under `blender/portrait`. Build selection lives in `next.config.mjs` and `scripts/portrait-release.mjs`. The opening request starts in `src/app/page.tsx`. The two camera paths use the existing cinematic components with `mobilePlayer.ts` and `portraitDecode.worker.ts` handling the phone path. Release and playback checks are under `tests/showroom-*`. Local evidence is in `work/portrait/mobile720-*`, `work/phone/portrait720` and `work/scroll/logs`.
