# Centered entrance verification

13 December 2026 · Local Next.js production build `elk0zn_ps9V-KW_dJ3gkn` · [Open the site](http://127.0.0.1:3000/)

[Browser capture at laptop scaling](opening-1530x730.jpg) · [Phone layout](opening-390x844.jpg) · [Approach frames](front-approach.jpg) · [Review movie](Gautam-front-1080p.mp4) · [Editable Blender project](../../blender/front/gautam_showroom_front.blend)

## Release integrity

The camera is centered on the front doors at the start. At a 1530 × 730 CSS viewport at 125% scaling, the visible portion of the 1080p source runs from row 137 to 963. The mat ends at row 890. The new exterior includes honed marble slabs, each with physical edges and mapped material detail. Ultrawide displays can show side margins to preserve the pavement and canopy.

Cycles rendered 37 new frames on the RTX 3050 Laptop GPU with OptiX, 1920 × 1080 and a 128-sample adaptive maximum. Completed frames took 35 minutes 41 seconds in total, excluding initialization, waits and an interrupted attempt after sleep. The resumed pass completed frame 12 and all outstanding frames. [Render checksums and times](checks.json) · [Pass 1](logs/optix.log) · [Pass 2](logs/optix-2.log)

All 301 masters and all 301 images in each output size were unique. Frames 38 through 301 retain the approved WebP files and seek packets byte for byte. Both previous WebP editions were checked against their stored hashes. The independent fast-seek AVC frames use CRF 19. The WebP images use quality 92. The 763 × 405 navigation PNG has an alpha channel with fully transparent pixels. The local review movie has 301 frames at 30 fps. The website uses position-based playback with no fixed video frame rate.

## Browser tests

The same production build was tested in Microsoft Edge, first on the local preview server and then on port 3000. The test counts displayed source changes, so the browser's higher callback rate does not inflate the result. A five-second forward pass and five-second reverse pass request 600 changes in total. Results vary with system load.

| Test at 60 requested changes per second | Cold | Cached | Longest cold / cached gap |
|---|---:|---:|---:|
| [Browser cadence without drawing or decoder instrumentation](logs/front3-cadence.log) | 56.1 | 58.1 | 55 / 47 ms |
| [Instrumented preview](../scroll/logs/front3-summary.json) | 51.6 | 56.5 | 116 / 66 ms |
| [Instrumented local site on port 3000](../scroll/logs/live.json) | 56.5 | 54.9 | 91 / 58 ms |

**A locked 60 FPS was not achieved.** The automated pacing check requires at least 57 changes per second in each run and limits the largest gap to 100 ms. The [preview performance check](logs/front3-report.log) flagged both runs. The 30 changes-per-second test delivered 29.95 on both passes. All gestures ended at the intended positions, but very fast input can pass over intermediate pictures. Severe connection throttling caused noticeable catch-up, including a 442 ms response to Page Down.

The browser wheel test on port 3000 showed the first picture change after 12 ms cold and 6 ms cached. It landed on the exact target in all 14 cases. A cold wheel step displayed four changes on the first notch. Reverse playback reused already downloaded frames. Across the three scripted paces, cold transfer fell from 180.1 MB on the first preview to 64.9 MB on the final preview and 62.6 MB on port 3000. Desktop AVC storage is capped at 64 MiB on eligible devices. Decoded storage peaked at an estimated 71.2 MiB in RGBA equivalents. Peak measured JavaScript heap during the normal live run was 69.3 MiB cold and 133.1 MiB cached. These numbers do not measure total browser or GPU memory.

- [Framing](framing.json) passed at nine viewport and motion settings, including the user's desktop dimensions, 125% scaling, phone emulation, and ultrawide.
- [Forward and reverse validation](logs/front3-navigation.log) reached every position on the home, review and mobile layouts. [Gallery checks](logs/front3-gallery.log) verified the old tour, scene selection, and navigation.
- [Pixel checks](logs/front3-sharp.log) found no delayed changes at eight held positions each on desktop, mobile and fallback decoding.
- [Live wheel results](logs/live-wheel.log) and [Motion interruption](logs/live-motion.log) verified direction changes, chapter overrides and reduced motion.
- [Input measurements](logs/front3-input.log) cover browser-generated wheel, trackpad-like deltas, keyboard, touch emulation and a throttled network. Physical peripherals and a real phone were not tested.

The earlier local build remains under `.next-before-front`. No public deployment was performed. [Rendering and project notes](../../blender/front/README.md)
