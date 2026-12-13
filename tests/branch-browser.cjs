// Run against the isolated preview: node tests/branch-browser.cjs
// Browser and provider responses are mocked; this never sends a real enquiry.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(
  process.env.TEMP + "/gautam-redesign-browser/node_modules/playwright-core",
);

(async () => {
  const browser = await chromium.launch({
    executablePath:
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    headless: true,
  });
  try {
    for (const scenario of [
      {
        id: "ankleshwar",
        latitude: 21.5995,
        longitude: 73.022,
        accuracy: 20,
        width: 1440,
      },
      {
        id: "bharuch",
        latitude: 21.723,
        longitude: 73.006,
        accuracy: 20,
        width: 390,
      },
      { id: "denied", width: 390 },
      {
        id: "coarse",
        latitude: 21.723,
        longitude: 73.006,
        accuracy: 10000,
        width: 1440,
      },
    ]) {
      const context = await browser.newContext({
        viewport: { width: scenario.width, height: 950 },
        reducedMotion: "reduce",
      });
      await context.addInitScript(({ id, latitude, longitude, accuracy }) => {
        window.geoCalls = 0;
        window.openedDrafts = [];
        window.open = (url, target, features) => {
          window.openedDrafts.push({ url, target, features });
          return null;
        };
        navigator.geolocation.getCurrentPosition = (success, error) => {
          window.geoCalls++;
          if (id === "denied") error({ code: 1, message: "Permission denied" });
          else success({ coords: { latitude, longitude, accuracy } });
        };
      }, scenario);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      let submitted;
      await page.route("**/api/contact", async (route) => {
        submitted = route.request().postDataJSON();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            message:
              "An automatic email copy could not be sent. Please finish sending your enquiry in WhatsApp.",
          }),
        });
      });
      await page.goto("http://localhost:3140/contact", {
        waitUntil: "networkidle",
      });
      await page.locator("#enquiry-branch").scrollIntoViewIfNeeded();
      await page.getByRole("dialog").waitFor();
      assert.equal(
        await page.evaluate(() => window.geoCalls),
        0,
        "No location request before consent",
      );
      await page.screenshot({ path: `work/branch-dialog-${scenario.id}.png` });
      await page
        .getByRole("button", { name: "Use my location", exact: true })
        .click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      const manual = ["denied", "coarse"].includes(scenario.id);
      if (manual) {
        assert.match(
          await page.locator("#enquiry-branch").innerText(),
          /Select Ankleshwar/,
        );
        await page.locator("#enquiry-branch").click();
        await page
          .getByRole("option", { name: "Bharuch Branch", exact: true })
          .click();
      } else
        assert.match(
          (await page.locator("#enquiry-branch").innerText()).toLowerCase(),
          new RegExp(scenario.id),
        );
      const expected = manual ? "bharuch" : scenario.id;
      assert.match(
        await page.locator("#branch-destination").innerText(),
        new RegExp(
          expected === "bharuch"
            ? "gautamac.bh@gmail.com"
            : "gautamac.ank@gmail.com",
        ),
      );
      await page.locator("#contact-name").fill("Browser Test");
      await page.locator("#contact-phone").fill("9999999999");
      await page.locator("#contact-email").fill("test@example.test");
      await page.locator("#contact-interest").click();
      await page.getByRole("option", { name: "AC Sales", exact: true }).click();
      await page
        .locator("#contact-message")
        .fill("Please advise about an AC installation.");
      await page
        .getByRole("button", { name: "Submit enquiry", exact: true })
        .click();
      await page
        .getByRole("button", { name: "WhatsApp message ready" })
        .waitFor();
      await page
        .getByText("An automatic email copy could not be sent.", {
          exact: false,
        })
        .waitFor();
      const whatsapp = page.getByRole("link", {
        name: "Open WhatsApp",
        exact: true,
      });
      const drafts = await page.evaluate(() => window.openedDrafts);
      assert.equal(drafts.length, 1);
      const draft = new URL(drafts[0].url);
      assert.equal(draft.hostname, "wa.me");
      assert.equal(
        draft.pathname,
        expected === "bharuch" ? "/918141361616" : "/919724824317",
      );
      const text = draft.searchParams.get("text");
      for (const field of [
        "Browser Test",
        "9999999999",
        "test@example.test",
        "Please advise about an AC installation.",
      ])
        assert.ok(text.includes(field));
      assert.equal(await whatsapp.getAttribute("href"), drafts[0].url);
      assert.equal(submitted.whatsappMode, "manual");
      assert.equal(submitted.branchId, expected);
      assert.equal(submitted.routingMode, manual ? "manual" : "nearest");
      assert.equal("location" in submitted, !manual);
      assert.equal(
        await page.locator("#contact-name").inputValue(),
        "Browser Test",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      assert.deepEqual(errors, []);
      await page
        .locator("#enquiry-form")
        .screenshot({ path: `work/branch-form-${scenario.id}.png` });
      await page.reload({ waitUntil: "networkidle" });
      await page.locator("#enquiry-branch").scrollIntoViewIfNeeded();
      assert.equal(
        await page.getByRole("dialog").count(),
        0,
        "Do not repeatedly prompt within a tab",
      );
      console.log("PASS", scenario.id);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
