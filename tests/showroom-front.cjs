// Check the actual image-space boundaries of the storefront at first paint,
// on the live canvas and after reversing through the entrance.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const site = process.argv[2] || "http://127.0.0.1:3000/";
const front = process.env.EXPECT_TOUR || "front-16a5cd8e79";
const out = front === "front-16a5cd8e79" ? "work/phone/framing" : "work/front";
fs.mkdirSync(out, {recursive: true});

async function inspect(element) {
  return element.evaluate(node => {
    const style = getComputedStyle(node);
    const visual = node.closest("[data-showroom-visual]").getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const [x,y] = style.objectPosition.split(" ").map(parseFloat);
    const phone = innerWidth <= 844;
    const native = phone && node.closest("[data-native=true]");
    if (native) {
      const w=Number(node.currentSrc?.match(/\/(\d+)\/001.webp$/)?.[1])||node.naturalWidth||node.width;
      const h=node.currentSrc ? (innerWidth<innerHeight?w*16/9:w*9/16) : node.height;
      const scale=Math.max(rect.width/w,rect.height/h);
      return {native:true,w,h,fit:style.objectFit,x,y,top:(h-rect.height/scale)/2,
        bottom:(h+rect.height/scale)/2,visible:rect.width/scale/w,
        fill:Math.abs(rect.height-visual.height)<1 && Math.abs(rect.width-visual.width)<1};
    }
    if (style.objectFit !== (phone ? "contain" : "cover") || !Number.isFinite(y)) throw Error(style.objectPosition);
    // Express both resolutions in the same source-space coordinates.
    const scale = (phone ? Math.min : Math.max)(rect.width / 1920, rect.height / 1080);
    const left = rect.x + (rect.width - 1920 * scale) * x / 100;
    const top = rect.y + (rect.height - 1080 * scale) * y / 100;
    return {
      centerOffset: (left + 960*scale - visual.x - visual.width/2) / scale,
      left: (Math.max(visual.x, rect.x, 0) - left) / scale,
      right: (Math.min(visual.right, rect.right, innerWidth) - left) / scale,
      top: (Math.max(visual.y, rect.y, 0) - top) / scale,
      bottom: (Math.min(visual.bottom, rect.bottom, innerHeight) - top) / scale,
      y, sourceWidth: node.naturalWidth || node.width, width: innerWidth, height: innerHeight,
      fill: Math.abs(rect.height-visual.height)<1 && Math.abs(rect.width-visual.width)<1,
    };
  });
}

function check(view) {
  if(view.native){
    assert(view.fill && view.fit==='cover' && view.x===50 && view.y===50);
    if(view.h>view.w) assert(view.h*9===view.w*16 && view.visible>.84);
    else assert(view.w===1280 && view.h===720);
    return;
  }
  // Canopy at y=164, outer steps x=347..1573, mat ends at y=890.
  assert(Math.abs(view.centerOffset) < 2, JSON.stringify(view));
  assert.equal(view.sourceWidth,view.width <= 844 ? 1280 : 1920);
  if(view.width <= 844){
    assert(view.fill && view.left <= 1 && view.right >= 1919, JSON.stringify(view));
    assert(view.top <= 1 && view.bottom >= 1079, JSON.stringify(view));
  } else {
    assert(view.left <= 347 && view.right >= 1573, JSON.stringify(view));
    assert(view.top <= 163 && view.bottom >= 945, JSON.stringify(view));
  }
  assert.equal(view.y,view.width <= 844 ? 50 : 54);
}

(async()=>{
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || "msedge"});
  const report = [];
  try {
    for(const [width,height,dpr,reduce=false] of [[1913,912,1],[1530,730,1.25],[1920,1080,1],
      [1366,640,1],[2560,900,1],[1024,768,1],[390,844,2],[844,390,2],[1530,730,1.25,true]]) {
      const mobile = width <= 844;
      const tag = width + "x" + height + (reduce ? "-still" : "");
      const errors = [];
      const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,
        isMobile:mobile,hasTouch:mobile,reducedMotion:reduce ? "reduce":"no-preference"});
      page.on("pageerror",e=>errors.push(String(e)));
      page.on("response",r=>{if (r.status() >= 400 && r.url().includes("/showroom/")) errors.push(r.url())});
      await page.goto(site,{waitUntil:"domcontentloaded"});
      await page.waitForSelector('#home[data-take="'+front+'"]');
      const poster = page.locator("#home [data-showroom-still] img");
      await poster.evaluate(img=>img.decode());
      await page.evaluate(()=>document.fonts.ready);
      const still = await inspect(poster);
      const canvas = page.locator("#home canvas[data-frame]");
      if (reduce) {
        await page.waitForSelector("#home[data-static=true]");
        assert.equal(await canvas.count(),0);
      } else await page.waitForSelector('#home canvas[data-frame="1"]');
      const live = reduce ? null : await inspect(canvas);
      await page.locator('[data-tour-intro]').waitFor({state:'hidden'});
      await page.screenshot({path: out+"/opening-"+tag+".jpg", type:"jpeg",quality:94});
      check(still);
      if(live) {
        check(live);
        assert(Math.abs(still.bottom - live.bottom)<1);
        for(const f of [38,21,1]) {
          await page.evaluate(frame => {
            const home = document.querySelector("#home");
            const travel = home.offsetHeight - document.querySelector("[data-showroom-stage]").offsetHeight;
            scrollTo({top: home.getBoundingClientRect().top + scrollY + travel*(frame-1)/300,behavior:"instant"});
          },f);
          await page.waitForSelector('#home canvas[data-frame="'+f+'"]',{timeout:8000});
          const now = await inspect(canvas);
          if (mobile) check(now);
          else if (f === 38) assert.equal(now.y, width/height >= 2 ? 15 : 33);
          else if (f === 21) assert(now.y < 54 && now.y > 33);
          if (f === 1) check(now);
        }
      }
      assert.deepEqual(errors,[]);
      report.push({tag,dpr,still,live,errors});
      console.log(tag,"visible source rows",Math.round(still.top),Math.round(still.bottom));
      await page.close();
    }
  } finally {
    fs.writeFileSync(out+"/framing.json", JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
