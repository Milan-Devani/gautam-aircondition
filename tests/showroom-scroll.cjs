// Run against a local production build. No form submissions or external input services.
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const fs = require("node:fs");
const [tag, url, ...devices] = process.argv.slice(2);
const dir = "work/scroll/logs/";
fs.mkdirSync(dir, {recursive:true});
const q = (values,p=.95) => values.sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))] || 0;
const round = n => Math.round(n*10)/10;
async function test(browser,device){
  const touch = ["mobile","tablet"].includes(device);
  const [width,height] = device==="mobile"?[390,844]:device==="tablet"?[820,1180]:[1440,900];
  const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
  const session = await page.context().newCDPSession(page);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{if(r.status()>=400 && r.url().includes("/showroom/"))errors.push(r.url())});
  await session.send("Performance.enable");
  if(device==="slow"){
    await session.send("Network.enable");
    await session.send("Network.emulateNetworkConditions",{offline:false,latency:75,downloadThroughput:1250000,uploadThroughput:500000,connectionType:"cellular4g"});
    await session.send("Emulation.setCPUThrottlingRate",{rate:2});
  }
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(4000);
    const stats=window.trial={long:[],lcp:0,shifts:0,events:[],input:[],scroll:[],samples:[]};
    for(const type of ["longtask","largest-contentful-paint","layout-shift","event"]){
      new PerformanceObserver(list=>{for(const e of list.getEntries()){
        if(type==="longtask")stats.long.push([e.startTime,e.duration]);
        if(type==="largest-contentful-paint")stats.lcp=e.startTime;
        if(type==="layout-shift" && !e.hadRecentInput)stats.shifts+=e.value;
        if(type==="event"&&e.interactionId)stats.events.push([e.name,e.duration]);
      }}).observe({type,buffered:true,durationThreshold:16});
    }
    for(const key of ["wheel","touchmove","keydown"])window.addEventListener(key,e=>{
      stats.input.push([performance.now(),key,e.deltaY,e.isTrusted]);
    },{passive:true,capture:true});
    window.addEventListener("scroll",()=>stats.scroll.push([performance.now(),scrollY]),{passive:true});
    window.begin=()=>{
      const track=document.querySelector("#home"),canvas=track.querySelector("canvas[data-frame]");
      const limit=track.offsetHeight-innerHeight;
      function take(t){
        stats.samples.push([t,scrollY,Math.max(1,Math.min(301,1+Math.round(scrollY/limit*300))),+canvas.dataset.frame,canvas.dataset.quality || canvas.width,performance.memory.usedJSHeapSize]);
        window.raf=requestAnimationFrame(take);
      }
      take(performance.now());
    }
  });
  for (const cache of (device==="slow" || device==="tablet"?["cold"]:["cold","warm"])){
    await page.goto(url,{waitUntil:"domcontentloaded",timeout:60000});
    await page.waitForSelector("#home canvas[data-frame]",{timeout:35000});
    await page.waitForTimeout(500);
    if(cache==="cold")await page.screenshot({path:dir+tag+"-"+device+".png"});
    await page.evaluate(()=>window.begin());
    const spans=[];
    const time=()=>page.evaluate(()=>performance.now());
    async function action(label,callback,pause=370){
      const start=await time();
      await callback();
      const released=await time();
      await page.waitForTimeout(pause);
      spans.push({label,start,released,end:await time()});
    }
    if(touch){
      async function drag(direction,n){
        let y=direction>0?height*.79:height*.21;
        const send=(type,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:width*.49,y}]:[]});
        await send("touchStart",y);
        for(let i=1;i<=n;i++){
          await send("touchMove",y-direction*height*.55*Math.sin(i/n*Math.PI/2));
          await page.waitForTimeout(12);
        }
        await send("touchEnd");
      }
      await action("drag",()=>drag(1,29));
      await action("swipe",async()=>{await drag(1,10);await drag(1,12);await drag(-1,12)},650);
      await action("reverse",()=>drag(-1,25),600);
    } else {
      await page.mouse.move(690,480);
      await action("wheel",()=>page.mouse.wheel(0,120),540);
      await action("trackpad-like",async()=>{
        for(const step of [...Array(34).fill(11),...Array(18).fill(-8),...Array(21).fill(15)])await page.mouse.wheel(0,step)
      });
      await action("fast-trackpad",async()=>{
        for(const step of [...Array(18).fill(75),...Array(18).fill(-75)])await page.mouse.wheel(0,step);
      },650);
      await action("flick",async()=>{
        for(const step of [300,340,360,370,330,310,280,220,-430,-390,-360,-330,-300,-250,290,290,260,-380,-320,-300])await page.mouse.wheel(0,step);
      },700);
      await action("keyboard",()=>page.keyboard.press("PageDown"),650);
    }
    const perf=await session.send("Performance.getMetrics");
    const stats=await page.evaluate(()=>{
      cancelAnimationFrame(window.raf);
      const imgs=performance.getEntriesByType("resource").filter(r=>r.name.includes("/showroom/"));
      return {...trial,network:imgs.map(r=>[r.name,r.transferSize,r.duration]),size:imgs.reduce((s,r)=>s+r.transferSize,0)};
    });
    const brief=spans.map(({label,start,released,end})=>{
      const v=stats.samples.filter(r=>r[0]>=start&&r[0]<=end);
      const d=v.slice(1).map((r,i)=>r[0]-v[i][0]);
      const input=stats.input.find(r=>r[0]>=start)?.[0]||start;
      const scroll=stats.scroll.find(r=>r[0]>=start)?.[0];
      const first=v.find(r=>r[3]!==v[0][3])?.[0];
      const moving=v.filter((r,i)=>i && (r[1]!==v[i-1][1] || r[2]!==r[3]));
      const pos=v.at(-1)[2];
      const lastWrong=v.findLast(r=>r[3]!==pos);
      const refresh = q(d.slice(),.2)<11 ? 1000/120 : 1000/60;
      return {label,hz:round(1000*d.length/(v.at(-1)[0]-v[0][0])),p95:round(q(d)),refreshMs:round(refresh),missed:d.reduce((s,t)=>s+Math.max(0,Math.round(t/refresh)-1),0),
        scrollMs:round(scroll-input),pictureMs:round(first-input),lag95:q(moving.map(r=>Math.abs(r[2]-r[3]))),tailMs:round(Math.max(0,(lastWrong?.[0]||0)-released)),settled:v.at(-1)[3]===pos,position:pos};
    });
    const summary={device,cache,version:browser.version(),lcp:stats.lcp,cls:stats.shifts,events:stats.events.length,peakHeap:Math.max(...stats.samples.map(r=>r[5])),tasks:stats.long.length,bytes:stats.size,errors,brief};
    console.log(JSON.stringify(summary));
    fs.writeFileSync(dir+tag+"-"+device+"-"+cache+".json",JSON.stringify({summary,stats,spans,perf}));
    if(cache==="cold")await page.screenshot({path:dir+tag+"-"+device+"-end.png"});
    await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  }
  await page.context().close();
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:["--enable-precise-memory-info","--enable-unsafe-swiftshader"]});
 try{for(const device of devices)await test(browser,device)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
