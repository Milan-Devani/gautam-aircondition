const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

// Isolate server code with in-memory transports. These tests never send messages.
function load(filename, dependencies, globals = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", filename), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, process: { env: {} }, AbortSignal, console,
    require(name) {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
    ...globals,
  });
  return exports;
}

const record = {
  name: "Test Customer", phone: "+919999999999", email: "customer@example.test",
  interest: "Split AC", message: "Please quote for two rooms.\nInstallation in Ankleshwar.",
  receivedAt: "2026-12-08T12:00:00.000Z",
};
const env = {
  SMTP_HOST: "smtp.example.test", SMTP_PORT: "465", SMTP_USER: "sender@example.test",
  SMTP_PASSWORD: "test-password", CONTACT_TO_EMAIL: "business@example.test",
  WHATSAPP_ACCESS_TOKEN: "test-token", WHATSAPP_PHONE_NUMBER_ID: "123456789",
  WHATSAPP_TO_NUMBER: "919724824327", WHATSAPP_TEMPLATE_NAME: "website_enquiry",
};
const business = load("src/data/business.ts", {});
const routing = load("src/lib/branch-routing.ts", { "@/data/business": business });
function deliveryHarness(options = {}) {
  const calls = { mail: [], fetch: [], closed: 0, transport: null };
  const service = load("src/lib/contact-delivery.ts", {
    "@/lib/branch-routing": routing,
    "nodemailer": {
      createTransport(config) {
        calls.transport = config;
        return {
          async sendMail(mail) {
            calls.mail.push(mail);
            if (options.emailFails) throw new Error("Simulated mail failure");
            return { accepted: ["business@example.test"], rejected: options.emailRejected ? ["business@example.test"] : [] };
          },
          close() { calls.closed++; },
        };
      },
    },
    "@/data/business": { businessConfig: {
      name: "Gautam Air Condition",
      contact: { email: "default@example.test", whatsappNumber: "919724824327" },
    } },
  }, {
    process: { env: options.env || env },
    fetch: async (url, init) => {
      calls.fetch.push({ url, init, body: JSON.parse(init.body) });
      assert.ok(init.signal, "Provider requests have a timeout signal");
      if (options.networkFails) throw new Error("Simulated timeout");
      return { ok: !options.whatsappFails, json: async () => options.noMessageId ? {} : { messages: [{ id: "wamid.test" }] } };
    },
  });
  return { ...service, calls };
}

test("No configuration makes no outbound requests and reports no success", async () => {
  const h = deliveryHarness({ env: {} });
  const result = await h.deliverEnquiry(record);
  assert.equal(result.email, "not_configured");
  assert.equal(result.whatsapp, "not_configured");
  assert.equal(h.calls.mail.length + h.calls.fetch.length, 0);
});

test("Both channels receive the complete enquiry; customer is Reply-To, never the recipient", async () => {
  const h = deliveryHarness();
  const result = await h.deliverEnquiry(record);
  assert.equal(result.email, "accepted"); assert.equal(result.whatsapp, "accepted");
  const mail = h.calls.mail[0];
  assert.equal(mail.to, "business@example.test");
  assert.equal(mail.from.address, "sender@example.test");
  assert.equal(mail.replyTo.address, record.email);
  for (const value of Object.values(record)) assert.ok(mail.text.includes(value));
  const wa = h.calls.fetch[0];
  assert.equal(wa.url, "https://graph.facebook.com/v27.0/123456789/messages");
  assert.equal(wa.body.to, "919724824327");
  assert.equal(wa.body.type, "template");
  assert.deepEqual(wa.body.template.components[0].parameters.map(p => p.text),
    [record.name, record.phone, record.email, record.interest, record.message.replace(/\s+/g, " ")]);
  assert.equal(h.calls.closed, 1);
  assert.equal(h.calls.transport.secure, true);
});

test("Email failure does not block WhatsApp; WhatsApp failure does not block email", async () => {
  const emailFailure = await deliveryHarness({ emailFails: true }).deliverEnquiry(record);
  assert.equal(emailFailure.email, "failed"); assert.equal(emailFailure.whatsapp, "accepted");
  const waFailure = await deliveryHarness({ whatsappFails: true }).deliverEnquiry(record);
  assert.equal(waFailure.email, "accepted"); assert.equal(waFailure.whatsapp, "failed");
});

test("Rejected SMTP recipients and WhatsApp 200 without message ID are not success", async () => {
  const result = await deliveryHarness({ emailRejected: true, noMessageId: true }).deliverEnquiry(record);
  assert.equal(result.email, "failed"); assert.equal(result.whatsapp, "failed");
});

test("Network errors are contained and preserve the other delivery result", async () => {
  const result = await deliveryHarness({ networkFails: true }).deliverEnquiry(record);
  assert.equal(result.email, "accepted"); assert.equal(result.whatsapp, "failed");
});

test("Legacy webhook remains supported without claiming email or WhatsApp delivery", async () => {
  const h = deliveryHarness({ env: { CONTACT_WEBHOOK_URL: "https://crm.example.test/enquiries" } });
  const result = await h.deliverEnquiry(record);
  assert.equal(result.webhook, "accepted"); assert.equal(result.email, "not_configured");
  assert.equal(h.calls.fetch[0].url, "https://crm.example.test/enquiries");
  assert.deepEqual(h.calls.fetch[0].body, record);
});

function routeHarness(delivery) {
  let sends = 0;
  const records = [];
  const options = [];
  const route = load("src/app/api/contact/route.ts", {
    "@/lib/branch-routing": routing,
    "next/server": { NextResponse: { json: (data, init) => Response.json(data, init) } },
    "@/lib/contact-delivery": { deliverEnquiry: async (record, settings) => { sends++; records.push(record); options.push(settings); return delivery; } },
  });
  return { post: body => route.POST(new Request("http://localhost/api/contact", {
    method: "POST", body: JSON.stringify(body),
  })), count: () => sends, records, options };
}

test("Manual WhatsApp mode never calls Meta or the legacy webhook, even with credentials", async () => {
  const h = deliveryHarness();
  const result = await h.deliverEnquiry({ ...record, branchId: "bharuch" }, { manualWhatsApp: true });
  assert.equal(result.email, "accepted");
  assert.equal(h.calls.mail[0].to, "gautamac.bh@gmail.com");
  assert.equal(h.calls.fetch.length, 0);
  const unconfigured = deliveryHarness({ env: { CONTACT_WEBHOOK_URL: "https://crm.example.test" } });
  await unconfigured.deliverEnquiry(record, { manualWhatsApp: true });
  assert.equal(unconfigured.calls.fetch.length, 0);
});

test("Manual WhatsApp remains available when email is not configured and never claims delivery", async () => {
  for (const email of ["not_configured", "failed", "accepted"]) {
    const h = routeHarness({ email, whatsapp: "not_configured" });
    const response = await h.post({ ...record, branchId: "ankleshwar", routingMode: "manual", whatsappMode: "manual" });
    assert.equal(response.status, 200);
    assert.equal(h.options[0].manualWhatsApp, true);
    const body = await response.json();
    assert.equal(body.delivery.whatsapp, "manual");
    assert.equal(body.delivery.email, email);
    assert.doesNotMatch(body.message, /WhatsApp delivery|enquiry has been received/);
  }
});

test("Verified showroom pins select their own branch; unreliable fixes require manual selection", () => {
  assert.equal(routing.hasBranchCoordinates(), true);
  for (const branch of business.businessConfig.branches) {
    const match = routing.nearestEnquiryBranch({ latitude: branch.latitude, longitude: branch.longitude, accuracy: 50 });
    assert.equal(match.branch.id, branch.id);
    assert.equal(match.needsManualChoice, false);
    assert.equal(routing.nearestEnquiryBranch({ latitude: branch.latitude, longitude: branch.longitude, accuracy: 6000 }).needsManualChoice, true);
  }
  assert.equal(routing.nearestEnquiryBranch({ latitude: 28.61, longitude: 77.20, accuracy: 50 }).needsManualChoice, true);
  assert.equal(routing.nearestEnquiryBranch({ latitude: 21.66091885, longitude: 73.0137474, accuracy: 500 }).needsManualChoice, true);
  for (const value of [null, {}, { latitude: 91, longitude: 0, accuracy: 1 }, { latitude: 21, longitude: 73, accuracy: -1 }]) {
    assert.equal(routing.isEnquiryLocation(value), false);
  }
});

test("Each branch uses its own email and WhatsApp recipients and keeps the five-parameter template", async () => {
  for (const branch of business.businessConfig.branches) {
    const h = deliveryHarness();
    await h.deliverEnquiry({ ...record, branchId: branch.id, routingMode: "manual" });
    assert.equal(h.calls.mail[0].to, branch.email);
    assert.equal(h.calls.fetch[0].body.to, branch.whatsappNumber);
    assert.match(h.calls.mail[0].text, new RegExp(branch.name));
    const params = h.calls.fetch[0].body.template.components[0].parameters;
    assert.equal(params.length, 5);
    assert.equal(params[3].text, `${branch.city} - ${record.interest}`);
  }
});

test("API verifies nearest branch and omits coordinates from notification records", async () => {
  const h = routeHarness({ email: "accepted", whatsapp: "accepted" });
  for (const branch of business.businessConfig.branches) {
    const payload = { ...record, branchId: branch.id, routingMode: "nearest",
      location: { latitude: branch.latitude, longitude: branch.longitude, accuracy: 30 } };
    const response = await h.post(payload);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).branchId, branch.id);
    assert.equal("location" in h.records.at(-1), false);
    assert.equal(h.records.at(-1).branchId, branch.id);
    assert.equal((await h.post({ ...payload, branchId: branch.id === "bharuch" ? "ankleshwar" : "bharuch" })).status, 409);
    assert.equal((await h.post({ ...payload, location: null })).status, 400);
    assert.equal((await h.post({ ...payload, location: { ...payload.location, accuracy: 6000 } })).status, 409);
  }
  assert.equal(h.count(), 2);
});

test("Manual selection works without location; invalid routing never sends", async () => {
  const h = routeHarness({ email: "accepted", whatsapp: "accepted" });
  for (const branchId of ["ankleshwar", "bharuch"]) {
    assert.equal((await h.post({ ...record, branchId, routingMode: "manual" })).status, 200);
  }
  for (const extra of [{ branchId: "unknown", routingMode: "manual" }, { branchId: "bharuch" }, { routingMode: "nearest" }, { location: {} }]) {
    assert.equal((await h.post({ ...record, ...extra })).status, 400);
  }
  assert.equal(h.count(), 2);
});

test("Invalid fields, email header injection, and honeypots never reach providers", async () => {
  const h = routeHarness({ email: "accepted", whatsapp: "accepted" });
  for (const body of [null, [], { ...record, name: {} }, { ...record, email: "a@b.test\r\nBcc: victim@example.test" }]) {
    assert.equal((await h.post(body)).status, 400);
  }
  assert.equal((await h.post({ ...record, companyWebsite: "bot" })).status, 200);
  assert.equal(h.count(), 0);
});

test("API distinguishes unavailable, failed, partial, and both-channel acceptance", async () => {
  assert.equal((await routeHarness({ email: "not_configured", whatsapp: "not_configured" }).post(record)).status, 503);
  assert.equal((await routeHarness({ email: "failed", whatsapp: "failed" }).post(record)).status, 502);
  const partial = await (await routeHarness({ email: "accepted", whatsapp: "failed" }).post(record)).json();
  assert.equal(partial.partial, true); assert.match(partial.message, /via email/);
  assert.match(partial.message, /do not need to resubmit/);
  const full = await (await routeHarness({ email: "accepted", whatsapp: "accepted" }).post(record)).json();
  assert.equal(full.partial, false); assert.match(full.message, /email and WhatsApp/);
});
