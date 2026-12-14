// Laboratory Event Timing samples. These do not measure field INP.
const { chromium }=require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const fs=require("node:fs");
const url=process.argv[2] || "http://127.0.0.1:3000/";
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await page.addInitScript(()=>{
      const times=window.times=[];
      const keep=(entries)=>{
        for(const e of entries) if(e.interactionId)
          times.push({id:e.interactionId,type:e.name,duration:e.duration,inputDelay:Math.round(e.processingStart-e.startTime)});
      };
      const observer=new PerformanceObserver(l=>keep(l.getEntries()));
      observer.observe({type:"event",buffered:true,durationThreshold:16});
    });
    await page.goto(url,{waitUntil:"domcontentloaded"});
    await page.waitForSelector("#home canvas[data-frame='1']");
    const result=[];
    for(const [name,target] of [["Next",60],["Next",94],["Previous",60],["Previous",1]]){
      const control=page.getByRole("button",{name:name+" showroom view"});
      await control.tap();
      await page.waitForSelector("#home canvas[data-frame='"+target+"']");
      await page.waitForTimeout(240);
      result.push({action:name,frame:target});
    }
    for(const key of ["ArrowRight","End","Home"]){
      const field=page.getByRole("slider",{name:"Showroom tour position"});
      await field.press(key);
      const f=1+Number(await field.inputValue());
      await page.waitForSelector("#home canvas[data-frame='"+f+"']");
      await page.waitForTimeout(240);
      result.push({action:key,frame:f});
    }
    const entries=await page.evaluate(()=>window.times);
    const report={browser:browser.version(),actions:result,entries,maxEventMs:Math.max(0,...entries.map(t=>t.duration))};
    console.log(report);
    fs.mkdirSync(__dirname+"/logs",{recursive:true});
    fs.writeFileSync(__dirname+"/logs/interactions.json",JSON.stringify(report,null,2));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
