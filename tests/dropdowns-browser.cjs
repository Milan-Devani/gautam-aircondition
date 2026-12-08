const assert = require('node:assert/strict');
const { chromium } = require(process.env.TEMP + '/gautam-redesign-browser/node_modules/playwright-core');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
  try {
    for (const width of [1440, 375]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: width === 375 ? 'reduce' : 'no-preference', hasTouch: width === 375 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => sessionStorage.setItem('gautam-branch-prompt-seen', '1'));
      await page.goto('http://localhost:3140/contact?topic=Custom%20project%20consultation', { waitUntil: 'networkidle' });
      const branch = page.getByRole('combobox', { name: 'Your enquiry branch' });
      const interest = page.getByRole('combobox', { name: 'Product or service' });
      assert.match(await interest.innerText(), /Custom project consultation/);
      await branch.scrollIntoViewIfNeeded();
      await branch.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('listbox').waitFor();
      assert.equal(await page.getByRole('option').count(), 2);
      await page.screenshot({ path: `work/dropdown-branch-${width}.png` });
      await page.keyboard.press('End');
      await page.waitForFunction(() => document.activeElement?.textContent === 'Bharuch Branch');
      await page.keyboard.press('Enter');
      assert.match(await branch.innerText(), /Bharuch Branch/);
      assert.match(await page.locator('#branch-destination').innerText(), /gautamac.bh@gmail.com/);
      await branch.click();
      await page.keyboard.press('Escape');
      await page.getByRole('listbox').waitFor({ state: 'hidden' });
      assert.equal(await branch.evaluate(e => e === document.activeElement), true);
      await interest.click();
      await page.getByRole('listbox').waitFor();
      assert.ok(await page.getByRole('group', { name: 'AC services', exact: true }).count());
      const bounds = await page.getByRole('listbox').boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 901);
      await page.screenshot({ path: `work/dropdown-products-${width}.png` });
      await page.keyboard.type('Split');
      await page.waitForFunction(() => document.activeElement?.textContent === 'Split AC');
      await page.keyboard.press('Enter');
      assert.match(await interest.innerText(), /Split AC/);
      assert.equal(await page.locator('select').evaluateAll(elements => elements.every(element => getComputedStyle(element).position === 'absolute' || !element.checkVisibility())), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      console.log(`PASS dropdown keyboard, focus, typeahead, grouped options, deep-link default, viewport ${width}`);
      await context.close();
    }
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    await page.goto('http://localhost:3140/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-mode="live"]').waitFor({ timeout: 45000 });
    await page.evaluate(() => {
      const track = document.getElementById('home');
      window.scrollTo({ top: track.offsetTop + (track.offsetHeight - innerHeight) * .64, behavior: 'instant' });
    });
    await page.getByText('Model controls', { exact: true }).click();
    for (const [id, option] of [['showroom-cooling-mode', 'Turbo'], ['showroom-louver-angle', 'Direct']]) {
      const trigger = page.locator(`#${id}`);
      const before = await trigger.boundingBox();
      const scrollY = await page.evaluate(() => window.scrollY);
      await trigger.click();
      await page.getByRole('listbox').waitFor();
      const after = await trigger.boundingBox();
      assert.ok(Math.abs(before.y - after.y) < 2, 'Opening a dropdown must not shift the sticky showroom');
      assert.equal(await page.evaluate(() => window.scrollY), scrollY);
      const bounds = await page.getByRole('listbox').boundingBox();
      assert.ok(bounds.y >= 0 && bounds.y + bounds.height <= 961);
      await page.screenshot({ path: `work/dropdown-${id}.png` });
      await page.getByRole('option', { name: option, exact: true }).click();
      assert.match(await trigger.innerText(), new RegExp(option));
    }
    assert.ok(await page.locator('canvas').count());
    console.log('PASS live showroom controls and sticky menu positioning');
    await page.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
