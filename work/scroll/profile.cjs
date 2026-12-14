// Run against a production server. PLAYWRIGHT_CORE can point to a local installation.
const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const fs=require('fs')
const [tag,url,device='desktop',count='301']=process.argv.slice(2)
const base=__dirname+'/logs/'+tag
fs.mkdirSync(__dirname+'/logs/',{recursive:true})
const mobile=device==='mobile'
const native=device==='native'
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
 try{
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:native?{width:1920,height:1080}:{width:1440,height:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile})
 const cdp=await page.context().newCDPSession(page)
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.addInitScript(()=>{
  performance.setResourceTimingBufferSize(3000)
  const metrics=window.stats={decode:[],draw:[],long:[],bytes:0,peak:0,first:0}
  new PerformanceObserver(l=>l.getEntries().forEach(e=>metrics.long.push([e.startTime,e.duration]))).observe({type:"longtask",buffered:true})
  const bitmap=window.createImageBitmap,draw=CanvasRenderingContext2D.prototype.drawImage
  if(window.VideoDecoder){
    const Video=window.VideoDecoder
    window.VideoDecoder=class TimedVideoDecoder extends Video {
      constructor(init){
        const pending=new Map()
        super({...init,output(frame){
          const start=pending.get(frame.timestamp)
          if(start!=null)metrics.decode.push(performance.now()-start)
          pending.delete(frame.timestamp)
          // RGBA-equivalent upper estimate, not the driver's allocation.
          const bytes=frame.displayWidth*frame.displayHeight*4
          metrics.bytes+=bytes
          metrics.peak=Math.max(metrics.peak,metrics.bytes)
          const close=frame.close.bind(frame)
          let held=true
          frame.close=()=>{if(held)metrics.bytes-=bytes;held=false;close()}
          init.output(frame)
        }})
        this.pending=pending
      }
      decode(chunk){
        this.pending.set(chunk.timestamp,performance.now())
        return super.decode(chunk)
      }
    }
  }
  if(window.ImageDecoder){
    const decode=ImageDecoder.prototype.decode
    ImageDecoder.prototype.decode=async function(...args){
      const start=performance.now(), output=await decode.apply(this,args)
      metrics.decode.push(performance.now()-start)
      const frame=output.image
      const bytes=frame.displayWidth*frame.displayHeight*4
      metrics.bytes+=bytes
      metrics.peak=Math.max(metrics.peak,metrics.bytes)
      const close=frame.close.bind(frame)
      frame.close=()=>{metrics.bytes-=bytes;close()}
      return output
    }
  }
  window.createImageBitmap=async function(...args){
   let start=performance.now(),frame=await bitmap.apply(this,args)
   metrics.decode.push(performance.now()-start)
   const bytes=frame.width*frame.height*4
   metrics.bytes+=bytes
   metrics.peak=Math.max(metrics.peak,metrics.bytes)
   const close=frame.close.bind(frame)
   frame.close=()=>{metrics.bytes-=bytes;close()}
   return frame
  }
  CanvasRenderingContext2D.prototype.drawImage=function(...args){
   const start=performance.now()
   draw.apply(this,args)
   if(this.canvas.closest('#home')){
    metrics.draw.push(performance.now()-start)
    metrics.first ||= performance.now()
   }
  }
 })
 const results=[]
 for(const cache of ['cold','warm']){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000})
 await page.waitForSelector('#home canvas[data-frame]',{timeout:15000})
 await page.waitForTimeout(900)
 if(cache==='cold'){
 await page.screenshot({path:base+'.png'})
 if(native)fs.writeFileSync(base+'-canvas.png',Buffer.from(await page.evaluate(()=>document.querySelector('#home canvas[data-frame]').toDataURL().split(',')[1]),'base64'))
 }
 const info=await page.evaluate(()=>{const c=document.querySelector('#home canvas[data-frame]');return {initial:stats.first,poster:performance.getEntriesByType('resource').find(e=>e.name.includes('/showroom/')&&e.name.endsWith('.webp'))?.responseEnd,canvas:[c.width,c.height],css:[c.clientWidth,c.clientHeight],dpr:devicePixelRatio,heap:performance.memory.usedJSHeapSize}})
 const runs=[]
 for(const [type,time,way] of (process.env.REALTIME ? [['real-time',40000,[0,1,0]]] : [['normal',10000,[0,1,0]],['rapid',4600,[0,.83,.26,1,0]],['slow',2400,[0,.1,0]]])){
 const run=await page.evaluate(async ({time,way,count})=>{
 const vals=[],c=document.querySelector('#home canvas[data-frame]'),top=document.querySelector('#home').offsetHeight-innerHeight
 const start=performance.now()
 await new Promise(resolve=>{
 function tick(now){
 const t=Math.min(1,Math.max(0,(now-start)/time))*(way.length-1),i=Math.min(way.length-2,Math.floor(t))
 const p=way[i]+(way[i+1]-way[i])*(t-i)
 vals.push([Math.round((now-start)*10)/10,1+Math.round(scrollY/top*(count-1)),+c.dataset.frame,performance.memory.usedJSHeapSize])
 scrollTo({top:p*top,behavior:'instant'})
 if(now-start<time+400)requestAnimationFrame(tick);else resolve()
 }
 requestAnimationFrame(tick)
 })
 return {start,vals}
 },{time,way,count:+count})
 const v=run.vals.filter(r=>r[0]<=time),dt=v.slice(1).map((r,i)=>r[0]-v[i][0]),changes=v.filter((r,i)=>!i||r[2]!==v[i-1][2])
 const q=(a,p=.95)=>a.sort((a,b)=>a-b)[Math.floor(a.length*p)]
 const lag=v.map(r=>Math.abs(r[1]-r[2]))
 const refresh=q(dt.slice(),.2)<11 ? 1000/120 : 1000/60; const brief={type,refresh,hz:v.length*1000/time,p95:q(dt),missed:dt.reduce((n,t)=>n+Math.max(0,Math.round(t/refresh)-1),0),changes:changes.length,unique:new Set(v.map(r=>r[2])).size,lag95:q(lag),lag50:q(lag,.5),worstPause:Math.max(...changes.slice(1).map((r,i)=>r[0]-changes[i][0])),settled:run.vals.at(-1)[2],maxHeap:Math.max(...v.map(r=>r[3]))}
 runs.push({...run,brief})
 }
 const stats=await page.evaluate(()=>({...window.stats,network:performance.getEntriesByType('resource').filter(e=>e.name.includes('/showroom/')&&/\.(webp|h264|bin)$/.test(e.name)).map(e=>[e.name,e.transferSize,e.duration]),heap:performance.memory.usedJSHeapSize}))
 const avg=a=>a.length?a.reduce((i,j)=>i+j,0)/a.length:null
 console.log(cache,info,runs.map(r=>r.brief),{decode:avg(stats.decode),draw:avg(stats.draw),peak:stats.peak,requests:stats.network.length,transfer:stats.network.reduce((n,r)=>n+r[1],0),long:stats.long.length,errors})
 results.push({cache,info,runs,stats,errors,dom:await cdp.send('Memory.getDOMCounters')})
 fs.writeFileSync(base+'.json',JSON.stringify(results))
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
