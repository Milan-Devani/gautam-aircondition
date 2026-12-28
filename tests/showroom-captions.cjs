// Production regression check. The browser reads the actual displayed canvas
// frame, so a delayed decode cannot be mistaken for a caption timing error.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const url = process.argv[2] || "http://127.0.0.1:3472/";
assert(["localhost", "127.0.0.1"].includes(new URL(url).hostname));

const stops = [
  [1, "exterior"], [37, "entrance"], [71, null], [97, "brands"],
  [135, "tower"], [157, "split"], [182, null], [216, "airflow"],
  [232, "ducted"], [247, "cassette"], [265, "outdoor"], [301, "reception"],
];

async function check(page, frame, expected) {
  await page.evaluate(n => {
    const home = document.querySelector("#home");
    const travel = home.offsetHeight - home.querySelector("[data-showroom-stage]").offsetHeight;
    window.scrollTo({ top: home.offsetTop + travel * (n - 1) / 300, behavior: "instant" });
  }, frame);
  await page.waitForSelector(`#home canvas[data-frame="${frame}"]`);
  const state = await page.evaluate(() => {
    const active = [...document.querySelectorAll("[data-caption]:not([hidden])")];
    const controls = document.querySelectorAll("[data-tour-guide] > button, #home summary");
    const text = active[0]?.firstElementChild;
    const issues = [];
    for (const item of text?.children || []) {
      const range = document.createRange();
      range.selectNodeContents(item);
      for (const rect of range.getClientRects()) {
        if (rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight) {
          issues.push("clipped text");
        }
        for (const control of controls) {
          const box = control.getBoundingClientRect();
          if (rect.right > box.left && rect.left < box.right && rect.top < box.bottom && rect.bottom > box.top) {
            issues.push("control overlap");
          }
        }
      }
    }
    return { active: active.map(node => node.dataset.caption), issues };
  });
  assert.deepEqual(state, { active: expected ? [expected] : [], issues: [] }, "Frame " + frame);
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [width, height] of [[320,568], [390,844], [844,390], [768,1024], [1366,768], [1920,1080]]) {
      const touch = width < 1024;
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#home canvas[data-frame]");
      assert.equal(await page.locator("h1").count(), 1);
      assert.equal(await page.getByText("Developed by ZeroidTech", { exact: true }).count(), 1);
      for (const [frame, id] of [...stops, ...stops.slice().reverse()]) await check(page, frame, id);
      console.log(width, height, "passed forward and reverse");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
