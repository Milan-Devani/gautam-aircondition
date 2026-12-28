# Gautam Air Condition showroom delivery

The live tour retains both 301-frame editions, the original camera moves, preloading, image quality, scroll travel, easing, inspector and fill-screen controls. The HTML overlay observes the canvas’s existing `data-frame` output after drawing. It reconnects on rotation and disconnects on unmount. The caption follows the picture even when decoding falls behind scrolling. No new animation library, scroll listener, animation loop or React state update runs per frame.

## Caption timing

These inclusive ranges use the frame numbers displayed by the player. Progress is (frame − 1) ÷ 300. The entrance and exit each use 16% of the scene and leave 68% for reading. The opening is immediately visible. The last cue holds through frame 301.

| Scene | Frames | Progress | Headline |
|---|---|---|---|
| Exterior | 1–25 | 0–8% | Leave the heat outside. |
| Entry | 26–60 | 8.3–19.7% | Step into Gautam AC. |
| Brand wall | 83–114 | 27.3–37.7% | Compare models side by side. |
| Tower | 126–141 | 41.7–46.7% | Keep your walls free. |
| Split | 142–173 | 47–57.3% | Cool just the room you’re in. |
| Airflow | 198–224 | 65.7–74.3% | Follow the cool air. |
| Ducted | 225–237 | 74.7–78.7% | Cool several rooms through discreet vents. |
| Cassette | 238–256 | 79–85% | Cool air from above. |
| Outdoor unit | 257–275 | 85.3–91.3% | Here’s where the heat goes. |
| Reception | 282–301 | 93.7–100% | Which AC fits your space? |

Camera turns, the early reception pass and the split cutaway have intentional gaps. The first cue includes the brand and scroll prompt. The closing copy links to `#contact`. Phones use “Cooling through discreet vents.” The optional older tour uses exterior 1–32, entry 33–73, cassette 86–104, ducted 105–122, tower 135–160, split 162–210 and airflow 260–301. It ends on airflow and retains its existing continuation link.

## Implementation and files

- `src/components/cinematic/TourCaptions.tsx` and `TourCaptions.module.css` add the overlay. Existing Syne and Onest fonts sit above a navy gradient. The text moves up 12px on desktop and 7px on phones. Low-capacity devices use opacity alone. Reduced motion keeps the existing still. Split and airflow captions use the upper space in portrait to clear the wall sign.
- `CinematicExperience.tsx` and its CSS module integrate captions and “Inside your AC”. The inspector uses selected-part and panel/explode state. It prompts visitors to reveal concealed parts. It does not perform per-pixel occlusion detection. `SceneGuide.module.css` handles image entrances and failure presentation.
- `src/app/page.tsx` drops the timed, full-page intro. Removed `TourIntro.tsx` and its CSS module. The existing poster loads above a navy skeleton. The original packet fetch and decoding code remains in place. `src/app/globals.css`, `src/components/ui/ContentMotion.tsx`, `Skeleton.tsx` and `src/app/services/loading.tsx` handle in-place loading, errors, route placeholders and 320ms section reveals. Existing product, gallery, contact and 3D placeholders are reused. Synchronous cards appear immediately.
- `src/components/sections/AboutSection.tsx` defers the below-fold photo and limits the reveal. `ProductsSection.tsx` limits the reveal to 8px with 40ms stagger. Existing section markers share the 7px CSS reveal. `src/components/layout/Footer.tsx` keeps the copyright and adds one plain-text “Developed by ZeroidTech” credit beside it on desktop and below on mobile.
- `src/app/layout.tsx` uses the same three Latin WOFF2 files from the baseline build through Next local fonts. `src/app/fonts/` includes the fonts and licenses. This avoids a remote CSS parsing failure in Next 14. The site remains on the existing Next.js version.
- `next.config.mjs`, `package.json`, `scripts/build-pages.mjs`, `.env.example`, `src/app/contact/page.tsx`, `src/app/products/page.tsx`, `ContactSection.tsx` and `ProductsSection.tsx` support the static target alongside the normal Node application. `.eslintrc.json` enables the installed Next lint rules. `tests/showroom-intro.cjs` and `tests/showroom-captions.cjs` exercise the loading and caption behavior.

## Hosting

The normal `npm run build` retains the Node `/api/contact` handler. For Cloudflare Pages use `npm run build:pages` with output directory `out`. Run the export in a clean checkout or with the dev server stopped because Next 14 shares its .next directory between export and development. The export uses original images, prebuilt product paths and a Pages `_headers` file for versioned assets. Query-based product and enquiry choices are applied in the browser. Keep `NEXT_PUBLIC_SITE_URL` set to the intended public URL. No DNS or production settings were changed.

**Static hosting cannot run the Node SMTP handler.** The static form opens a WhatsApp draft and offers a manual branch email draft by default. For automatic email copies, set `NEXT_PUBLIC_CONTACT_ENDPOINT` at build time to a compatible public POST endpoint. A cross-origin endpoint must allow this site's origin. Keep SMTP credentials on the server. No customer messages were sent during testing.

## Validation and performance

Tested in local headless Chromium using CSS viewport sizes and emulated touch. These are single runs from this Windows machine. The baseline used the existing local Next production build, and the final run used a new production build with the same assets. Cold means a new browser context. The first 390px test in each run also encountered server startup and filesystem cache variability. The table records initial LCP in milliseconds and CLS before scroll input.

| Viewport | Before LCP | Final LCP | Final CLS |
|---|---:|---:|---:|
| 320 × 568 | 160 | 224 | 0 |
| 360 × 800 | 276 | 196 | 0 |
| 390 × 844 | 1,472 | 1,556 | 0 |
| 430 × 932 | 160 | 164 | 0 |
| 768 × 1024 | 192 | 172 | 0 |
| 844 × 390 | 164 | 152 | 0 |
| 1366 × 768 | 216 | 192 | 0.0033 |
| 1440 × 900 | 220 | 176 | 0.0030 |
| 1920 × 1080 | 312 | 188 | 0.0022 |
| 2560 × 1080 | 216 | 208 | 0.0017 |

On refresh, LCP at 390px went from 148 to 124 ms and at 1440px from 160 to 132 ms. Cached CLS was zero. The baseline initial CLS was below 0.00001 across these viewports. There was no document overflow, no reported page exception, one H1 and one developer credit at each size on the final homepage.

**The mobile Lighthouse performance target was missed.** Lighthouse 13.7 mobile simulation on local production scored 74/100, with 1.1s FCP, 6.5s LCP, 0 CLS, 180ms total blocking time and 3.3s speed index. The initial implementation scored 75 with simulated LCP of 7.2s. Moving the pulse behind the poster and deferring the separate About photo reduced initial transfer from 2,748 to 2,478 KiB in these audits. Lighthouse’s mobile simulation differs from the unthrottled local measurements. No baseline Lighthouse audit was taken before implementation. Total blocking time does not measure field INP.

A 1440 × 900 round trip across all frames at a target rate of 60 source frames per second produced the following results. The browser samples measure animation callbacks, and the canvas changes measure distinct painted source positions. Neither guarantees a monitor refresh rate.

| Run | Browser samples/s before → final | Canvas changes/s before → final | 95th percentile gap before → final |
|---|---|---|---|
| First load | 38.1 → 51.9 | 32.2 → 44.9 | 54.5 → 38.2 ms |
| Cached | 55.9 → 53.4 | 43.5 → 44.4 | 37.5 → 34.8 ms |

The final cached run had a worst gap of 389ms, compared with 51ms in the baseline. Sustained 60 FPS was not demonstrated. These runs include browser scheduling and decoding costs and do not isolate the cost of captions.

## Checks and evidence

- Both production builds generated 30 pages. The static output contains 4,274 files. The default build reported 264 kB of first-load JavaScript for the homepage. The export includes 265 kB. The disabled review route returns the existing not-found response. The public pages were checked for one H1 and one visible credit.
- In a separate deliberate scroll test, 46 forward and reverse samples at each of 390px and 1440px matched the opacity curve for the frame on screen. Gallery interactions produced three local Event Timing measurements at each width, with maxima of 48ms and 112ms respectively. This small sample cannot establish real-user INP. The browser regression test checks visible caption bounds and control overlap at twelve stops in both directions.
- Paired screenshots at frames 1, 37, 55, 97, 135, 157, 182, 216, 232, 247, 265 and 301 on 390 × 844 and 1440 × 900. With the overlay hidden, all 24 pairs matched pixel-for-pixel between the top and bottom controls. Twenty full screenshots were identical. Three differed in the top two pixels of the progress bar and one in the old desktop consultation link area. The replacement CTA was hidden with the overlay.
- The desktop and portrait asset tests passed, including the 301-frame hashes and rejection of an incomplete release. No tracked changes to the source frames, decoder, worker, scroll driver, model or camera files. The contact suite passed 14 in-memory tests.
- Tested inspect, drag, explode, part selection, reset, gallery recovery from a failed image, the optional original tour, touch input, rotation, rapid reversals, keyboard CTA, contact navigation, reduced motion and disabled JavaScript. The existing tablet “Fill screen” and “Show full view” toggle was tested. The dedicated phone player retains its own framing. No physical phone, OS fullscreen, real mobile browser address bar, deployed CDN, live SMTP or field INP was tested.
- A separate throttled mobile run used 4× CPU slowdown, 180ms network latency and 350,000 bytes/second download throughput. The opening appeared, the first frame settled, and a short forward/reverse seek returned to frame 1. Simulated low-memory tests and held poster/packet requests checked skeleton behavior.
- Logs and captures are under `work/portrait/captions/` in the local workspace. See `before/`, `final/`, `checks/`, `lighthouse.json`, `preview.log` and `isolated.log`. The default Next build used `.next-preview` to keep the running developer server separate. The static export was built in an isolated source copy and copied into `out/`. The tested commands were `npm run build`, `npm run build:pages`, `npm run lint`, `tsc --noEmit`, `npm run test:contact` and `node --test tests/showroom-portrait720.cjs`. Browser tests use Playwright Core through the existing `PLAYWRIGHT_CORE` override.
