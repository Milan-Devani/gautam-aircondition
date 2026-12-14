// Usage: node tests/showroom-motion.cjs http://127.0.0.1:3000/
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const assert = require("node:assert/strict");

(async function testMotion() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.argv[2] || "http://127.0.0.1:3000/", { waitUntil: "domcontentloaded" });
    const canvas = "#home canvas[data-frame]";
    await page.waitForSelector(canvas + "[data-frame='1']");
    await page.mouse.move(700, 435);
    await page.waitForTimeout(550);

    // Interrupt a real wheel step with a direct seek to the entrance.
    await page.evaluate(selector => {
      const surface = document.querySelector(selector);
      const track = surface.closest("#home");
      const origin = track.getBoundingClientRect().top + scrollY;
      const travel = track.offsetHeight - track.querySelector("[data-showroom-stage]").offsetHeight;
      const trial = window.motionTrial = { paints: [] };
      new MutationObserver(() => {
        const index = Number(surface.dataset.frame);
        trial.paints.push(index);
        if (!trial.notch && index > 1) {
          trial.notch = 1 + Math.round((scrollY - origin) / travel * 300);
          scrollTo({top:origin + travel * 36 / 300, behavior:"instant"});
        }
      }).observe(surface, { attributes: true, attributeFilter: ["data-frame"] });
    }, canvas);
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => {
      const target = 37;
      return target > window.motionTrial.notch && window.motionTrial.paints.at(-1) === target;
    }, undefined, { timeout: 8000 });
    await page.waitForTimeout(250);
    const { notch, paints } = await page.evaluate(() => window.motionTrial);
    console.log({ notch, paints });
    assert(paints[0] < notch, "An intermediate wheel frame should paint before the end of the notch");
    assert(paints.at(-1) > notch && paints.every((v, i) => !i || v > paints[i - 1]),
      "The interrupted wheel animation must never rewind the chapter seek");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForSelector("#home[data-static='true']");
    assert.equal(await page.locator(canvas).count(), 0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForSelector(canvas);
    assert.deepEqual(errors, []);
    console.log("Wheel interruption and reduced-motion toggle passed.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
