// node tests/showroom-phone.cjs LABEL http://127.0.0.1:3000/
// Device emulation. Count completed canvas frame changes, not just animation callbacks.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const [label = "local", url = "http://127.0.0.1:3000/"] = process.argv.slice(2);
assert.match(label, /^[a-z0-9_-]+$/i);
const out = path.join(__dirname, "../work/phone", label);
fs.mkdirSync(out, { recursive: true });
const report = { url, columns: ["ms", "drawnFrame", "scrollTarget", "rafTime"], runs: [], views: [], errors: [] };
const save = () => fs.writeFileSync(path.join(out, "results.json"), JSON.stringify(report));
const stage = "#home [data-showroom-visual]";
const frame = n => stage + ' canvas[data-frame="' + n + '"]';

function install() {
  const home = document.querySelector("#home");
  const canvas = home.querySelector("canvas[data-frame]");
  const origin = home.getBoundingClientRect().top + scrollY;
  const travel = home.offsetHeight - home.querySelector("[data-showroom-stage]").offsetHeight;
  if (!(travel > 0)) throw Error("Missing sticky tour");
  const seek = f => scrollTo({ top: origin + travel * (f - 1) / 300, behavior: "instant" });
  const target = () => Math.max(1, Math.min(301, 1 + Math.round((scrollY - origin) * 300 / travel)));
  const next = () => new Promise(resolve => requestAnimationFrame(resolve));
  const samples = [], turns = [], sources = new Set(), touch = [];
  let start, end, raf;
  function sample(t) {
    const ms = performance.now();
    const f = +canvas.dataset.frame;
    if (document.hidden || !canvas.isConnected || !Number.isInteger(f) || f < 1 || f > 301)
      throw Error("Invalid visible frame " + f);
    samples.push([ms, f, target(), t]);
    sources.add([canvas.width, canvas.height, canvas.dataset.quality || canvas.width].join("/"));
    return ms;
  }
  async function settle() {
    let stable = end, now;
    do {
      now = sample(await next());
      const a = samples.at(-2), b = samples.at(-1);
      if (a[1] !== b[1] || a[2] !== b[2]) stable = now;
      if (b[1] === b[2] && now - stable >= 250) break;
    } while (now - end < 3000);
    return { start, end, samples, turns, touch, sources: [...sources], stableMs: now - stable,
      pipeline: canvas.dataset.pipeline, take: home.dataset.take };
  }
  const onMove = e => touch.push([performance.now(), e.touches[0].clientY, e.isTrusted]);
  return {
    seek,
    async sweep(rate) {
      start = sample(await next());
      let from = 1, then = start;
      for (const to of rate === 60 ? [301, 1] : [301, 130, 220, 1]) {
        if (from !== 1) turns.push([then, Math.sign(to - from)]);
        const duration = Math.abs(to - from) * 1000 / rate;
        while (true) {
          const now = sample(await next());
          const p = Math.min(1, (now - then) / duration);
          seek(from + (to - from) * p);
          if (p === 1) { then = now; from = to; break; }
        }
      }
      end = then;
      return settle();
    },
    beginTouch() {
      window.addEventListener("touchmove", onMove, { capture: true, passive: true });
      const observe = t => { sample(t); raf = requestAnimationFrame(observe); };
      raf = requestAnimationFrame(observe);
    },
    async endTouch() {
      await next();
      cancelAnimationFrame(raf);
      window.removeEventListener("touchmove", onMove, true);
      if (touch.length < 2 || touch.some(row => !row[2])) throw Error("Missing browser touch events");
      start = touch[0][0];
      end = touch.at(-1)[0];
      let direction = 1;
      for (let i=1; i<touch.length; i++) {
        const nextDir = Math.sign(touch[i-1][1] - touch[i][1]);
        if (nextDir && nextDir !== direction) {
          turns.push([touch[i][0], nextDir]);
          direction = nextDir;
        }
      }
      return settle();
    },
  };
}

function record(cache, rate, run) {
  const { start, end, samples, turns } = run;
  const active = samples.filter(([t]) => t > start && t <= end);
  const changes = samples.flatMap(([t, f], i) => i && t > start && f !== samples[i-1][1]
    ? [[t, Math.sign(f - samples[i-1][1])]] : []);
  const shown = changes.filter(([t]) => t <= end);
  const times = [start, ...shown.map(([t]) => t), end];
  const gaps = times.slice(1).map((v, i) => v - times[i]);
  const round = x => Math.round(x * 100) / 100;
  const p95 = arr => round(arr.sort((a,b) => a-b)[Math.ceil(arr.length * .95) - 1]);
  const reverseMs = turns.map(([t, dir], i) => {
    const match = changes.find(([ts, d]) => ts > t && ts <= (turns[i+1]?.[0] || samples.at(-1)[0]) && dir === d);
    return match ? round(match[0] - t) : null;
  });
  const last = samples.at(-1);
  const summary = { cache, rate, pipeline: run.pipeline, changesPerSecond: round(shown.length * 1000 / (end-start)),
    callbackHz: round(active.length * 1000 / (end-start)), gap95ms: p95(gaps), maxGapMs: round(Math.max(...gaps)),
    lag95Frames: p95(active.map(([,f,t]) => Math.abs(f-t))), reverseMs,
    firstChangeMs: shown.length ? round(shown[0][0] - start) : null,
    target: last[2], final: last[1], settled: last[2] === last[1] && run.stableMs >= 250, sources: run.sources };
  report.runs.push({summary, run});
  console.log(JSON.stringify(summary));
  save();
  assert(summary.settled && shown.length && !reverseMs.includes(null), "Motion or landing failed");
  if (run.pipeline === 'portrait') {
    for (const dim of run.sources) {
      const [w,h,q]=dim.split('/').map(Number);
      assert([360,540,720,900,1080].includes(w) && w*16===h*9 && q===w);
    }
  } else assert.deepEqual(run.sources, ["1280/720/1280"]);
  if (typeof rate === "number") assert.equal(last[1], 1);
  else assert(shown.some(([,d]) => d === 1), "No forward touch movement");
  if (process.env.EXPECT_TOUR) assert.equal(run.take, process.env.EXPECT_TOUR);
}

async function inspect(page, n) {
  await page.waitForSelector(frame(n), { timeout: 7000 });
  const view = await page.locator(stage).evaluate((root, n) => {
    const header = document.querySelector('nav[aria-label="Main navigation"]').getBoundingClientRect();
    const canvas = root.querySelector("canvas[data-frame]");
    const css = getComputedStyle(canvas);
    const r = canvas.getBoundingClientRect();
    return { n, width: innerWidth, height: innerHeight, header: header.bottom,
      edges: [r.left, r.top-header.bottom, innerWidth-r.right, innerHeight-r.bottom],
      fit: css.objectFit, focus: css.objectPosition, filter: css.filter, player:canvas.dataset.pipeline };
  }, n);
  report.views.push(view);
  if ([1,71,97,157,182,216,247,265,301].includes(n)) {
    await page.screenshot({path: path.join(out, view.width + "-" + n + ".jpg"), type:"jpeg", quality:94});
  }
  assert(view.edges.every(v => Math.abs(v) <= 2), JSON.stringify(view));
  assert.equal(view.fit, view.player==='portrait' ? "cover" : "contain");
  assert.equal(view.filter, "none");
  const region = page.locator(stage);
  assert.equal(await region.locator('input[type="range"]:visible, [aria-label*="showroom view"]:visible').count(), 0);
  assert(!/Showroom tour|Glass storefront|Continue to the website/i.test(await region.innerText()));
  assert(await region.getByRole("button", {name:/Explore showroom/i}).isVisible());
}

(async () => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || "msedge"});
  report.browser = browser.version();
  try {
    for (const rate of [60,180]) {
      const context = await browser.newContext({viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true});
      for (const cache of ["cold","warm"]) {
        const page = await context.newPage();
        page.on("pageerror", e => report.errors.push(e.message));
        page.on("response", r => { if (r.url().includes("/showroom/") && r.status() >= 400) report.errors.push(r.url()); });
        await page.goto(url, {waitUntil:"domcontentloaded"});
        await page.waitForSelector(frame(1));
        await page.locator('[data-tour-intro]').waitFor({state:'hidden'});
        const probe = await page.evaluateHandle(install);
        record(cache, rate, await probe.evaluate((p, r) => p.sweep(r), rate));
        if (rate === 180) {
          const session = await context.newCDPSession(page);
          const send = (type, y) => session.send("Input.dispatchTouchEvent", {type, touchPoints:y ? [{ x:190, y }] : []});
          for (const [kind,step,span,cycles] of [["touch",22,22,1],["fast-touch",48,12,2]]) {
            await probe.evaluate(p => p.seek(1));
            await page.waitForSelector(frame(1));
            const finger = await page.evaluateHandle(install);
            await finger.evaluate(p => p.beginTouch());
            await send("touchStart", 710);
            for (let i = 1; i <= 2 * span * cycles; i++) {
              const phase = i % (2 * span);
              await send("touchMove", 710 - Math.min(phase, 2 * span - phase) * step);
              await page.waitForTimeout(8);
            }
            await send("touchEnd");
            const trace = await finger.evaluate(p => p.endTouch());
            assert.equal(trace.turns.length, cycles * 2 - 1);
            record(cache, kind, trace);
            await finger.dispose();
          }
          await session.detach();
          if (cache === "warm") {
            for (const n of [1,37,55,71,97,121,135,157,182,216,232,247,265,301,1]) {
              await probe.evaluate((p, f) => p.seek(f), n);
              await inspect(page, n);
            }
            await page.setViewportSize({width:527,height:803});
            await page.waitForFunction(() => innerWidth === 527);
            await inspect(page, 1);
          }
        }
        await page.close();
      }
      await context.close();
    }
    assert.deepEqual(report.errors, []);
  } catch (e) {
    report.errors.push(e.message);
    throw e;
  } finally {
    save();
    await browser.close();
  }
})().catch(e => {console.error(e); process.exitCode = 1;});
