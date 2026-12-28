// Exercise the production poster independently of the packet buffer.
// Usage: PLAYWRIGHT_CORE=... node tests/showroom-intro.cjs http://127.0.0.1:3472/
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const url = process.argv[2] || "http://127.0.0.1:3451/";
assert(["localhost", "127.0.0.1"].includes(new URL(url).hostname));

(async () => {
  const browser = await chromium.launch();
  try {
    for (const mode of ["desktop", "mobile", "lean"]) {
      const mobile = mode !== "desktop";
      const page = await browser.newPage(mobile ?
        {viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2} :
        {viewport:{width:1440,height:900}});
      const errors = [], files = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("request", req => {
        if (/\/showroom\/.*\/001\.webp$/.test(req.url())) files.push(req.url());
      });
      if (mode === "lean") await page.addInitScript(() => {
        Object.defineProperty(navigator, "deviceMemory", {value:2});
        Object.defineProperty(navigator, "hardwareConcurrency", {value:2});
      });

      let releasePoster, releaseBuffer;
      const poster = new Promise(resolve => { releasePoster = resolve; });
      const buffer = new Promise(resolve => { releaseBuffer = resolve; });
      await page.route("**/showroom/**/001.webp", async route => {
        await poster;
        await route.continue().catch(() => {});
      });
      await page.route("**/showroom/**/*.bin", async route => {
        await buffer;
        await route.continue().catch(() => {});
      });
      await page.goto(url, {waitUntil:"domcontentloaded"});
      const opening = page.locator('[data-caption="exterior"]');
      await opening.waitFor({state:"visible"});
      assert.match(await opening.textContent(), /Leave the heat outside/);
      assert.equal(await page.locator("[data-tour-intro]").count(), 0);
      const photo = page.locator("[data-showroom-still] img");
      assert.equal(await photo.getAttribute("data-skeleton-image"), "loading");
      releasePoster();
      await page.waitForSelector('[data-showroom-still] img[data-skeleton-image="settled"]');
      assert.equal(files.length, 1);
      assert(await opening.isVisible());
      if (mode === "lean") assert(await page.locator("[data-tour-copy][data-lean]").count());
      releaseBuffer();
      const canvas = page.locator("#home canvas[data-frame]");
      await canvas.waitFor({state:"visible"});
      if (mobile) assert.equal(await canvas.getAttribute("data-pipeline"), "portrait");
      else {
        assert.equal(await canvas.getAttribute("width"), "1920");
        assert.equal(await canvas.getAttribute("data-pipeline"), "worker");
        await page.waitForSelector('#home canvas[data-buffered="301"]');
      }
      await page.reload({waitUntil:"domcontentloaded"});
      await canvas.waitFor({state:"visible"});
      assert(await opening.isVisible());
      assert.deepEqual(errors, []);
      console.log(mode, "poster, skeleton, buffer and refresh passed");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
