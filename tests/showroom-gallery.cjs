// Browser verification for both editions. Never submits contact forms.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium} = require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const [url = "http://127.0.0.1:3000/", label = "gallery"] = process.argv.slice(2);
const dir = "work/production/logs/";
fs.mkdirSync(dir, {recursive:true});
const checks = {errors:[], screens:[]};
const original = "full-fd48e48297";
(async()=>{
  const b = await chromium.launch({channel:process.env.BROWSER_CHANNEL || "msedge"});
  try {
    for (const [width,height,reduce] of [[1440,900,false],[390,844,false],[820,1180,false],[360,640,true]]) {
      const mobile = width < 1000;
      const p = await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
        deviceScaleFactor:mobile ? 2 : 1,reducedMotion:reduce ? "reduce" : "no-preference"});
      await p.addInitScript(()=>{
        window.timings=[];
        if(PerformanceObserver.supportedEntryTypes.includes("event")){
          new PerformanceObserver(list=>{
            for(const {name,duration,interactionId} of list.getEntries())
              if(interactionId) window.timings.push([name,duration,interactionId]);
          }).observe({type:"event",durationThreshold:16,buffered:true});
        }
      });
      const errors = checks.errors;
      p.on("pageerror",e=>errors.push(e.message));
      p.on("response",r=>{if(r.url().includes("/showroom/") && r.status()>=400)errors.push(r.url())});
      const go = async sel => mobile ? p.tap(sel) : p.click(sel);
      await p.goto(url,{waitUntil:"domcontentloaded"});
      const take = await p.getAttribute("#home","data-take");
      const isNew = take!==original;
      if(process.env.EXPECT_GALLERY==="1")assert.equal(take,process.env.EXPECT_TOUR || "front-16a5cd8e79");
      const at = n => p.waitForSelector('#home canvas[data-frame="'+n+'"]',{timeout:7000});
      async function handoff(expectStream) {
        if (mobile) return;
        await p.evaluate(()=>{
          const top=document.querySelector('#home').offsetHeight-innerHeight;
          scrollTo({top:top+Math.round(innerHeight*.24),behavior:"instant"});
        });
        await at(301);
        await p.waitForTimeout(250);
        const painted=await p.evaluate(()=>{
          const c=document.querySelector("canvas[data-cooling-breeze]");
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          return new Uint32Array(pixels.buffer).some(n=>n!==0);
        });
        assert.equal(painted,expectStream,"Wrong airflow at end of tour");
        await p.evaluate(()=>scrollTo({top:document.querySelector('#home').offsetHeight-innerHeight,behavior:"instant"}));
        await at(301);
      }
      if(!reduce)await at(1);
      else await p.waitForSelector('#home[data-static="true"]');
      const brand=await p.locator('.nav-brand img').evaluate(async im=>{
        await im.decode();
        const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
        const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
        return [im.currentSrc,c.width,c.height,ctx.getImageData(0,0,1,1).data[3]];
      });
      assert(brand[0].endsWith("gautam-official.png"));assert.deepEqual(brand.slice(1),[763,405,0]);
      assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('collection-')).length),0);
      const shot = t => p.screenshot({path:dir+label+"-"+width+"-"+t+".jpg",type:"jpeg",quality:91});
      await shot('initial');
      await go('#home button[aria-haspopup="dialog"]');
      await p.waitForSelector("dialog[open]");
      for(let i=1;i<=10;i++){
        await go('dialog[open] button[aria-label^="'+String(i).padStart(2,"0")+' "]');
        await p.waitForSelector('dialog[open] [aria-busy=false] img[src$="/'+String(i).padStart(2,'0')+'.webp"]');
        assert.equal(await p.locator("dialog[open] img").evaluate(im=>im.naturalWidth),1672);
        if(i===7){
          for (const part of ["Evaporator fins","Copper bends","Electrical compartment","Outlet vane"]){
            await go('dialog[open] button[aria-label="'+part+'"]');
            assert.equal(await p.locator("dialog[open] strong").innerText(),part);
          }
          await shot('inspection');
        }
        assert(await p.locator("dialog[open]").evaluate(d=>d.scrollWidth<=d.clientWidth+1));
      }
      assert.equal(await p.locator("dialog[open] a").getAttribute("href"),"/contact");
      await p.keyboard.press("ArrowRight");
      await p.waitForSelector('dialog[open] button[aria-label="01 Glass storefront"][aria-current=true]');
      if(reduce) {
        await p.keyboard.press("Escape");
        assert.equal(await p.locator('#home canvas').count(),0);
      } else {
        await go('dialog[open] button[aria-label^="07 "]');
        await go('dialog[open] footer button:last-child');
        await at(isNew ? 182 : 226);
        assert(await p.locator('#home summary').isVisible());
        if(isNew){
          await go('#home button[aria-haspopup="dialog"]');
          await go('dialog[open] button[aria-label^="10 "]');
          await go('dialog[open] footer button:has-text("Go to scene")');
          await at(301);
          await handoff(false);
          await go('#home button[aria-haspopup="dialog"]');
          await go('dialog[open] footer button:text-is("Original tour")');
          await at(1); assert.equal(await p.getAttribute("#home","data-take"),original);
          await go('#home button[aria-haspopup="dialog"]');
          await go('dialog[open] button[aria-label^="07 "]');
          await go('dialog[open] footer button:has-text("View in tour")');
          await at(226);
          await handoff(true);
          await go('#home button[aria-haspopup="dialog"]');
          await go('dialog[open] footer button:text-is("New tour")');
          await at(1); assert.equal(await p.getAttribute("#home","data-take"),take);
        }
      }
      await p.waitForTimeout(150);
      const interactions=await p.evaluate(()=>window.timings);
      checks.screens.push({width,height,reduce,take,brand,interactions});
      console.log("Verified gallery",width,reduce,take);
      await p.close();
    }
    assert.deepEqual(checks.errors,[]);
  }finally{
    fs.writeFileSync(dir+label+'-checks.json', JSON.stringify(checks,null,2));
    await b.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1})
