const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");

before(h.start);
after(h.stop);

test("enrolment enquiry is saved and appears for staff", async () => {
  const res = await h.call("/api/enquiries", {
    method: "POST",
    body: { parentName: "Thandi M", email: "THANDI@Example.com", phone: "072 000 0000", childName: "Zola", program: "toddlers", message: "Hi" },
  });
  assert.equal(res.status, 201);
  const list = await h.call("/api/admin/enquiries", { token: await h.adminToken() });
  assert.equal(list.body.total, 1);
  assert.equal(list.body.items[0].email, "thandi@example.com");
  assert.equal(list.body.items[0].status, "new");
});

test("enquiry validation", async () => {
  const bad = async (body) => (await h.call("/api/enquiries", { method: "POST", body })).status;
  assert.equal(await bad({ email: "a@b.co" }), 400, "name required");
  assert.equal(await bad({ parentName: "A" }), 400, "email required");
  assert.equal(await bad({ parentName: "A", email: "not-an-email" }), 400, "email format");
  assert.equal(await bad({ parentName: "A", email: "a@b.co", program: "university" }), 400, "unknown class");
  assert.equal(await bad({ parentName: "A", email: "a@b.co", childDob: "not a date" }), 400, "bad date");
});

test("honeypot submissions are accepted but not stored", async () => {
  const token = await h.adminToken();
  const before = (await h.call("/api/admin/enquiries", { token })).body.total;
  const res = await h.call("/api/enquiries", { method: "POST", body: { parentName: "Bot", email: "bot@spam.co", website: "http://spam" } });
  assert.equal(res.status, 201);
  assert.equal((await h.call("/api/admin/enquiries", { token })).body.total, before);
});

test("enquiries are rate limited per visitor", async () => {
  const statuses = [];
  for (let i = 0; i < 7; i++) {
    statuses.push((await h.call("/api/enquiries", { method: "POST", ip: "203.0.113.9", body: { parentName: "P", email: `p${i}@x.co` } })).status);
  }
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429, 429]);
});

test("public site text and media endpoints", async () => {
  const site = await h.call("/api/site");
  assert.equal(site.status, 200);
  assert.deepEqual(site.body.site, {});
  const media = await h.call("/api/media");
  assert.equal(media.status, 200);
  assert.deepEqual(media.body.items, []);
});

test("bad request bodies get clear 4xx errors, not 500", async () => {
  const send = async (body) => {
    const res = await fetch(`${h.baseUrl()}/api/enquiries`, { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": "198.51.100.7" }, body });
    return { status: res.status, body: await res.json() };
  };
  const broken = await send("{not json");
  assert.equal(broken.status, 400);
  assert.match(broken.body.error, /couldn't be read/);
  const huge = await send(JSON.stringify({ parentName: "x".repeat(60000), email: "a@b.co" }));
  assert.equal(huge.status, 413);
  assert.match(huge.body.error, /too much/);
});

test("rate limiter forgets visitors once their window has passed", async () => {
  const { rateLimit } = require("../src/middleware/rateLimit");
  const realNow = Date.now;
  let clock = 1_000_000;
  Date.now = () => clock;
  try {
    const limit = rateLimit({ windowMs: 1000, max: 1 });
    const hit = (ip) => {
      let status = 200;
      limit({ headers: { "x-forwarded-for": ip } }, { status: (s) => ((status = s), { json: () => {} }) }, () => {});
      return status;
    };
    assert.equal(hit("a"), 200);
    assert.equal(hit("a"), 429, "second hit within the window");
    clock += 1500;
    assert.equal(hit("a"), 200, "allowed again after the window");
  } finally {
    Date.now = realNow;
  }
});

test("unknown API routes return JSON 404", async () => {
  const res = await h.call("/api/nope");
  assert.equal(res.status, 404);
  assert.equal(res.body.error, "Not found");
});
