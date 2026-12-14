const {chromium}=require(process.env.PLAYWRIGHT_CORE||"playwright-core");
(async()=>{
 const b=await chromium.launch({channel:"msedge"});
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}});
  p.on("worker",w=>console.log("worker",w.url()));
  p.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,150))});
  p.on("pageerror",e=>console.log("err",e.message));
  p.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,150))});
  await p.addInitScript(()=>{
    window.records=[];
    const original=Worker;
    window.Worker=class extends original {constructor(...args){super(...args);this.addEventListener("error",e=>records.push(["error",e.message]));this.addEventListener("message",e=>records.length<6&&records.push([performance.now(),e.data.id,e.data.fallback]));}};
    new MutationObserver(ms=>{for(const m of ms) if(m.attributeName==="data-pipeline") records.push([performance.now(),m.target.dataset.pipeline])}).observe(document,{subtree:true,attributes:true,attributeFilter:["data-pipeline"]});
  });
  await p.goto(process.argv[2]||"http://127.0.0.1:3421/",{waitUntil:"domcontentloaded"});
  await p.waitForSelector("canvas[data-frame]");
  await p.waitForTimeout(1350);
  console.log(await p.evaluate(()=>({cpu:navigator.hardwareConcurrency,mb:navigator.deviceMemory,pointer:matchMedia("(pointer:fine)").matches,conn:navigator.connection?.effectiveType,down:navigator.connection?.downlink,video:typeof VideoDecoder,pipeline:document.querySelector("canvas[data-frame]").dataset.pipeline,records})));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
