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

    // Interrupt a real wheel step on its first painted frame. The chapter
    // button should win without a late animation reintroducing an old frame.
    await page.evaluate(selector => {
      const surface = document.querySelector(selector);
      const next = document.querySelector("button[aria-label='Next showroom view']");
      const slider = document.querySelector("input[aria-label='Showroom tour position']");
      const trial = window.motionTrial = { paints: [] };
      new MutationObserver(() => {
        const index = Number(surface.dataset.frame);
        trial.paints.push(index);
        if (!trial.notch && index > 1) {
          trial.notch = 1 + slider.valueAsNumber;
          next.click();
        }
      }).observe(surface, { attributes: true, attributeFilter: ["data-frame"] });
    }, canvas);
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => {
      const target = 1 + document.querySelector("input[aria-label='Showroom tour position']").valueAsNumber;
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
