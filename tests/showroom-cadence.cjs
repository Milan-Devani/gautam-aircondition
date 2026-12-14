// Lightweight production smoke and timing check without patching browser codecs or drawImage.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const {chromium} = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const url=process.argv[2]||"http://127.0.0.1:3000/";
const out="work/production/logs/onscreen.json";
const results=[];
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge"});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const cache of ['cold','warm']){
      await page.goto(url,{waitUntil:"domcontentloaded"});
      await page.waitForSelector(`#home[data-take="${process.env.EXPECT_TOUR || "front-16a5cd8e79"}"] canvas[data-frame="1"]`);
      await page.waitForTimeout(900);
      for(const rate of [60,30]){
        const run=await page.evaluate(async rate=>{
          const home=document.querySelector('#home');
          const c=home.querySelector('canvas[data-frame]');
          const distance=home.offsetHeight-home.querySelector('[data-showroom-stage]').offsetHeight;
          const count=300;
          const time=1000*count*2/rate;
          const samples=[];
          const changes=[];
          const observer=new MutationObserver(()=>changes.push([performance.now(),+c.dataset.frame]));
          observer.observe(c,{attributeFilter:["data-frame"]});
          const start=performance.now();
          await new Promise(done=>{
            function tick(now){
              const t=Math.max(0,now-start);
              const fraction=1-Math.abs(1-2*Math.min(1,t/time));
              samples.push([t,+c.dataset.frame,1+Math.round(count*scrollY/distance)]);
              if(t<=time) {scrollTo({top:fraction*distance,behavior:'instant'});requestAnimationFrame(tick)}
              else {scrollTo({top:0,behavior:'instant'});done()}
            }
            requestAnimationFrame(tick);
          });
          await new Promise(r=>setTimeout(r,500));
          observer.disconnect();
          return {samples,changes:changes.map(([t,f])=>[t-start,f]),time,last:c.dataset.frame,width:c.width};
        },rate);
        const active=run.changes.filter(v=>v[0]<=run.time);
        const frames=run.samples.filter(v=>v[0]<=run.time);
        const gaps=active.map((r,i)=>r[0]-(active[i-1]?.[0]||0));
        const q=values=>Math.round(values.sort((a,b)=>a-b)[Math.floor(values.length*.95)]*10)/10;
        const summary={cache,rate,changesPerSecond:active.length*1000/run.time,samplesPerSecond:frames.length*1000/run.time,
          gap95ms:q(gaps),maxGapMs:Math.round(Math.max(...gaps)),lag95:q(frames.map(v=>Math.abs(v[1]-v[2]))),
          firstMs:Math.round(active[0][0]),last:run.last,width:run.width,errors:[...errors]};
        console.log(JSON.stringify(summary));
        results.push({summary,run});
        fs.writeFileSync(out,JSON.stringify(results));
        assert.equal(run.last,'1');assert.equal(run.width,1920);assert.deepEqual(errors,[]);
      }
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
