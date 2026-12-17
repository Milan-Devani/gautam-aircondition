// Confirm the moving pixels have exactly the same source dimensions as the held ones.
const {chromium}=require(process.env.PLAYWRIGHT_CORE || "playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const base=process.argv[2] || "http://127.0.0.1:3000/";
const dir="work/scroll/logs/";
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined});
  const report=[];
  try {
    for (const mode of ["desktop","mobile","fallback","mobile-fallback"]){
      const mobile=mode.startsWith("mobile"), width=mobile?1280:1920;
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,deviceScaleFactor:mobile?2:1,hasTouch:mobile});
      const errors=[];
      page.on("pageerror",err=>errors.push(err.message));
      await page.addInitScript(fallback=>{
        if(fallback){
          Object.defineProperty(window,"ImageDecoder",{value:undefined});
          Object.defineProperty(window,"VideoDecoder",{value:undefined});
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        window.draws=[];
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          const source=Number(image.currentSrc?.match(/\/(\d+)\/001\.webp$/)?.[1])||image.displayWidth||image.naturalWidth||image.width;
          if(this.canvas.closest("#home"))draws.push([performance.now(),source,this.canvas.width,image.constructor.name]);
          return draw.call(this,image,...args);
        };
      },mode.endsWith("fallback"));
      await page.goto(base,{waitUntil:"domcontentloaded"});
      await page.waitForSelector('#home canvas[data-frame="1"]');
      const data=await page.evaluate(async()=>{
        const track=document.querySelector("#home"), canvas=track.querySelector("canvas[data-frame]");
        const span=track.offsetHeight-track.querySelector('[data-showroom-stage]').offsetHeight;
        const origin=scrollY+track.getBoundingClientRect().top;
        const raf=()=>new Promise(requestAnimationFrame);
        const held=[];
        const pixelSample=()=>{
          const ctx=canvas.getContext("2d");
          const bytes=ctx.getImageData(canvas.width/2-96,canvas.height/2-48,192,96).data;
          let h=0;
          for(const b of bytes)h=(Math.imul(h,31)+b)|0;
          return h;
        };
        for(const index of [11,60,111,197,226,277,46,1]){
          const start=performance.now();
          scrollTo({top:origin+span*(index-1)/300,behavior:"instant"});
          while(+canvas.dataset.frame!==index){
            if(performance.now()-start>4500)throw Error("Failed to reach "+index+" at "+scrollY+"/"+span+
              " after "+Math.round(performance.now()-start)+"ms, canvas "+JSON.stringify({...canvas.dataset})+
              " recent draws "+JSON.stringify(draws.slice(-4)));
            await raf();
          }
          const first=pixelSample(),ms=Math.round(performance.now()-start);
          await new Promise(resolve=>setTimeout(resolve,420));
          held.push({index,ms,samePixels:first===pixelSample(),width:canvas.width});
        }
        return {draws,held,portrait:canvas.dataset.pipeline==="portrait"};
      });
      assert(data.draws.length>=9);
      assert(data.draws.every(([,source,output])=>source===output&&
        (mobile&&data.portrait ? [360,540,720,900,1080].includes(output) : output===width)));
      assert(data.held.every(r=>r.samePixels));
      assert.equal(errors.length,0);
      report.push({mode,...data});
      console.log(mode,data.draws.length,data.held[0].width,new Set(data.draws.map(r=>r[3])),"No delayed pixel changes");
      await page.close();
    }
  }finally{
    fs.writeFileSync(dir+(process.env.SHARPNESS_REPORT || "sharpness")+".json",JSON.stringify(report));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
