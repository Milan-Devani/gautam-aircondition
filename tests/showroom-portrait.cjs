// Usage: node tests/showroom-portrait.cjs URL label [views|performance|baseline|frames]
const assert = require('node:assert/strict');
const fs=require('node:fs');
const engines=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const engine=process.env.QA_ENGINE||'chromium';
const [url,label,mode='views']=process.argv.slice(2);
// QA_CPU=1 QA_PACKET_DELAY=250 reproduces an edge round trip longer
// than the player takes to scroll past 24 source frames at full speed.
const packetDelay=Number(process.env.QA_PACKET_DELAY||0);
const dir='work/portrait/';
fs.mkdirSync(dir,{recursive:true});
const report={url,label,mode,tests:[]};
const save=()=>fs.writeFileSync(dir+label+'.json',JSON.stringify(report,null,2));
const views=[[320,568],[360,640],[360,800],[375,667],[390,844],[393,852],[412,915],[430,932]];
const canvas='#home canvas[data-frame]';
const measure=()=>{
  const data=window.tourStats={lcp:0,cls:0,long:[],events:[]};
  for(const type of ['largest-contentful-paint','layout-shift','longtask','event']){
    if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;
    new PerformanceObserver(list=>{
      for(const e of list.getEntries()){
        if(type==='largest-contentful-paint')data.lcp=e.startTime;
        if(type==='layout-shift'&&!e.hadRecentInput)data.cls+=e.value;
        if(type==='longtask')data.long.push(Math.round(e.duration));
        if(type==='event'&&e.interactionId)data.events.push(e.duration);
      }
    }).observe({type,buffered:true,durationThreshold:16});
  }
};
async function inspect(page,stop) {
  await page.evaluate(n=>{
    const h=document.querySelector('#home');
    const travel=h.offsetHeight-h.querySelector('[data-showroom-stage]').offsetHeight;
    window.scrollTo({top:Math.round(h.getBoundingClientRect().top+scrollY+travel*(n-1)/300),behavior:'instant'});
  },stop);
  await page.waitForSelector(canvas+'[data-frame="'+stop+'"]',{timeout:6000});
  return page.locator(canvas).evaluate(c=>{
    const {left,top,width,height}=c.getBoundingClientRect();
    const bottom=document.querySelector('header').getBoundingClientRect().bottom;
    return {frame:+c.dataset.frame,player:c.dataset.pipeline,source:[c.width,c.height],
      edges:[left,top-bottom,innerWidth-left-width,innerHeight-top-height],
      fit:getComputedStyle(c).objectFit,overflow:document.documentElement.scrollWidth>innerWidth};
  });
}
async function sample(page,duration) {
  return page.evaluate(async period=>{
    const h=document.querySelector('#home'),c=h.querySelector('canvas[data-frame]');
    const length=h.offsetHeight-h.querySelector('[data-showroom-stage]').offsetHeight;
    const origin=h.getBoundingClientRect().top+scrollY,rows=[];
    let t0=performance.now(),start=t0,last=0;
    for(const end of [1,.38,.65,0]){
      do {
        await new Promise(requestAnimationFrame);
        const time=performance.now();
        const p=Math.min(1,(time-t0)/(period*Math.abs(end-last)));
        scrollTo({top:origin+length*(last+p*(end-last)),behavior:'instant'});
        rows.push([time,+c.dataset.frame,Math.round(300*(scrollY-origin)/length)+1,performance.memory?.usedJSHeapSize,c.width]);
        if(p===1){t0=time;last=end;break}
      }while(true);
    }
    const changes=rows.filter((r,i)=>i&&r[1]!==rows[i-1][1]);
    const times=[start,...changes.map(r=>r[0]),t0];
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    const deltas=rows.slice(1).map((r,i)=>r[0]-rows[i][0]);
    const lag=rows.map(r=>Math.abs(r[1]-r[2])).sort((a,b)=>a-b);
    return {ms:Math.round(t0-start),updates:+(changes.length*1000/(t0-start)).toFixed(1),
      raf:+(rows.length*1000/(t0-start)).toFixed(1),gap95:Math.round(gaps[Math.floor(.95*gaps.length)]),
      maxGap:Math.round(gaps.at(-1)),lag95:lag[Math.floor(lag.length*.95)],over34:deltas.filter(d=>d>34).length,
      peakHeapMB:+(Math.max(...rows.map(r=>r[3]||0))/1048576).toFixed(1),widths:Array.from(new Set(rows.map(r=>r[4])))};
  },duration);
}
(async()=>{
  const b=await engines[engine].launch(engine==='chromium'?
      {channel:'chrome',headless:!process.env.WINDOW,args:['--enable-precise-memory-info']}: {headless:true});
  report.engine=engine;
  report.version=b.version();
  try{
    const perf=['baseline','performance'].includes(mode);
    const configs=perf?[[390,844,1],[390,844,4],[360,800,6],[360,800,4,'3g']]:mode==='frames'?[[390,844]]:views;
    for(const [width,height,cpu=1,network] of configs){
      // Also support an isolated run started directly at the requested
      // slowdown, to distinguish test order effects from device limits.
      if (perf && process.env.QA_CPU && +process.env.QA_CPU!==cpu) continue;
      if (perf && process.env.QA_NETWORK && network!==process.env.QA_NETWORK) continue;
      const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:engine!=='firefox',hasTouch:true});
      if (packetDelay) {
        report.packetDelay=packetDelay;
        await ctx.route('**/showroom/portrait-*/**/*.bin',async route=>{
          await new Promise(resolve=>setTimeout(resolve,packetDelay));
          await route.continue().catch(()=>{});
        });
      }
      for(const cache of perf&&!network&&!packetDelay?['cold','warm']:['cold']){
        const result={width,height,cpu,network,cache,errors:[],requests:[]};
        report.tests.push(result);save();
        const p=await ctx.newPage();
        p.on('pageerror',e=>result.errors.push(e.message));
        p.on('request',r=>{if(r.url().includes('/showroom/'))result.requests.push(new URL(r.url()).pathname)});
        await p.addInitScript(measure);
        const client=engine==='chromium'?await ctx.newCDPSession(p):null;
        if(client)await client.send('Performance.enable');
        if(cpu>1){
          await client.send('Emulation.setCPUThrottlingRate',{rate:cpu});
          await client.send('Emulation.setHardwareConcurrencyOverride',{hardwareConcurrency:2});
          await p.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:2}));
        }
        if(network){
          await client.send('Network.enable');
          await client.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:200000,uploadThroughput:75000,connectionType:'cellular3g'});
        }
        await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
        await p.waitForSelector(canvas,{timeout:60000});
        await p.locator('[data-tour-intro]').waitFor({state:'hidden'});
        result.readyMs=await p.evaluate(()=>Math.round(performance.now()));
        result.initial=await inspect(p,1);
        const portrait720=result.requests.some(path=>path.includes('/portrait-mobile720-'));
        if(mode!=='baseline'){
          assert.equal(result.initial.player,'portrait');
          assert.equal(result.initial.fit,'cover');
          if (portrait720) assert.deepEqual(result.initial.source,[720,1280]);
          assert.equal(result.initial.source[0]*16,result.initial.source[1]*9);
          assert(!result.initial.overflow && result.initial.edges.every(v=>Math.abs(v)<=2),JSON.stringify(result.initial));
          assert.equal(await p.getByRole('button',{name:/Fill screen|Show full view/}).count(),0);
          assert(!result.requests.some(path=>/\/front-|\/gallery-/.test(path)),result.requests.join(', '));
        }
        if(perf) {
          result.fast=await sample(p,1667);
          await p.waitForSelector(canvas+'[data-frame="1"]',{timeout:9000});
          await p.waitForTimeout(250);
          if(!network) result.continuous=await sample(p,5000);
          if(portrait720) {
            assert.deepEqual(result.fast.widths,[720]);
            if(result.continuous) assert.deepEqual(result.continuous.widths,[720]);
            if(packetDelay===250 && cpu===1 && !network) {
              assert(result.requests.filter(path=>path.endsWith('.bin')).length>10);
              assert(result.fast.updates>8 && result.fast.maxGap<1000,'late packets starved the mobile player');
            }
          }
          await p.waitForTimeout(450);
          result.vitals=await p.evaluate(()=>window.tourStats);
          result.memory=await client.send('Performance.getMetrics').then(r=>r.metrics.filter(m=>m.name==='JSHeapUsedSize'));
          console.log(cpu,cache,network||'local',result.readyMs,result.fast,result.vitals.lcp);
        }else if(mode==='frames'){
          result.stops=0;
          for(let n=0;n<601;n++){
            const view=await inspect(p,301-Math.abs(300-n));
            if(portrait720) assert.deepEqual(view.source,[720,1280]);
            result.stops++;
            if(!(n%100)){save();console.log('verified',result.stops)}
          }
        }else{
          await p.waitForTimeout(500);
          result.firstRequests=result.requests.length;
          assert(result.firstRequests<16);
          if (portrait720 && engine==='chromium') {
            const opening=result.requests.filter(path=>path.endsWith('/720/002.bin'));
            assert.equal(opening.length,1,'the worker must reuse the early opening packet');
          }
          await p.screenshot({path:dir+label+'-'+width+'x'+height+'.jpg',quality:94});
          const stops=width===390?[37,55,71,97,121,135,157,182,216,232,247,265,301]:[97,182,301];
          for(const n of stops){
            const snap=await inspect(p,n);assert.equal(snap.player,'portrait');
            if (portrait720) assert.deepEqual(snap.source,[720,1280]);
            if(width===390)await p.screenshot({path:dir+label+'-stop-'+n+'.jpg',quality:94});
          }
          await inspect(p,97);
          await p.setViewportSize({width,height:height-62});
          await p.waitForTimeout(180);
          result.resized=await p.locator(canvas).getAttribute('data-frame');
          assert.equal(result.resized,'97');
          await p.setViewportSize({width:height,height:width});
          await p.waitForSelector(canvas+'[data-pipeline="landscape"]');
          assert.equal((await inspect(p,97)).player,'landscape');
          await p.setViewportSize({width,height});
          await p.waitForSelector(canvas+'[data-pipeline="portrait"]');
          await inspect(p,1);
          await p.emulateMedia({reducedMotion:'reduce'});
          await p.waitForSelector('#home[data-static="true"]');
          await p.locator('#about').scrollIntoViewIfNeeded();
          assert(await p.locator('#about figure img').evaluate(i=>i.decode().then(()=>i.naturalWidth===1280)));
          console.log('passed',width,height,result.firstRequests);
        }
        assert.deepEqual(result.errors,[]);save();
        await p.close();
      }
      await ctx.close();
    }
  }finally{save();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
