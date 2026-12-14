# Gautam Air Condition showroom · 14 December 2026

[Open the local website](http://127.0.0.1:3000/) · [Phone screenshot](mobile-preview.jpg) · [Nine views](tour.jpg)

## What changed

The mobile showroom now fills the area below the fixed navigation. The separate title, arrows, slider and “Continue to the website” band were removed. Explore showroom, AC inspection and the original tour remain accessible. Portrait screens show a moving crop of the original landscape render so the entrance, display, coil, cassette and fan stay in view. The crop follows the displayed frame in either direction. A portrait screen necessarily excludes some of the wide scene at the sides.

The browser decodes the poster asynchronously. Supported devices use a worker to prepare nearby HD frames. The worker releases decoder surfaces under pressure. During batched touch moves, an available refresh can display another real frame between positions. A new gesture overrides that step. The player never blends two frames or switches from a low-resolution moving picture to a high-resolution still.

## Sources and checks

- The build verified the source manifest, frame order and SHA-256 hashes of all 301 HD WebPs and their existing playback assets. The manifest specifies 1920 × 1080, 128 samples, WebP quality 92. No renders were replaced or recompressed. Compatible browsers use the existing independent HD AVC frames with full-resolution WebP fallback.
- The desktop home page, review route and emulated phone each reached 601 requested positions in order from 1 to 301 to 1. When an input moves faster than the display, the player follows the current position instead of queuing every crossed position.
- All 14 story stops were checked on a 390 × 844 viewport at 2× pixel density. The opening was also checked at 527 × 803. The measured gap around the animation below the header was zero. The header still uses the transparent PNG.
- The poster, player, reduced-motion state, gallery, wheel interruption, forward and reverse inputs and HD fallback passed. At eight stops in each of three playback modes, the sampled pixel region was unchanged 420 ms later. No delayed upgrade to a sharper still was observed.

## Browser performance

Microsoft Edge 159.0.4402.55 ran locally via Playwright. Measurements count visible canvas frame index changes sampled by the browser. They cannot guarantee a physical display rate. The browser ran callbacks at about 120 Hz. Slower gestures can cross fewer than 60 distinct source frames each second.

The repeatable desktop profile starts 900 ms after the canvas is ready. On a ten-second round trip, the worst cold gap fell from **83 ms to 25 ms**. Cold and warm averages were both 59.9 changes/s, with 1 and 0 estimated missed callback intervals respectively. Peak measured JS heap was 11.7 and 14.0 MiB, excluding worker, GPU and browser memory. The first cold poster draw took 2 ms. Two startup tasks took 91 ms and 66 ms before this profile.

### Immediate playback on the local site

The timed sweeps began after the first canvas image with no added delay. The fast sweep requested 180 source positions per second and included three reversals. Browser-generated wheel and touch inputs followed the fast sweep, so their image cache had already been exercised. Cache labels refer to the page load.

| Test | Page cache | Changes/s | 95th percentile gap (ms) | Largest gap (ms) | Turn response (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| Desktop 60 | cold | 59.73 | 18.2 | 56.7 | 33.4 |
| Desktop 60 | warm | 59.81 | 18.4 | 37.4 | 33.1 |
| Desktop 180 | cold | 87.18 | 17.1 | 32.7 | 25, 33.5, 33.3 |
| Wheel | cold | 92.08 | 18.7 | 32.4 | 8.1, 7.9, 8.1 |
| Desktop 180 | warm | 84.43 | 17.8 | 55.2 | 33.1, 33.4, 33.2 |
| Wheel | warm | 98.9 | 18 | 25 | 9.2, 8, 8.2 |
| Phone 60 | cold | 59.61 | 17.8 | 49 | 25 |
| Phone 60 | warm | 59.86 | 17.4 | 34.8 | 33.3 |
| Phone 180 | cold | 88.79 | 16.9 | 25.9 | 33.5, 33.3, 33.6 |
| Touch | cold | 52.84 | 26.1 | 47.6 | 15.5 |
| Fast touch | cold | 61.59 | 26.3 | 58.4 | 10.2, 10.2, 15.4 |
| Phone 180 | warm | 88.73 | 16.9 | 45.2 | 25.7, 33.4, 33.4 |
| Touch | warm | 54.4 | 33 | 43.9 | 11.4 |
| Fast touch | warm | 73.52 | 25.1 | 33.8 | 15.7, 12, 11.2 |

The first picture changed 56.7 ms after the cold desktop sweep began and 49 ms after the cold phone sweep began. Those intervals include the time to cross the first frame boundary. All these tests settled on the requested position. A separate first-paint run of the same build saw a 61.8 ms gap in a warm desktop fast sweep and 54 ms before the first change on a cold phone sweep. The simulated 10 Mbps link with 75 ms latency took 273.2 ms to present a new picture in one fast trackpad-like gesture. Uncached 1080p data can arrive slower than the input. The entire HD WebP set is 54.7 MiB and the independent AVC set is 62.8 MiB. Playback requests assets progressively.

This was local browser testing with emulated screen sizes and browser-generated input. A physical mobile GPU, mouse, trackpad, cellular connection and public hosting were not measured. A constant 60 FPS on all devices is unverified.

### Reproducibility

Build `9N6zyfjTCJaejaw-RFaZV` runs on port 3000. The old local build is preserved under `.next-before-phone`. The browser tests are in `tests/showroom-phone.cjs`, `tests/showroom-velocity.cjs` and the suite in `blender/production/check-site.ps1`.

Local evidence includes the [desktop profile](../scroll/logs/phone4-summary.json), [desktop immediate run](../scroll/logs/velocity-phonelive.json), [mobile immediate run](livemobile/results.json), [frame verification](../production/logs/phone4-navigation.log) and [pixel measurements](../scroll/logs/phone4-sharp.json).
