// Local production build only. Exercise a late first packet and one decoder
// failure without introducing timing changes into the performance tests.
const {chromium} = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const assert = require('node:assert/strict');
const url = new URL(process.argv[2] || 'http://127.0.0.1:3421/');
assert(['localhost','127.0.0.1'].includes(url.hostname));

(async () => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', {
      value: {effectiveType:'3g',saveData:false}
    }));
    let injected = false;
    const packets = new Map();
    await page.route('**/_next/static/chunks/*.js*', async route => {
      const response = await route.fetch();
      const code = await response.text();
      if (!code.includes('VideoDecoder') || !code.includes('packet-')) return route.fulfill({response});
      injected = true;
      const fault = `{
        const decode = VideoDecoder.prototype.decode;
        let count = 0;
        VideoDecoder.prototype.decode = function(chunk){
          if (++count === 4) throw Error('test decoder interruption');
          return decode.call(this, chunk);
        };
      }\n`;
      await route.fulfill({response,body:fault+code});
    });
    await page.route('**/showroom/**/*.bin', async route => {
      const name = route.request().url();
      packets.set(name,(packets.get(name) || 0)+1);
      if (packets.size <= 4) await new Promise(resolve => setTimeout(resolve,2000));
      return route.continue();
    });
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#home canvas[data-buffered="19"]',{timeout:20000});
    const opening = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(e => /\/(002|008)\.bin$/.test(e.name)).map(e => e.startTime));
    assert.equal(opening.length, 2, 'The page should start both entrance requests');
    assert.equal(packets.size,3,'Start with a short buffer on a slow network');
    await page.evaluate(() => {
      const home = document.getElementById('home');
      scrollTo({top:(home.offsetHeight - home.querySelector('[data-showroom-stage]').offsetHeight)/10,behavior:'instant'});
    });
    await page.waitForSelector('#home canvas[data-buffered="301"]',{timeout:20000});
    const canvas = page.locator('#home canvas[data-frame]');
    const state = await canvas.evaluate(el=>({...el.dataset}));
    console.log({injected,state,groups:packets.size,openingMs:opening[0]});
    assert(injected);
    assert.equal(state.decoderRestarts,'1');
    assert.equal(state.pipeline,'worker');
    assert.equal(packets.size,50);
    assert.equal(Math.max(...packets.values()),1);
    for(const i of [7, 301, 184, 53, 1]){
      await page.evaluate(index=>{
        const home=document.getElementById('home');
        const travel=home.offsetHeight - home.querySelector('[data-showroom-stage]').offsetHeight;
        scrollTo({top:travel*(index-1)/300,behavior:'instant'});
      },i);
      await page.waitForSelector('#home canvas[data-frame="'+i+'"][data-quality="1920"]',{timeout:3000});
    }
    const cached = await page.evaluate(async () => {
      const key = (await caches.keys()).find(key => key.startsWith('showroom-'));
      return key ? (await (await caches.open(key)).keys()).length : 0;
    });
    assert(cached > 0, 'No packets were persisted for the return visit');
    packets.clear();
    await page.reload();
    // The first cold requests were deliberately slow. When that same 3G
    // estimate persists on a cache hit the player should warm without input.
    await page.waitForSelector('#home canvas[data-buffered="301"]',{timeout:20000});
    assert.equal(await page.evaluate(()=>scrollY),0);
    console.log({cached, repeatTransfers:packets.size});
    assert(packets.size <= 50 - cached,'Downloaded a packet which was already in the cache');
    await page.close();
    for (const mode of ['saver','reduce']) {
      const lean = await browser.newPage({reducedMotion:mode==='reduce'?'reduce':'no-preference'});
      if(mode==='saver') await lean.addInitScript(() => Object.defineProperty(navigator, 'connection', {
        value:{effectiveType:'4g',saveData:true}
      }));
      const transfers=[];
      lean.on('request', r => { if (r.url().endsWith('.bin')) transfers.push(r.url()); });
      await lean.goto(url.href);
      await lean.waitForSelector(mode==='reduce'?'#home[data-static=true]':'#home canvas[data-frame="1"]');
      assert.deepEqual(transfers,[],mode+' should skip the early request');
      await lean.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
