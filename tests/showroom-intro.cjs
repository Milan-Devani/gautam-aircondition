// Use a production build so the inline opening requests and worker are live.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const url = process.argv[2] || "http://127.0.0.1:3451/";
assert(["localhost", "127.0.0.1"].includes(new URL(url).hostname));
const dir = "work/scroll/logs/hdstream/";
fs.mkdirSync(dir, {recursive:true});

(async () => {
  const browser = await chromium.launch({ channel:"chrome" });
  try {
    for (const mode of ["desktop", "mobile", "lean"]) {
      const mobile = mode !== "desktop";
      const page = await browser.newPage(mobile ?
        {viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2} :
        {viewport:{width:1440,height:900}});
      const errors = [], files = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("request", req => {
        if (/\/showroom\/front-.*\.(bin|webp|h264)$/.test(req.url())) files.push(req.url());
      });
      await page.addInitScript(lean => {
        Object.defineProperty(navigator, "connection", {value:{effectiveType:lean?"3g":"4g",saveData:false}});
        if (lean) {
          Object.defineProperty(navigator, "deviceMemory", {value:2});
          Object.defineProperty(navigator, "hardwareConcurrency", {value:2});
        }
      }, mode === "lean");
      const intro = page.locator("[data-tour-intro]");
      const canvas = page.locator("#home canvas[data-frame]");
      const timer = (ms) => new Promise(resolve=>setTimeout(resolve,ms));
      await page.route("**/showroom/**/*.bin", async route => {
        await timer(160);
        await route.continue().catch(()=>{});
      });
      await page.goto(url,{waitUntil:"domcontentloaded"});
      if (mobile && await page.locator('#home[data-native="true"]').count()) {
        await canvas.waitFor({state:"visible"});
        assert.equal(await canvas.getAttribute("data-pipeline"),"portrait");
        assert.equal(await intro.isVisible(),false);
        assert.equal(files.length,0);
        assert.deepEqual(errors,[]);
        await page.close();
        continue;
      }
      await intro.waitFor({state:"visible",timeout:3000});
      await page.waitForFunction(()=>+document.querySelector("[data-tour-intro] [role=progressbar]").ariaValueNow > 5);
      await page.screenshot({path:dir+"intro-"+mode+".jpg",quality:92});
      await intro.waitFor({state:"hidden",timeout:5000});
      const snapshot = await canvas.evaluate(c=>({
        ms:Math.round(performance.now()), ...c.dataset, width:c.width,
        progress:document.querySelector("[data-tour-intro] [role=progressbar]").ariaValueNow
      }));
      console.log(mode,snapshot);
      assert.equal(snapshot.width,mobile ? 1280 : 1920);
      assert.equal(snapshot.pipeline,"worker");
      assert.equal(snapshot.progress,"100");
      assert(files.every(url=>mobile ? /-720-v1\/|\/small\//.test(url) : /-g6b\/|\/hd\//.test(url)));
      if (mobile) {
        const fit = ()=>canvas.evaluate(c=>[getComputedStyle(c).objectFit,c.dataset.frame]);
        assert.deepEqual(await fit(),["contain","1"]);
        await page.getByRole("button",{name:"Fill screen"}).tap();
        assert.deepEqual(await fit(),["cover","1"]);
        await page.getByRole("button",{name:"Show full view"}).tap();
        assert.deepEqual(await fit(),["contain","1"]);
      }
      await page.waitForSelector('#home canvas[data-buffered="301"]');
      await page.reload({waitUntil:"domcontentloaded"});
      assert.equal(await intro.isVisible(),false);
      await page.waitForSelector('#home canvas[data-buffered="301"]');
      await page.evaluate(()=>localStorage.clear());
      // Hold the transport while exercising manual dismissal. An immediate
      // packet failure would correctly dismiss the intro before we can tap.
      await page.route("**/showroom/**/*.bin", async route => {
        await timer(1500);
        await route.abort().catch(()=>{});
      });
      await page.evaluate(async()=>{for(const key of await caches.keys()) if(key.startsWith("showroom-"))await caches.delete(key)});
      await page.reload({waitUntil:"domcontentloaded"});
      await intro.waitFor({state:"visible",timeout:3000});
      if(mobile) await page.getByRole("button",{name:"Enter now"}).tap();
      else await page.mouse.wheel(0,120);
      await intro.waitFor({state:"hidden", timeout:1000});
      if (!mobile) assert((await page.evaluate(()=>scrollY)) > 0);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
