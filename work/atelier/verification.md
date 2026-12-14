# Gautam Air Condition showroom verification

14 December 2026 · Local Next.js production build `PFoPOgZwclRANVBsq8Zew` · [Open the site](http://127.0.0.1:3000/)

[Full showroom contact sheet](finished.jpg) · [Desktop opening](opening-1913x912.jpg) · [Phone opening](opening-390x844.jpg) · [30 fps preview movie](Gautam-showroom-1080p.mp4) · [Editable Blender scene](../../blender/atelier/gautam_showroom_atelier.blend)

## What changed

The opening looks straight into the storefront with pavement below both steps. The updated Cycles scene includes raised lettering traced from the supplied transparent logo, reflective glazing, stone piers, marble paving, finer upholstery, a walnut and stone desk and more detailed AC hardware. The showroom is a concept visualization. Some wall units have similar profiles. The product models are illustrative and have not been checked against manufacturer CAD.

The desktop player decodes independent 1080p frames in a worker, keeps a limited number ready in both directions, and uses Motion for discrete wheel steps. Continuous touch and trackpad scrolling use the native page position. A new gesture interrupts the previous movement. Initial loading uses measured response times. On a constrained link the player requests individual images and lets a useful transfer finish. There is no reduced-resolution desktop motion pass or frame blending. Compact imagery remains available for small displays and data saver.

## Render and release

- The [release receipt](release.json) covers 301 distinct PNGs, 301 full-size WebPs, 301 compact WebPs and 301 independent AVC pictures. SHA-256 hashes and byte counts are in the [manifest](../../public/showroom/front-16a5cd8e79/manifest.json). The original front release was checked against its existing WebP hashes.
- Cycles used 1920 × 1080, up to 128 adaptive samples, noise threshold 0.024, OptiX on an RTX 3050 Laptop GPU and GPU denoising. WebP quality is 92. The independent AVC pictures use x264 CRF 19. The review movie is 301 frames, 10.033 seconds at 30 fps. The web tour is independent of the movie.
- [First pass](cycles-20261214-062018.log), [second pass](cycles-20261214-090211.log) and [last pass](cycles-20261214-095622.log) recorded 125, 10 and 166 completions. All three logs contain the OptiX device in the path tracing line. Completed frames took a combined 20,657.83 seconds, or 5 h 44 min 18 s. Average 68.63 seconds per frame. This excludes interruptions, retries, inter-frame waits, encoding and the build. GPU memory observations during rendering included 1,807–1,855 MiB in use. These were samples, not a measured peak.
- The new take is `front-16a5cd8e79`. The [original](../../public/showroom/full-fd48e48297/) and [prior centered edition](../../public/showroom/front-909aa73dc4/) both retain all 301 desktop and compact files. Original Git stashes were preserved. The previous site build is in `.next-before-atelier`. Only the local site was switched.
- The [brand file](../../public/images/brand/gautam-official.png) is a 763 × 405 RGBA PNG. Alpha ranges from 0 to 255.

## Browser results

Microsoft Edge 159.0.4402.55 on this laptop, local production server. Counts reflect actual changes of the canvas frame marker after drawing, sampled from browser callbacks. The browser ran at approximately 120 callbacks per second. Physical screen scanout was not measured.

| Local test | Changes/s cold | Changes/s warm | Longest gap cold / warm |
| --- | ---: | ---: | ---: |
| 1440 × 900, 60 positions/s | 59.56 | 59.80 | 44.1 / 25.7 ms |
| 1440 × 900, 180 positions/s | 88.32 | 88.56 | 34.0 / 40.2 ms |
| 1440 × 900, repeated wheel reversals after sweep | 96.69 | 92.67 | 32.9 / 25.0 ms |
| 1913 × 912, first paint, 60 positions/s | 59.05 | 59.83 | 82.1 / 30.3 ms |
| 1913 × 912, first paint, 180 positions/s | 85.18 | 82.39 | 43.1 / 60.1 ms |
| 1913 × 912, repeated wheel reversals after sweep | 99.32 | 96.21 | 35.4 / 40.6 ms |

[Standard test](../scroll/logs/velocity-atelierlive.json) · [First-paint test](../scroll/logs/velocity-atelierstart.json) · [Suite summary](../scroll/logs/atelier2-summary.json) · [All stops](../scroll/logs/full-verification.json) · [Sharpness samples](../scroll/logs/atelier2-sharp.json)

- The standard run starts 900 ms after the first canvas frame. The first-paint run starts without that wait. All twelve trials reached their exact final position at 1920 × 1080, with zero missed reversals. The repeated wheel trials used browser-generated wheel input following the sweep. First visible changes in the new direction took 7.8–8.9 ms on those trials, and up to 33.5 ms during timed sweeps. These measurements describe the first change in direction, not the time to settle.
- The separate instrumented test on the same build measured 59.5 and 59.9 picture changes/s over the ten-second normal sweep, 10 and 3 estimated missed refresh callbacks and 11.7 and 14.9 MiB of peak main-thread JS heap. That heap does not include worker storage, graphics surfaces or browser caches. The worker limits compressed data to 72 MiB and targets nine outstanding decoded surfaces. All 301 independent AVC files total 62.83 MiB.
- The verification suite visited every stop forward and backward on the desktop, review and mobile pages, 601 positions per page. Nine viewport and motion settings passed the opening geometry checks. The inspector, original-tour switch, gallery, keyboard, touch emulation and reduced motion passed. All eight sampled stops per mode had identical pixels after settling on desktop, compact mobile and WebP fallback.
- There is no guarantee of locked 60 fps. Three first-paint gaps exceeded 50 ms. The separate instrumented test recorded one 83 ms gap during cold playback. A fast fling can cross several positions in a single refresh. Every source frame remains addressable. At 10 Mbps with 75 ms latency and 2× CPU throttling, the first wheel picture took 14 ms, a fast trackpad-style action took 264.5 ms to change, and a flick took 345.9 ms to settle after input ended. Cold transfers over the internet can still lag. The browser generated input events. Physical mouse, trackpad and phone testing remains unverified.

## Reproduce

See the [Blender and website instructions](../../blender/atelier/README.md). Use `node tests/showroom-velocity.cjs repeat http://127.0.0.1:3000/ --first-paint` to reproduce the larger, immediate-start test.
