// node tests/showroom-velocity.cjs LABEL http://127.0.0.1:3000/
// A fresh browser cache per speed, followed by a revisit in the same context.
// Observe the player's completed-draw marker once per animation callback.
// This estimates presentation opportunities, not physical display scanout.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const [label = "local", url = "http://127.0.0.1:3000/"] = process.argv.slice(2);
assert.match(label, /^[a-z0-9_-]+$/i);
const firstPaint = process.argv.includes("--first-paint");
const viewport = firstPaint ? {width:1913, height:912} : {width:1440, height:900};
const dir = path.join(__dirname, "../work/scroll/logs");
const file = path.join(dir, "velocity-" + label + ".json");
const report = { url, viewport, firstPaint, columns: ["ms", "drawnFrame", "scrollTarget", "rafTimestamp"], runs: [], errors: [] };
fs.mkdirSync(dir, { recursive: true });

// Runs in the page. No overrides of time, requestAnimationFrame, fetch,
// decoding, or canvas methods. No synchronous pixel readback inside a run.
function attach() {
  const track = document.querySelector("#home");
  const canvas = track.querySelector("canvas[data-frame]");
  const stage = track.querySelector("[data-showroom-stage]");
  const total = Number(track.querySelector("input[type=range]")?.max || 300);
  if (total !== 300) throw Error("Expected 301 showroom positions");
  const origin = track.getBoundingClientRect().top + scrollY;
  const travel = track.offsetHeight - stage.offsetHeight;
  if (travel <= 0) throw Error("Tour is not scrollable");
  const target = () => 1 + Math.round(300 * Math.min(1, Math.max(0, (scrollY - origin) / travel)));
  const nextPaint = () => new Promise(resolve => requestAnimationFrame(resolve));
  const sizes = new Set(), formats = new Set(), samples = [], inputs = [], turns = [];
  let start, end;
  function sample(raf) {
    const now = performance.now();
    const frame = Number(canvas.dataset.frame);
    if (document.hidden || !canvas.isConnected || !(frame >= 1 && frame <= 301)) {
      throw Error("Page hidden or frame marker missing");
    }
    sizes.add([canvas.width, canvas.height, Number(canvas.dataset.quality || canvas.width)].join("/"));
    formats.add(canvas.dataset.format || "unspecified");
    samples.push([now, frame, target(), raf]);
    return now;
  }
  async function finish(expected) {
    // Include the tail for landing and reversal checks only. Never count
    // delayed updates in the active-window throughput.
    let changed = end, now = end;
    do {
      now = sample(await nextPaint());
      const prev = samples.at(-2), last = samples.at(-1);
      if (prev[1] !== last[1] || prev[2] !== last[2]) changed = now;
      if (now - changed >= 250 && last[1] === last[2] && (!expected || last[2] === expected)) break;
    } while (now - end < 2500);
    return {
      start, end, samples, inputs, turns, expected: expected || target(), stableMs: now - changed,
      sizes: [...sizes], formats: [...formats], take: track.dataset.take, pipeline: canvas.dataset.pipeline, travel,
    };
  }
  async function sweep({ rate, stops }) {
    start = sample(await nextPaint());
    let from = 1, then = start;
    for (const to of stops) {
      const direction = Math.sign(to - from);
      if (then !== start) turns.push([then, direction]);
      const duration = Math.abs(to - from) * 1000 / rate;
      // Time controls distance. A missed callback cannot slow down the
      // benchmark. Issue the actual endpoint once before reversing.
      while (true) {
        const now = sample(await nextPaint());
        const t = Math.min(1, (now - then) / duration);
        const position = from + (to - from) * t;
        scrollTo({ top: origin + (position - 1) * travel / 300, behavior: "instant" });
        inputs.push([now, position]);
        if (t === 1) { then = now; from = to; break; }
      }
    }
    end = then;
    return finish(stops.at(-1));
  }
  let tick;
  const wheel = event => {
    const now = performance.now();
    if (!inputs.length) start = now;
    else if (Math.sign(inputs.at(-1)[1]) !== Math.sign(event.deltaY)) turns.push([now, Math.sign(event.deltaY)]);
    inputs.push([now, event.deltaY, event.isTrusted]);
  };
  return {
    sweep,
    startWheel() {
      const observe = time => { sample(time); tick = requestAnimationFrame(observe); };
      observe(performance.now());
      window.addEventListener("wheel", wheel, { passive: true, capture: true });
    },
    async finishWheel() {
      // Deliver any queued browser input before detaching.
      await nextPaint();
      await nextPaint();
      window.removeEventListener("wheel", wheel, true);
      cancelAnimationFrame(tick);
      if (!inputs.length || !inputs.every(i => i[2])) throw Error("Missing trusted wheel input");
      end = inputs.at(-1)[0];
      return finish();
    },
  };
}

function summarize(run) {
  const { start, end, samples, turns, expected } = run;
  const round = n => Math.round(n * 100) / 100;
  const p95 = values => values.length ? round(values.sort((a, b) => a - b)[Math.ceil(values.length * .95) - 1]) : null;
  const active = samples.filter(s => s[0] > start && s[0] <= end);
  const changes = samples.flatMap(([time, frame], i) => i && time > start && frame !== samples[i-1][1]
    ? [[time, frame - samples[i-1][1]]] : []);
  const shown = changes.filter(([t]) => t <= end);
  const boundaries = [start, ...shown.map(s => s[0]), end];
  const gaps = boundaries.slice(1).map((t,i) => t - boundaries[i]);
  const reversalsMs = turns.map(([time, dir], i) => {
    const next = turns[i+1]?.[0] || samples.at(-1)[0];
    const found = changes.find(([t, delta]) => t > time && t <= next && Math.sign(delta) === dir);
    return found ? round(found[0] - time) : null;
  });
  const last = samples.at(-1);
  const duration = end - start;
  return {
    activeMs: round(duration), callbackHz: round(1000 * active.length / duration),
    changes: shown.length, changesPerSecond: round(1000 * shown.length / duration),
    maxGapMs: round(Math.max(...gaps)), gapsOver50ms: gaps.filter(g => g > 50).length, gap95ms: p95(gaps),
    lag95Frames: p95(active.map(([,f,target]) => Math.abs(f - target))),
    firstChangeMs: changes.length ? round(changes[0][0] - start) : null,
    reversalsMs, missedTurns: reversalsMs.filter(t => t == null).length,
    expected, final: last[1], scrollTarget: last[2], tailMs: round(last[0] - run.stableMs - end),
    settled: last[1] === expected && last[2] === expected && run.stableMs >= 250,
    sizes: run.sizes, formats: run.formats,
  };
}

async function record(page, cache, rate, wheel) {
  const probe = await page.evaluateHandle(attach);
  let run;
  try {
    if (!wheel) {
      const stops = rate === 60 ? [301, 1] : [301, 130, 220, 1];
      run = await probe.evaluate((p, options) => p.sweep(options), { rate, stops });
    } else {
      await page.mouse.move(700, 435);
      await probe.evaluate(p => p.startWheel());
      for (const count of [8,-5,4,-3]) {
        for (let i = 0; i < Math.abs(count); i++) {
          await page.mouse.wheel(0, 120 * Math.sign(count));
          await page.waitForTimeout(24);
        }
      }
      run = await probe.evaluate(p => p.finishWheel());
    }
  } finally { await probe.dispose(); }
  const kind = wheel ? "wheel-after-sweep" : "sweep";
  const summary = summarize(run);
  report.runs.push({ cache, rate, kind, summary, run });
  console.log(cache, rate, kind, JSON.stringify(summary));
  const failures = [];
  if (!summary.settled) failures.push("landing");
  if (!summary.changes) failures.push("no motion");
  if (summary.sizes.some(v => v !== "1920/1080/1920")) failures.push("source or surface size");
  if (process.env.EXPECT_TOUR && run.take !== process.env.EXPECT_TOUR) failures.push("wrong tour");
  if (failures.length) report.errors.push([cache, rate, kind, ...failures]);
  fs.writeFileSync(file, JSON.stringify(report));
}

(async () => {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || "msedge"});
  report.browser = browser.version();
  try {
    for (const rate of [60,180]) {
      const context = await browser.newContext({viewport});
      try {
        for (const cache of ["cold","warm"]) {
          const page = await context.newPage();
          page.on("pageerror", e => report.errors.push(String(e)));
          page.on("response", r => {
            if (r.url().includes("/showroom/") && r.status() >= 400) report.errors.push([r.status(),r.url()]);
          });
          await page.goto(url, {waitUntil: "domcontentloaded"});
          await page.waitForSelector('#home canvas[data-frame="1"]');
          if (!firstPaint) await page.waitForTimeout(900);
          await record(page, cache, rate, false);
          if (rate === 180) await record(page, cache, rate, true);
          await page.close();
        }
      } finally { await context.close(); }
    }
    assert.deepEqual(report.errors, []);
  } finally {
    fs.writeFileSync(file, JSON.stringify(report));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
