// Production browser verification, distinct from the real-time stress test.
const {chromium} = require(process.env.PLAYWRIGHT_CORE || "playwright-core")
const fs = require("fs")
const assert = require("assert/strict")
const url = process.argv[2] || "http://127.0.0.1:3000/"
const release = process.env.EXPECT_GALLERY === "1" ? process.env.EXPECT_TOUR || "front-16a5cd8e79" : "full-fd48e48297"
const gallery = release !== "full-fd48e48297"
const log = __dirname+"/../work/scroll/logs/"
fs.mkdirSync(log,{recursive:true})
const results = {errors:[],requests:[],pages:[]}
async function run(){
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined,args:['--enable-unsafe-swiftshader']})
  try {
    // On production builds /showroom-review is intentionally gated. Exercise
    // that original sequence through the public gallery switch instead.
    const legacy = process.env.TEST_PUBLIC_TOUR === '1' ? 'original' : 'review'
    for(const mode of ['home',legacy,'mobile','still']){
      const mobile=mode==='mobile', review=mode==='review'
      const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:mode==='still'?'reduce':'no-preference'})
      page.on('pageerror',e=>results.errors.push(String(e)))
      page.on('response',r=>{
        if(r.url().includes('/showroom/')&&/\.(webp|h264|bin)$/.test(r.url())){
          results.requests.push([mode,r.url(),r.status()])
          if(!r.ok()&&r.status()!==304)results.errors.push(r.url())
        }
      })
      await page.goto(url+(review?'showroom-review':''),{waitUntil:'domcontentloaded'})
      await page.waitForSelector('.nav-brand img')
      const brand = await page.locator('.nav-brand img').evaluate(async im=>{await im.decode();return [im.currentSrc,im.naturalWidth]})
      assert(brand[0].endsWith('/gautam-official.png')&&brand[1]===763)
      if(mode==='still'){
        await page.waitForSelector('#home[data-static=true]')
        assert.equal(await page.locator('#home canvas').count(),0)
        assert((await page.locator('#home [data-showroom-still] img').getAttribute('src')).includes(release))
        results.pages.push({mode,brand})
        await page.close()
        continue
      }
      await page.waitForSelector('#home canvas[data-frame="1"]')
      await page.locator('[data-tour-intro]').waitFor({state:'hidden'})
      if (mode === 'original') {
        await page.getByRole('button',{name:'Explore showroom'}).click()
        await page.getByRole('button',{name:'Original tour'}).click()
        await page.waitForSelector('#home[data-take="full-fd48e48297"] canvas[data-frame="1"]')
      } else if (!review) assert.equal(await page.getAttribute("#home","data-take"),release)
      const c=page.locator('#home canvas[data-frame]')
      const dims=await c.evaluate(el=>[el.width,el.height])
      const phone = mobile && release === "front-16a5cd8e79"
      const native=phone && await c.getAttribute('data-pipeline')==='portrait'
      if(native) assert([360,540,720,900,1080].includes(dims[0]) && dims[0]*16===dims[1]*9)
      else assert.deepEqual(dims,phone?[1280,720]:[1920,1080])
      await page.screenshot({path:log+'full-'+mode+'-first.png'})
      // Settle deliberately on every pose to prove none is omitted, even on reversal.
      const order = Array.from({length:601},(_,i)=>301-Math.abs(300-i))
      const measurements=await page.evaluate(async ({order,width})=>{
        const track=document.querySelector('#home')
        const surface=track.querySelector('canvas[data-frame]')
        const origin=track.getBoundingClientRect().top+scrollY
        const span=track.offsetHeight-track.querySelector('[data-showroom-stage]').offsetHeight
        const data=[]
        for (const f of order){
          const start=performance.now()
          scrollTo({top:Math.round(origin+span*(f-1)/300),behavior:'instant'})
          while(+surface.dataset.frame!==f || +surface.dataset.quality !== (width||surface.width)){
            if(performance.now()-start>6000)throw Error('Did not settle on '+f+' at '+scrollY+' of '+span+' last '+surface.dataset.frame)
            await new Promise(requestAnimationFrame)
          }
          if(!width && surface.height*9!==surface.width*16)throw Error('Mixed orientation at '+f)
          data.push([f,performance.now()-start])
        }
        return data
      },{order,width:native?0:dims[0]})
      results.pages.push({mode,dims,brand,measurements})
      console.log(mode,dims,measurements.length,'verified')
      if(mode==='original'){
        await page.getByRole('button',{name:'Explore showroom'}).click()
        await page.getByRole('button',{name:'New tour'}).click()
        await page.waitForSelector('#home[data-take="'+release+'"] canvas[data-frame="1"]')
      }
      if(mode==='home'){
        const frame=gallery?182:226
        await page.evaluate(f=>{
          const track=document.querySelector('#home')
          const span=track.offsetHeight-track.querySelector('[data-showroom-stage]').offsetHeight
          scrollTo({top:track.getBoundingClientRect().top+scrollY+span*(f-1)/300,behavior:"instant"})
        },frame)
        await page.waitForSelector('canvas[data-frame="'+frame+'"]')
        await page.screenshot({path:log+'full-inspection.png'})
        await page.locator('#home summary').click()
        await page.locator('[data-showroom-visual][data-mode=live]').waitFor({timeout:40000})
        await page.getByRole('button',{name:'Explode',exact:true}).click()
        await page.getByRole('button',{name:'Evaporator coil',exact:true}).click()
        results.inspector=await page.locator('#home aside').innerText()
        await page.locator('#home summary').click()
        await page.waitForSelector('[data-mode=tour] canvas[data-frame="'+frame+'"]')
      }
      if(mobile){
        assert.equal(await page.locator('#home input[type=range], #home [aria-label$="showroom view"]').count(),0)
        for (const [n, step] of [[gallery?37:46,'Next image'], [1,'Previous image']]) {
          await page.getByRole('button',{name:'Explore showroom'}).tap()
          await page.getByRole('button',{name:step}).tap()
          await page.getByRole('button',{name:gallery?'Go to scene':'View in tour'}).tap()
          await page.waitForSelector('canvas[data-frame="'+n+'"]')
        }
      }
      if(mobile||review){
        const slider=page.locator('#home input[type=range]')
        if (review) assert.equal(await slider.getAttribute('max'),'300')
        const seek = index => review ? slider.fill(String(index)) : page.evaluate(i=>{
          const track=document.querySelector('#home')
          const travel=track.offsetHeight-track.querySelector('[data-showroom-stage]').offsetHeight
          scrollTo({top:track.getBoundingClientRect().top+scrollY+travel*i/300,behavior:'instant'})
        },index)
        const airflow = mobile && gallery ? 216 : 277
        await seek(airflow-1)
        await page.waitForSelector('canvas[data-frame="'+airflow+'"]')
        await page.screenshot({path:log+'full-'+mode+'-airflow.png'})
        await seek(300)
        await page.waitForSelector('canvas[data-frame="301"]')
        if(review){
          await page.locator('a[href="#stills"]').click({timeout:5000})
          await page.getByRole('button',{name:'Compare original'}).click()
          await page.getByRole('button',{name:'Show new render'}).click()
        }
      }
      await page.close()
      fs.writeFileSync(log+'full-verification.json',JSON.stringify(results))
    }
    const {packetFrames,packetPath}=await import('../src/components/cinematic/tourPackets.mjs')
    const names=new Set()
    for(const [mode,path,status] of results.requests){
      if(mode!=='home'||status>=400) continue
      const first=Number(path.split('/').pop().slice(0,3))
      if(path.includes('/'+release+'/hd/')||path.includes('/avc-'+release.split('-')[1]+'-v1/'))names.add(first)
      else if(path.includes('/'+release+'-g6b/'+packetPath+'/'))packetFrames(first).forEach(i=>names.add(i))
      else if(path.includes('/'+release+'-g6b/'))for(let k=0;k<(path.endsWith(".bin")?6:1);k++)names.add(first+k)
    }
    assert.equal(names.size,301)
    assert.deepEqual(results.errors,[])
    console.log('Passed all 301 stops in both directions. HD frames requested',names.size)
  }finally{fs.writeFileSync(log+'full-verification.json',JSON.stringify(results));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
