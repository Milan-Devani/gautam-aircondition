// Browser compositor trace for the showroom. Keep only frame event counts,
// plus canvas changes and timing, to avoid persisting unrelated browser data.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const fs = require("node:fs");
const url = process.argv[2] || "http://127.0.0.1:3000/";
const output = __dirname+"/logs/";
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const cdp = await page.context().newCDPSession(page);
    const report = [];
    for(const cache of ["cold","warm"]){
      await page.goto(url,{waitUntil:"domcontentloaded"});
      await page.waitForSelector("#home canvas[data-frame='1']");
      await page.waitForTimeout(600);
      const counts = {};
      const timings = [];
      const listen = ({value})=>{
        for(const event of value){
          if(!["DrawFrame","BeginFrame","DroppedFrame","FramePresented","Commit","CompositeLayers","BeginMainThreadFrame"].includes(event.name)) continue;
          counts[event.name]=(counts[event.name]||0)+1;
          if(event.name==="DrawFrame")timings.push(event.ts/1000);
        }
      };
      cdp.on("Tracing.dataCollected",listen);
      await cdp.send("Tracing.start",{categories:"disabled-by-default-devtools.timeline.frame",transferMode:"ReportEvents"});
      const visual=await page.evaluate(async()=>{
        const surface = document.querySelector("#home canvas[data-frame]");
        const span = document.querySelector("#home").offsetHeight - innerHeight;
        const frames=[];
        const origin = performance.now();
        await new Promise(resolve=>{
          const step=now=>{
            const t=Math.max(0,now-origin);
            const position = (t<=5000?t:Math.max(0,10000-t))/5000;
            frames.push([t,Number(surface.dataset.frame),1+Math.round(scrollY/span*300)]);
            scrollTo({top:position*span,behavior:"instant"});
            if(t<10200)requestAnimationFrame(step);else resolve();
          };
          requestAnimationFrame(step);
        });
        const active=frames.filter(r=>r[0]<10000);
        const changes=active.filter((r,i)=>i!==0&&r[1]!==active[i-1][1]);
        const gaps=changes.slice(1).map((r,i)=>r[0]-changes[i][0]).sort((a,b)=>a-b);
        const lag=active.map(r=>Math.abs(r[2]-r[1])).sort((a,b)=>a-b);
        const p95=a=>Math.round(a[Math.floor(a.length*.95)]*10)/10;
        return {changes:changes.length,unique:new Set(active.map(r=>r[1])).size,positionLag95: p95(lag),
          visualGap95:p95(gaps),worstGap:Math.round(gaps.at(-1)),final:frames.at(-1)[1]};
      });
      const done=new Promise(resolve=>cdp.once("Tracing.tracingComplete",resolve));
      await cdp.send("Tracing.end");
      await done;
      cdp.off("Tracing.dataCollected",listen);
      timings.sort((a,b)=>a-b);
      const gaps=timings.slice(1).map((t,i)=>t-timings[i]).sort((a,b)=>a-b);
      const result={browser:browser.version(),cache,counts,visual,drawGap95:Math.round(gaps[Math.floor(gaps.length*.95)]*10)/10};
      report.push(result);
      console.log(result);
    }
    fs.writeFileSync(output+"trace.json",JSON.stringify(report,null,2));
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
