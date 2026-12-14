// Count redundant decodes on a monotonic path with a pause at either end.
const {chromium} = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    await page.addInitScript(()=>{
      const a=Response.prototype.arrayBuffer;
      const sources=new WeakMap();
      Response.prototype.arrayBuffer=async function(){
        const b=await a.apply(this,arguments);
        if(this.url.includes("/showroom/"))sources.set(b,Number(this.url.slice(-8,-5)));
        return b;
      };
      const log=window.decodeLog=[];
      function watch(key){
        if(!window[key])return;
        window[key]=new Proxy(window[key],{construct(type,args){
          const frame=sources.get(key==="Blob"?args[0]?.[0]:args[0].data);
          if(frame)log.push([frame,performance.now(),key]);
          return Reflect.construct(type,args);
        }});
      }
      watch('ImageDecoder');watch('Blob');
    });
    await page.goto(process.argv[2]);
    await page.waitForSelector('#home canvas[data-frame]');
    await page.waitForTimeout(600);
    const result=await page.evaluate(async()=>{
      const start=performance.now(),limit=document.querySelector('#home').offsetHeight-innerHeight;
      await new Promise(resolve=>{
        const draw=now=>{
          const fraction=Math.max(0,Math.min(1,(now-start)/5000));
          scrollTo({top:limit/4*fraction,behavior:'instant'});
          if(fraction<1)requestAnimationFrame(draw);else resolve();
        };requestAnimationFrame(draw);
      });
      await new Promise(r=>setTimeout(r,750));
      const counts={};
      for(const [n] of decodeLog)counts[n]=(counts[n]||0)+1;
      return {distinct:Object.keys(counts).length,total:decodeLog.length,postIdle:decodeLog.filter(r=>r[1]>start+5300).length,
        mostRepeated:Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,8),sample:decodeLog.slice(0,70).map(row=>row[0])};
    });
    console.log(result);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
