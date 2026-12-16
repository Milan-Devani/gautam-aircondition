# Portrait showroom benchmark · 16 December 2026

## Release status

This is an interim engineering report. The public site keeps the previous animation. The local 360 × 640, six-sample camera test contains all 301 frames. It cannot certify performance, framing, or quality at the final resolutions. The production camera renders at 1080 × 1920 with a 128-sample adaptive ceiling. All five WebP sizes use quality 92. Publication requires all 1,505 WebPs, their verified manifest, the final build and a separate review of the results.

## Measurements

Google Chrome 158.0.8127.108 on Windows, local Next.js production builds. Touch viewport emulation at 2× pixel density. The 1× and 4× local runs use 390 × 844. The 6× and network runs use 360 × 800. Slowdown also exposes two logical cores and 2 GB of memory to the player. Network shaping uses 200 ms latency and 1.6 Mbps down. Each run uses a new page. Warm runs reuse the browser context.

The fast trace travels the full tour in 1.667 seconds and reverses three times. The slower trace uses five seconds per full traverse. Updates count changes of the painted source frame, sampled once per browser animation callback. This is distinct from compositor FPS. Gaps include time spent waiting for images. Ready time is measured through the first canvas and dismissal of any intro. Heap is the peak sampled page JS heap and excludes native bitmaps, isolated worker memory and GPU allocations.

| Player | CPU | Cache | Ready ms | LCP ms | CLS | Fast updates/s | Slow updates/s | Fast gap p95 / worst ms | RAF/s | Intervals over 34 ms | Peak JS MiB | Long tasks |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Existing 720p landscape | 1× | cold | 2348 | 1836 | 0.000 | 87.2 | 59.9 | 17 / 54 | 117.8 | 1 | 13 | 4 |
| Existing 720p landscape | 1× | warm | 621 | 300 | 0.000 | 89 | 59.8 | 17 / 25 | 119.8 | 0 | 12.7 | 0 |
| Existing 720p landscape | 4× | cold | 4062 | 1320 | 0.000 | 73.5 | 58.9 | 22 / 47 | 84.3 | 1 | 12.4 | 4 |
| Existing 720p landscape | 4× | warm | 4182 | 1160 | 0.000 | 53.2 | 58 | 35 / 66 | 55 | 12 | 11.9 | 6 |
| Existing 720p landscape | 6× | cold | 4688 | 1312 | 0.000 | 50.6 | 40.8 | 33 / 61 | 51.5 | 8 | 11.9 | 21 |
| Existing 720p landscape | 6× | warm | 5852 | 1548 | 0.000 | 41.6 | 45 | 41 / 345 | 46.8 | 12 | 11.7 | 14 |
| Existing 720p landscape | 4× 3G | cold | 5687 | 2956 | 0.000 | 3.5 | — | 1133 / 1133 | 100.2 | 3 | 13.3 | 8 |
| Portrait WebP groups | 1× | cold | 1557 | 1340 | 0.000 | 82.2 | 59.8 | 24 / 74 | 113 | 2 | 28.9 | 4 |
| Portrait WebP groups | 1× | warm | 938 | 408 | 0.000 | 80.8 | 59.8 | 18 / 566 | 103.1 | 0 | 27.1 | 2 |
| Portrait WebP groups | 4× | cold | 4431 | 1792 | 0.000 | 29.2 | 38.8 | 78 / 453 | 37.7 | 39 | 37 | 18 |
| Portrait WebP groups | 4× | warm | 7998 | 2280 | 0.000 | 26.9 | 53.2 | 80 / 429 | 34.1 | 44 | 38.3 | 15 |
| Portrait WebP groups | 6× | cold | 5481 | 1732 | 0.000 | 18 | 35.1 | 159 / 269 | 21.3 | 58 | 38.3 | 18 |
| Portrait WebP groups | 6× | warm | 5545 | 1252 | 0.000 | 4.5 | 49.9 | 357 / 1974 | 8.5 | 34 | 23.9 | 30 |
| Portrait WebP groups | 4× 3G | cold | 4500 | 1336 | 0.000 | 1.4 | — | 3589 / 3589 | 91.8 | 5 | 12.8 | 3 |
| Portrait worker | 1× | cold | 1940 | 1664 | 0.000 | 87.2 | 59.8 | 21 / 64 | 115.2 | 1 | 12.1 | 4 |
| Portrait worker | 1× | warm | 1330 | 732 | 0.000 | 77.1 | 59.8 | 22 / 150 | 101.3 | 11 | 12 | 2 |
| Portrait worker | 4× | cold | 2837 | 672 | 0.000 | 52.8 | 51.8 | 38 / 62 | 57.7 | 13 | 11.5 | 5 |
| Portrait worker | 4× | warm | 7429 | 2592 | 0.000 | 31 | 54.5 | 66 / 174 | 34 | 40 | 11.2 | 26 |
| Portrait worker | 6× | cold | 9301 | 1620 | 0.000 | 16.8 | 27.7 | 144 / 464 | 22.3 | 54 | 11 | 58 |
| Portrait worker | 6× | warm | 5328 | 1408 | 0.000 | 32 | 32.1 | 74 / 236 | 36.8 | 33 | 11.2 | 33 |
| Portrait worker | 4× 3G | cold | 5796 | 1768 | 0.000 | 0.7 | — | 3456 / 3456 | 67.5 | 8 | 11.3 | 8 |
| Worker, fresh Chrome process | 6× | cold | 8175 | 2076 | 0.000 | 35.4 | 44.6 | 72 / 250 | 42.9 | 24 | 11.4 | 29 |
| Worker, fresh Chrome process | 6× | warm | 6298 | 2976 | 0.000 | 50.6 | 57.4 | 35 / 56 | 54.6 | 5 | 11.5 | 5 |
| Connection fallback | 4× 3G | cold | 4509 | 2072 | 0.000 | 4.5 | — | 478 / 478 | 111.7 | 2 | 12 | 8 |

These are single lab runs. Cache, foreground focus, OS paging and other applications affect results. The baseline uses the current 16:9 mobile assets and decoder. All portrait builds use the same draft files. Blender was paused during the primary worker timing runs and active during the connection fallback retest.

## Bottlenecks and changes

- The same 16:9 plate could not show the whole scene on a tall phone without margins. A second camera in the original Blender project now uses its own position, aim and focal length at the existing 301 points. The desktop timeline and original-tour switch remain in place.
- Individual WebP requests and main-thread stream parsing slowed down swipes. The mobile worker receives the newest requested frame and direction, reads six neighbouring WebPs per packet and transfers decoded surfaces. Missing workers or failed groups fall back to individual images. Constrained connections start at the smallest tier. An uncached network cannot deliver an arbitrary number of distinct photos on demand.
- The canvas follows native scroll position, holds its last valid picture during a miss, and only changes size with a ready replacement. Eviction closes bitmaps. Decoded retention targets 18 or 42 MiB with a maximum of 9 or 16 retained pictures. Worker compressed cache caps are 4 or 9 MiB. Those are cache limits, not total browser memory.
- The mobile controller lowers quality under pressure and requires a sustained recovery to raise it. Only the final multi-tier sequence can validate that switching. Animated rendering is skipped for reduced motion. The poster remains available on errors.

## Visual checks

The first five completed 1080 × 1920 frames took 36.8 to 104.4 seconds each. Cycles reported the RTX 3050 Laptop GPU with OptiX. In the rendered entrance the brand and doors are centred with the marble forecourt visible. Frame 97 includes all three brand plaques. Frame 182 shows the full open cabinet and frame 232 shows the ducted unit and its label. At the smallest tier the fine signs and coil details are visibly softer. The five sample WebPs averaged 31,144 bytes at 360 pixels wide and 158,165 bytes at full width. The five samples do not represent the whole tour.

## Browser checks

A separate cold desktop Chrome comparison at 1504 × 730 recorded 46.6 source changes/s on the local worker preview and 25.7 on gautam-aircondition.vercel.app during the fast trace. The second deployment, gautam-aircondition-nctc.vercel.app, recorded 82.9 Three.js draws/s. The respective wheel rates were 82.6, 52.4 and 94.6. The longest fast gaps were 213, 607 and 128 ms. The second site was smoother during this trial. Its real-time draws and the first site’s unique photographic frames are different measures. The local server avoids the external connection. This test cannot isolate a code-only speedup or rule out all regressions.

Chrome verified 601 stops per camera, travelling from 1 to 301 and back, for the current desktop tour, the original desktop tour and the portrait draft. A second portrait traversal also passed. The desktop checks confirmed 1920 × 1080 and all 301 ordered frame requests. An earlier desktop attempt stalled one frame short while Blender was running. The repeat used the measured stage travel with rendering paused. The build generated 30 pages and seven packet tests passed.

Eight viewports were requested, from 320 × 568 through 430 × 932. The layout check includes the first image, selected products, a 62-pixel height change, landscape rotation, portrait return, reduced motion and the real About photo. The script checks initial requests to detect accidental downloads of the landscape player on portrait screens.

Chrome, Firefox 159 and Playwright WebKit each passed the eight layout checks on the latest build. Earlier Firefox and WebKit runs timed out on frame 97 at 412 × 915. A stationary seek now switches to the individual WebP reader if a worker fails to return the picture within 1.4 seconds after settling. The final runs are recorded in `work/portrait/views5.json`, `firefox5.json` and `webkit5.json`.

In the first throttled network run the browser kept reporting enough bandwidth for grouped delivery. Almost all packets were cancelled before one complete image arrived. The next version also measures the opening transfer and falls back to single requests if movement repeatedly cancels unfinished groups. The fast isolated 6× run recovered to 35.4 cold and 50.6 warm changes/s yet still showed a 250 ms cold pause. Earlier warm and cold slowdowns are retained in the table. Neither 30 nor 60 updates/s is guaranteed.

The first worker resilience pass recovered from a failed group request and one individual WebP failure. The Chrome page heap after each of four traversals and forced collections was 7.07, 7.19, 7.21 and 7.23 MiB. The largest recorded interaction in that run was 136 ms. This is a short lab sample and cannot establish field INP or rule out a long-session memory leak. A separate fast warm-cache sweep missed one reversal during a 2.59 s gap. Cold simulated touch and rapid touch measured 28.6 and 37.7 frame changes per second respectively.

The connection fallback retest delivered 4.5 changes/s at 1.6 Mbps, up from 0.7 in the first worker run and 3.5 for the landscape baseline. The longest gap fell from 3,456 ms to 478 ms. Even the 360-pixel master samples would require about 7.5 Mbps at 30 unique frames/s before overhead. The retest also recovered a deliberately stalled worker on frame 97, a failed frame group and a failed individual request. The longest recorded interaction was 184 ms, with zero observed layout shift. Chrome accepted the freeze and resume commands, but the visibility observer counted no hidden events. Real backgrounding still needs verification.

The final Chrome draft retest with Blender running completed every requested reversal. A scripted 60-frame/s sweep measured 59.61 cold and 59.85 warm. The cold and warm rapid touch runs reached 58.42 and 50.44 changes/s respectively, with a maximum gap of 26.2 ms in both. Ordinary simulated touch reached 42.82 cold and 40.03 warm. The next frame depends on how far each gesture moves. The 301 frames are individually addressable, even though a fast swipe naturally passes multiple stops between refreshes.

I did not test a physical phone. Playwright Chrome, Firefox and WebKit ran on Windows. These results cannot certify Android hardware, iOS Safari, Samsung Internet, desktop Safari, thermal throttling or real high-refresh phones.

## Implementation files

- Camera and production scripts in `blender/portrait`, including `render.py`, `produce.py` and `production.ps1`.
- Build checks, packet generation and source selection in `scripts/portrait-release.mjs`, `next.config.mjs` and `src/app/page.tsx`.
- Player files under `src/components/cinematic` include `CinematicExperience.tsx`, its CSS module, `ShowroomPhotos.tsx`, `ShowroomSequence.tsx`, `mobilePlayer.ts`, `portraitDecode.worker.ts`, `packetStream.ts` and `tourFrames.ts`.
- Regression tests in `tests/showroom-*.cjs` cover front framing, intro, phone, sharpness, streams, the full verification run, portrait and resilience. Local evidence is retained in `work/portrait`, `work/phone` and `work/scroll/logs`.
