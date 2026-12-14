// Measure visible *source changes* separately from browser refresh callbacks.
// Usage: node tests/showroom-wheel.cjs label http://127.0.0.1:3000/
const {chromium} = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const [label="check", url="http://127.0.0.1:3000/"] = process.argv.slice(2);
const dir = "work/scroll/logs/";
fs.mkdirSync(dir, {recursive:true});

(async function measure() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [], samples = [];
    page.on("pageerror", err => errors.push(err.message));
    for (const cache of ["cold","warm"]) {
      await page.goto(url, {waitUntil:"domcontentloaded"});
      await page.waitForSelector("#home canvas[data-frame='1']");
      await page.mouse.move(700,435);
      await page.waitForTimeout(550);
      await page.evaluate(() => {
        const canvas = document.querySelector("#home canvas[data-frame]");
        const travel = document.querySelector("#home").offsetHeight - document.querySelector("[data-showroom-stage]").offsetHeight;
        const frame = () => +canvas.dataset.frame;
        const position = () => 1 + Math.round(300 * scrollY / travel);
        const trial = window.trial = {events:[], draws:[], scroll:[], frame, position};
        window.addEventListener("wheel", e => trial.events.push([performance.now(), e.deltaY, frame(), e.isTrusted]), {passive:true, capture:true});
        window.addEventListener("scroll", () => trial.scroll.push([performance.now(),position()]), {passive:true});
        new MutationObserver(() => trial.draws.push([performance.now(), frame(), canvas.width]))
          .observe(canvas, {attributes:true, attributeFilter:["data-frame"]});
      });
      for (const [name,steps,interval] of [
        ["first",[120]],["second",[120]],["back",[-120]],["home",[-120]],
        ["continuous",[120,120,120,120,120,120,120,120],88],
        ["reversal",[-120,-120,120,120,-120,120,-120,-120],45],
        ["return",[-120,-120,-120,-120,-120,-120],90],
      ]) {
        await page.evaluate(() => {trial.draws.length = trial.scroll.length = trial.events.length = 0});
        for (const step of steps) {
          await page.mouse.wheel(0,step);
          if (interval) await page.waitForTimeout(interval);
        }
        await page.waitForTimeout(330);
        const sample = await page.evaluate(() => {
          const {events,draws,scroll,position,frame} = trial;
          const gaps = draws.slice(1).map(([time],i) => time - draws[i][0]);
          return {events,draws,scroll,final:frame(),target:position(),changes:draws.length,
            firstMs:Math.round(draws[0]?.[0]-events[0][0]),
            tailMs:Math.round(draws.at(-1)?.[0]-events.at(-1)[0]),
            maxGapMs:Math.round(Math.max(0,...gaps))};
        });
        samples.push({cache,name,...sample});
        console.log(cache,name,sample.changes,sample.firstMs,sample.tailMs,sample.maxGapMs,sample.final,sample.target);
      }
      await page.evaluate(() => scrollTo({top:0,behavior:"instant"}));
    }
    fs.writeFileSync(dir+"wheel-"+label+".json", JSON.stringify({version:browser.version(),samples,errors},null,2));
    assert.deepEqual(errors,[]);
    for (const s of samples) {
      assert.equal(s.final,s.target,s.name);
      assert(s.events.every(event=>event[3]));
      assert(s.draws.every(draw=>draw[2]===1920));
      if (s.events.length===1) {
        const dir = Math.sign(s.events[0][1]);
        assert(s.draws.every((draw,i)=>dir*(draw[1]-(s.draws[i-1]?.[1]??s.events[0][2]))>0));
        if (process.env.CHECK_STEPS) assert(s.changes >= 5, s.name+" skipped too many intermediate views");
      }
    }
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
