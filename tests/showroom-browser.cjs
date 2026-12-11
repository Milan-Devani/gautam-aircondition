const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || process.env.TEMP + "/gautam-redesign-browser/node_modules/playwright-core");

const url = process.env.SHOWROOM_TEST_URL || "http://127.0.0.1:3162/";
const expectVideo = process.env.SHOWROOM_TEST_VIDEO === "1";
const views = [
  { width: 1440, height: 900, size: "desktop" },
  { width: 390, height: 844, size: "mobile" },
];

async function openPage(browser, view, reducedMotion = "no-preference", webgl = false) {
  const { width, height, size } = view;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: size === "mobile", isMobile: size === "mobile", reducedMotion });
  await page.addInitScript(allowWebGL => {
    sessionStorage.setItem("gautam-branch-prompt-seen", "1");
    if (allowWebGL) return;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes("webgl") ? null : getContext.call(this, type, ...args);
    };
  }, webgl);
  return page;
}

async function waitForPoster(page) {
  await page.waitForFunction(() => {
    const image = document.querySelector("[data-showroom-still]");
    return image?.complete && image.naturalWidth > 0;
  });
}

async function waitForFrame(page, progress) {
  await page.waitForFunction(progress => {
    const video = document.querySelector("#home video");
    const frameTime = (Math.round(progress * (Math.round(video.duration * 30) - 1)) + 0.25) / 30;
    return video.paused && !video.seeking && video.readyState >= 2 && Math.abs(video.currentTime - frameTime) < 0.048;
  }, progress);
}

async function scroll(page, progress) {
  await page.evaluate(progress => {
    const track = document.getElementById("home");
    const stage = track.querySelector("[data-showroom-stage]");
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (track.offsetHeight - stage.offsetHeight) * progress, behavior: "instant" });
  }, progress);
}

async function verifySkip(page) {
  await page.getByRole("link", { name: "Explore the website" }).click();
  await waitForAbout(page);
}

async function waitForAbout(page) {
  await page.waitForFunction(() => {
    const about = document.getElementById("about");
    return location.hash === "#about" && document.activeElement === about && about.getBoundingClientRect().top < 120;
  });
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.SHOWROOM_TEST_BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const view of views) {
      const page = await openPage(browser, view);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const mediaRequests = [];
      page.on("request", request => {
        if (request.resourceType() === "media") mediaRequests.push(request.url());
      });
      assert.equal((await page.goto(url)).status(), 200);
      await waitForPoster(page);
      assert.equal(await page.locator("h1").innerText(), "Gautam Air Condition showroom");
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

      if (expectVideo) {
        await page.locator('[data-showroom-visual][data-mode="live"]').waitFor();
        assert.ok(mediaRequests.length > 0 && mediaRequests.every(request => request.includes(`walkthrough-${view.size}.`)));
        for (const progress of [0, 0.2, 0.65, 1, 0.32]) {
          await scroll(page, progress);
          await waitForFrame(page, progress);
          assert.ok(Math.abs((await page.locator("[data-showroom-stage]").boundingBox()).y) <= 2);
        }
        for (const progress of [0.85, 0.15, 0.47]) await scroll(page, progress);
        await waitForFrame(page, 0.47);
        await page.setViewportSize({ width: view.height, height: view.width });
        await scroll(page, 0.7);
        await waitForFrame(page, 0.7);
        if (view.size === "mobile") {
          await page.setViewportSize({ width: view.width, height: view.height });
          await scroll(page, 0);
          await waitForFrame(page, 0);
          const session = await page.context().newCDPSession(page);
          await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 150, y: 620 }] });
          for (const y of [580, 540, 500, 460, 420, 380, 340, 300]) {
            await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 150, y }] });
          }
          await page.waitForFunction(() => scrollY > 50 && document.querySelector("#home video").currentTime > 0.2, null, { timeout: 8000 });
          await session.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
          await session.detach();
          console.log("PASS mobile touch scrolling advances the paused video");
        }
      } else {
        await page.locator('#home[data-static="true"]').waitFor();
        assert.equal(mediaRequests.length, 0);
        if (process.env.SHOWROOM_SCREENSHOTS) {
          await page.screenshot({ path: path.join(process.env.SHOWROOM_SCREENSHOTS, `showroom-poster-${view.size}.png`) });
        }
      }
      await verifySkip(page);
      assert.deepEqual(errors, []);
      console.log(`PASS ${view.size} ${expectVideo ? "forward, reverse, rapid seeks and resize with WebGL disabled" : "poster"} and About handoff`);
      await page.close();
    }

    const reduced = await openPage(browser, views[1], "reduce");
    const reducedRequests = [];
    reduced.on("request", request => {
      if (request.resourceType() === "media") reducedRequests.push(request.url());
    });
    await reduced.goto(url);
    await waitForPoster(reduced);
    await reduced.locator('#home[data-static="true"]').waitFor();
    assert.equal(await reduced.locator("#home video").count(), 0);
    await verifySkip(reduced);
    assert.deepEqual(reducedRequests, []);
    console.log("PASS reduced motion skips all video requests");
    await reduced.close();

    if (!expectVideo) {
      const live = await openPage(browser, views[0], "no-preference", true);
      const images = new Set();
      live.on("response", response => {
        if (response.ok() && response.url().includes("/images/showroom/")) images.add(new URL(response.url()).pathname);
      });
      await live.goto(url, { waitUntil: "domcontentloaded" });
      await live.locator('[data-showroom-visual][data-mode="live"] canvas').waitFor({ timeout: 60000 });
      assert.equal(await live.locator("#home").getAttribute("data-presentation"), "shop");
      assert.ok(images.has("/images/showroom/gautam-storefront-poster.webp"));
      assert.ok(images.has("/images/showroom/gautam-showroom-interior.webp"));
      assert.equal(await live.locator("#home").getAttribute("data-static"), "false");
      await scroll(live, 0.72);
      await live.getByText("Model controls", { exact: true }).click();
      await live.getByRole("button", { name: "Front panel" }).waitFor();
      assert.equal(await live.getByRole("button", { name: "Front panel" }).getAttribute("aria-pressed"), "true");
      await live.getByRole("button", { name: "Explode" }).click();
      assert.equal(await live.getByRole("button", { name: "Explode" }).getAttribute("aria-pressed"), "true");
      await scroll(live, 0.23);
      await live.getByText("Model controls", { exact: true }).waitFor({ state: "hidden" });
      assert.ok(Math.abs((await live.locator("[data-showroom-stage]").boundingBox()).y) <= 2);
      await scroll(live, 0.99);
      await live.getByRole("link", { name: "Continue to the website" }).press("Enter");
      await waitForAbout(live);
      console.log("PASS photographic storefront and interior, sticky stage, controls, reverse scroll and About handoff");
      await live.close();
    } else {
      const delayed = await openPage(browser, views[0]);
      let releaseMedia;
      const waitForRelease = new Promise(resolve => { releaseMedia = resolve; });
      await delayed.route("**/media/showroom/*.mp4", async route => {
        await waitForRelease;
        await route.continue();
      });
      try {
        await delayed.goto(url, { waitUntil: "domcontentloaded" });
        await waitForPoster(delayed);
        await delayed.locator('[data-showroom-visual][data-mode="loading"]').waitFor();
        await verifySkip(delayed);
      } finally {
        releaseMedia();
      }
      await delayed.close();
      console.log("PASS poster and About handoff while video request is pending");

      const failed = await openPage(browser, views[0]);
      await failed.route("**/media/showroom/*.mp4", route => route.abort());
      await failed.goto(url);
      await failed.locator('[data-showroom-visual][data-mode="live"]').waitFor();
      assert.match(await failed.locator("#home video").evaluate(video => video.currentSrc), /walkthrough-desktop\.webm$/);
      await failed.route("**/media/showroom/*.webm", route => route.abort());
      await failed.reload();
      await waitForPoster(failed);
      await failed.locator('#home[data-static="true"]').waitFor();
      await verifySkip(failed);
      console.log("PASS fallback codec and poster when all video requests fail");
      await failed.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
