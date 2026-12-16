const {chromium}=require(process.env.PLAYWRIGHT_CORE||"playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const url=process.argv[2],label=process.argv[3]||"resilience";
const dir="work/portrait/";
fs.mkdirSync(dir,{recursive:true});
const report={};
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:!process.env.WINDOW,args:["--enable-precise-memory-info"]});
 const ctx=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}});
 try{
  const p=await ctx.newPage();
  const errors=[];
  p.on("pageerror",err=>errors.push(err.message));
  const session=await ctx.newCDPSession(p);
  await session.send("Performance.enable");
  await p.addInitScript(()=>{
    const w=window;
    w.samples={events:[],cls:0,hidden:0,paints:[]};
    document.addEventListener('visibilitychange',()=>{if(document.hidden) w.samples.hidden++});
    for(const type of ["event","layout-shift"]){
      new PerformanceObserver(entries=>{
        for(const e of entries.getEntries()){
          if(e.entryType==='layout-shift'&&!e.hadRecentInput)w.samples.cls+=e.value;
          if(e.interactionId)w.samples.events.push([e.name,e.duration]);
        }
      }).observe({type,buffered:true,durationThreshold:16});
    }
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(...args){
      if(this.canvas.closest('#home'))w.samples.paints.push([performance.now(),this.canvas.width,this.canvas.height]);
      return draw.apply(this,args)
    };
  });
  const selector='#home canvas[data-pipeline="portrait"]';
  const to=async(n)=>{
   await p.evaluate(n=>{const track=document.querySelector('#home'),span=track.offsetHeight-track.querySelector('[data-showroom-stage]').offsetHeight;
     scrollTo({top:scrollY+track.getBoundingClientRect().top+(n-1)*span/300,behavior:"instant"})},n);
  };
  const wait=n=>p.waitForSelector(selector+'[data-frame="'+n+'"]',{timeout:7500});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await wait(1);
  // Let native keyboard smooth scrolling finish before the scripted seek.
  await p.evaluate(()=>{window.pageDownDone=new Promise(resolve=>window.addEventListener('scrollend',()=>resolve(true),{once:true}))});
  await p.keyboard.press("PageDown");
  await p.waitForFunction(()=>scrollY>20);
  await p.evaluate(()=>window.pageDownDone);
  await to(97);await wait(97);
  const other=await ctx.newPage();
  await other.bringToFront();
  await p.waitForTimeout(500);
  await p.bringToFront();await other.close();
  await wait(97);
  await to(135);await wait(135);
  await p.getByRole("button",{name:"Explore showroom"}).tap();
  await p.waitForSelector("dialog[open]");
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog[open]",{state:"hidden"});
  const heaps=[];
  for(let pass=0;pass<4;pass++){
    for(const stop of [1,55,97,135,182,247,265,301,247,182,135,97,55,1]){
      await to(stop);await wait(stop);
    }
    await p.waitForTimeout(250);
    await session.send("HeapProfiler.collectGarbage");
    heaps.push((await session.send("Performance.getMetrics")).metrics.find(m=>m.name==="JSHeapUsedSize").value);
  }
  report.heaps=heaps;
  const info=await p.evaluate(()=>window.samples);
  report.hidden=info.hidden;
  report.interactions=info.events;
  report.cls=info.cls;
  report.paints=info.paints.length;
  assert(info.paints.every(([,w,h])=>w*16===h*9));
  await p.close();
  const f=await ctx.newPage();
  f.on("pageerror",err=>errors.push(err.message));
  await f.addInitScript(()=>{Object.defineProperty(window,"Worker",{value:undefined});Object.defineProperty(window,"createImageBitmap",{value:undefined})});
  let failures=0;
  await f.route("**/182.bin",route=>route.abort());
  await f.route("**/182.webp",route=>{if(++failures===1)return route.abort();return route.continue()});
  await f.goto(url,{waitUntil:'domcontentloaded'});
  await f.waitForSelector(selector+'[data-frame="1"]');
  await f.evaluate(()=>{
    const h=document.querySelector("#home");
    const span=h.offsetHeight-h.querySelector("[data-showroom-stage]").offsetHeight;
    scrollTo({top:scrollY+h.getBoundingClientRect().top+span*181/300,behavior:"instant"});
  });
  await f.waitForSelector(selector+'[data-frame="182"]',{timeout:8000});
  report.retries=failures-1;
  assert.equal(report.retries,1);
  assert.deepEqual(errors,[]);
  report.passed=true;
  console.log(report);
 }finally{
   fs.writeFileSync(dir+label+'.json',JSON.stringify(report,null,2));
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1})
