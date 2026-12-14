# Gautam Air Condition showroom performance review

The updated local production build uses the original 301-position camera tour. The approved HD WebP sequence, portrait variant and transparent PNG logo are unchanged. The site still has an interactive AC inspection mode, and the new lighting and product study remains separate from the live frames. No public deployment was made.

[Open the showroom](http://127.0.0.1:3000/) · [Open the comparison page](http://127.0.0.1:3369/showroom-review) · [Browser measurements](logs/measurements.json) · [Blender preview sheet](logs/final-views.jpg)

## Why the scroll felt uneven

The old scroll smoothing continued moving after input ended. The original cold Chromium wheel test measured roughly 450 ms of settling after release. The subsequent sharp version eliminated the low-resolution motion pass, but a single wheel event still jumped about ten camera positions with only one to three picture changes. In addition, the cache retained some older frames at the expense of the next frame, so the browser repeatedly decoded nearby images.

The home and comparison players now use passive native scroll input, a measured sticky stage and a single on-demand canvas update. Fine scrolling maps directly to tour positions. A coarse wheel step can show intermediate original renders for up to 118 ms of scheduled motion. A new movement replaces the active step. The browser can take longer to paint, especially when downloads or decoding are late. Sliders, keyboard and touch do not get the wheel adjustment.

The player keeps image resolution stable through motion and rest. It adapts its prefetch distance, number of simultaneous decodes and choice of decoder. It keeps the last valid image while waiting, stops work when the player is inactive and avoids painting the extra full-screen airflow layer during the rendered sequence. Portrait phones get a complete 16∶9 view with chapter controls, a slider and a link past the tour. Reduced motion keeps the entrance still.

## Wheel measurements

The table counts actual changes to the frame drawn on the canvas. Each run used the same 1440 × 900 desktop viewport and wheel event sizes in Edge. These measurements are independent of the browser refresh rate.

| Browser-generated input | Earlier sharp version, cold / warm | Current build, cold / warm |
| --- | ---: | ---: |
| One step forward | 3 / 3 | 10 / 10 |
| Second step forward | 3 / 3 | 9 / 9 |
| One step back | 2 / 2 | 9 / 9 |
| Back to the start | 1 / 1 | 10 / 10 |
| Eight consecutive steps | 28 / 27 | 71 / 72 |
| Rapid reversals | 14 / 16 | 40 / 40 |

The isolated steps took 3–5 ms to update the canvas for the first time and 110–129 ms to reach the exact target. In the separate continuous run the largest gaps between canvas changes were 23 ms cold and 22 ms warm. The reversal run included a 64–65 ms hold when the current target was reached ahead of the next input. All wheel sequences landed on the correct frame. The five-second forward decode probe went from 157 decodes of 85 distinct WebPs to 88 decodes of 85, with no continuing decodes in the final idle sample. This includes preparation of frames for reversing.

## Browser timing

Local production tests used Windows 11 on the Ryzen 5 5600H laptop with 8 GB installed RAM and a 4 GB RTX 3050 Laptop GPU. Edge 159.0.4402.55 reported AMD Radeon integrated graphics through D3D11 for browser rendering. Blender used the NVIDIA GPU. A separate Chromium run used software rendering. The page was tested cold in a new browser context and warm after revisiting it. A warm visit can still require transfers.

The normal automated scroll traversed 300 intervals in five seconds and reversed over the next five. The comparison below counts changes after the initial image, independently of callback frequency. P95 lag measures how far the on-screen frame trailed the current position in 95 percent of the samples.

| 10-second Edge round trip | Cold | Warm |
| --- | ---: | ---: |
| Distinct original frames seen | 301 | 301 |
| Canvas picture changes | 596 | 599 |
| Average picture changes/s | 59.6 | 59.9 |
| Animation callbacks/s | 115.0 | 117.1 |
| P95 callback interval | 8.6 ms | 8.6 ms |
| Estimated missed 120 Hz callbacks | 52 | 31 |
| P95 position lag | 1 frame | 1 frame |
| Longest unchanged picture during travel | 41.7 ms | 25.6 ms |
| Peak sampled JS heap during the full profile | 56.4 MiB | 74.3 MiB |
| Peak estimated live decoded frames | 110.7 MiB | 110.7 MiB |

The Edge profile recorded no main-thread tasks over 50 ms in these two runs. The independent DevTools compositor trace logged 48 DroppedFrame events out of 1,228 BeginFrame events cold and 85 of 1,230 warm at roughly 120 Hz. It measured 595 and 593 canvas changes over ten seconds. The P95 intervals between picture changes were 24.4 and 24.9 ms. These figures show occasional uneven spacing even at nearly 60 picture changes per second. They do not establish a locked rate or measure the physical panel.

The browser-generated small-delta test took 15.9 ms cold and 15.3 ms warm to first picture change with a P95 lag of two positions. Simulated phone drags, swipes and reversals changed the first picture within 24.4 ms, and tablet input within 24.8 ms. The extreme desktop flick test sent 20 large wheel changes across several chapters in under a second. The picture could trail by 90 positions cold and 80 warm at P95, then settled about 35 and 30 ms after release. The browser continued scrolling throughout. Large skips are still visible at that speed.

The sharpness check sampled pixels from each of eight held frames at the first draw and again 420 ms later. All 24 comparisons matched across the HD, phone and fallback decoder runs. The functional check separately sought the 301 HD positions in order, then moved back to frame one. It also exercised the inspection controls, product selection, mobile controls, comparison slider and reduced-motion fallback. The 14 isolated contact tests used in-memory transports.

The separate software-rendered Chromium run fell short of 60 picture changes/s. It showed 33.8 cold and 43.5 warm, compared with 22.4 and 12.3 in the original baseline. The cold animation callback rate went from 51.0 to 47.8 Hz while the warm rate went from 40.5 to 53.0 Hz. P95 position lag dropped from 9 and 215 positions to 6 in both runs. Its isolated wheel steps showed five to eight original frames. The standard browser included a maximum gap of 110 ms between changes on a continuous return gesture. GPU availability and system load matter.

## Load and interaction checks

| Lighthouse desktop, localhost | Initial | Current |
| --- | ---: | ---: |
| Performance | 85 | 100 |
| Accessibility | 97 | 100 |
| Largest Contentful Paint | 968 ms | 814 ms |
| Total Blocking Time | 307 ms | 11 ms |
| Cumulative Layout Shift | 0 | 0.000005 |

The extra Event Timing check exercised four taps on the chapter buttons and three keyboard commands on the slider. The longest recorded event duration was 64 ms. This is a local lab sample. Lighthouse measures initial loading separately from the compositor and scrolling tests.

## Delivery and limits

The desktop test used the full 1920 × 1080 images. On the emulated 390 × 844 phone, the player drew from 1280 × 720 images. The two sequences contain 301 files each, 37,097,612 bytes and 20,569,708 bytes respectively. No motion-only files, upscaling pass, crossfades or sharpening were introduced. The logo remains the transparent 763 × 405 PNG. Very small lettering inside the baked camera views still depends on the size of the screen.

The player budgets up to 112 MiB for decoded HD frames including ongoing decodes, with 24 MiB for compressed data. The compact player has a 52 MiB decoded budget on typical devices. Limited devices use smaller HD and compressed caches. Decoded memory is an RGBA estimate, independent of the browser's internal YUV storage, canvas surfaces, graphics driver allocations and HTTP cache. JS heap and these estimates should not be added together as a process total.

A 10 Mbps connection needs at least 29.7 seconds to transfer the entire HD set once, before latency and other resources. The constrained test used 75 ms latency and 2× CPU throttling. The revised loader prioritized the requested stop and reached all four endpoints in that run. The cold wheel test first changed the picture after 30.9 ms. A deliberately extreme series of large flicks took 630 ms to show a new image, and the fine-scroll test took about 310 ms to settle after release. Native scrolling continued. Cold slow networks, large jumps and software rendering remain weaker cases.

## Visual review

The [editable review project](../../blender/refinement/gautam_showroom_review.blend) contains the original camera path and a separate product and lighting study. [Blender notes and reproduction steps](../../blender/refinement/README.md) describe the two OptiX passes, source models and limitations. The 24 supplied Poly Haven files matched all recorded MD5 checksums. The 14 views include six corrected shots after fixing a rectangular reflection and the copper tubing alignment. The display wall still repeats similar housings and the small sign lettering is hard to read at a distance. The new study remains below the requested manufacturer-photography standard. It has not replaced the approved site animation. No 4K or complete new Cycles run was attempted under the observed memory pressure.

## Reproducing the checks

Use a local production server with SHOWROOM_REVIEW set to 1 when building for comparison. The optional LOW_MEMORY_BUILD setting restricts build concurrency. Use an installed copy of playwright-core with Edge and a matching Chromium browser. Set PLAYWRIGHT_CORE to the module path if it is installed outside this repository. No runtime dependency was added.

```powershell
$env:SHOWROOM_REVIEW = '1'
$env:LOW_MEMORY_BUILD = '1'
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3000
```

In another terminal, run the following from the project root. The optional LighthouseCli parameter takes a local Lighthouse CLI JavaScript path. The Extended switch adds a slower 40-second round trip for each cache state.

```powershell
./work/scroll/benchmark.ps1 -BaseUrl 'http://127.0.0.1:3000/'
npm.cmd run test:contact
```

These checks use real browser engines with browser-generated input. Small alternating wheel deltas approximate trackpad input. Touch was emulated at 390 × 844 and 820 × 1180 with 2× pixel density. The laptop owner reported that the earlier version was sharp but still stuttered. Physical mouse, trackpad, iPhone and Android testing of this revision remains unverified. Session results can vary with background load. The earlier baseline was taken before a reboot and in a different browser configuration. Field INP and public-network performance require production traffic.

