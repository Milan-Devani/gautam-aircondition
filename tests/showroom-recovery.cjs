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
    await page.route('**/showroom/*/*.bin', async route => {
      const name = route.request().url();
      packets.set(name,(packets.get(name) || 0)+1);
      if (packets.size <= 4) await new Promise(resolve => setTimeout(resolve,2000));
      return route.continue();
    });
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#home canvas[data-buffered="301"]',{timeout:20000});
    const canvas = page.locator('#home canvas[data-frame]');
    const state = await canvas.evaluate(el=>({...el.dataset}));
    console.log({injected,state,groups:packets.size});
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
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
