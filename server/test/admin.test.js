const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");

let token;
before(async () => {
  await h.start();
  token = await h.adminToken();
});
after(h.stop);

const api = (path, opts = {}) => h.call(path, { token, ...opts });

test("learner create, update, list filters, delete", async () => {
  const created = await api("/api/admin/learners", { method: "POST", body: { firstName: "Neo", lastName: "M", program: "preschool", monthlyFee: 1800 } });
  assert.equal(created.status, 201);
  const id = created.body._id;
  assert.equal((await api(`/api/admin/learners/${id}`, { method: "PATCH", body: { status: "waitlist" } })).body.status, "waitlist");
  assert.equal((await api("/api/admin/learners?status=active")).body.items.length, 0);
  assert.equal((await api("/api/admin/learners?status=waitlist")).body.items.length, 1);
  assert.equal((await api("/api/admin/learners?q=ne")).body.items.length, 1, "search");
  assert.equal((await api("/api/admin/learners", { method: "POST", body: { firstName: "X" } })).status, 400, "missing fields");
  assert.equal((await api("/api/admin/learners/not-an-id")).status, 404);
  assert.equal((await api(`/api/admin/learners/${id}`, { method: "DELETE" })).status, 200);
  assert.equal((await api(`/api/admin/learners/${id}`)).status, 404);
});

test("clearing an optional field removes it", async () => {
  const { body } = await api("/api/admin/learners", { method: "POST", body: { firstName: "A", lastName: "B", program: "babies", medicalNotes: "Eczema" } });
  const updated = await api(`/api/admin/learners/${body._id}`, { method: "PATCH", body: { medicalNotes: "" } });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.medicalNotes, undefined);
});

test("payments and attendance", async () => {
  const { body: l } = await api("/api/admin/learners", { method: "POST", body: { firstName: "P", lastName: "Q", program: "toddlers", monthlyFee: 2000 } });
  assert.equal((await api("/api/admin/payments", { method: "POST", body: { learner: l._id, amount: 2000, period: "2026-12" } })).status, 201);
  assert.equal((await api("/api/admin/payments", { method: "POST", body: { learner: l._id, amount: 2000, period: "Dec 2026" } })).status, 400, "period format");
  const pays = await api(`/api/admin/payments?learner=${l._id}`);
  assert.equal(pays.body.items[0].learner.firstName, "P", "learner is populated");

  assert.equal((await api("/api/admin/attendance", { method: "PUT", body: { date: "2026-12-01", records: { [l._id]: true } } })).body.saved, 1);
  assert.equal((await api("/api/admin/attendance", { method: "PUT", body: { date: "2026-12-01", records: { [l._id]: false } } })).body.saved, 1, "overwrite, not duplicate");
  const day = await api("/api/admin/attendance?date=2026-12-01");
  assert.deepEqual(day.body.records, { [l._id]: false });
  assert.equal((await api("/api/admin/attendance?date=yesterday")).status, 400);
});

test("enquiry status and notes", async () => {
  await h.call("/api/enquiries", { method: "POST", body: { parentName: "E", email: "e@x.co" } });
  const { body } = await api("/api/admin/enquiries");
  const id = body.items[0]._id;
  assert.equal((await api(`/api/admin/enquiries/${id}`, { method: "PATCH", body: { status: "contacted" } })).body.status, "contacted");
  assert.equal((await api(`/api/admin/enquiries/${id}`, { method: "PATCH", body: { status: "nonsense" } })).status, 400);
  const noted = await api(`/api/admin/enquiries/${id}/notes`, { method: "POST", body: { text: "Called back" } });
  assert.equal(noted.body.notes[0].author, h.ADMIN);
  assert.equal((await api(`/api/admin/enquiries/${id}/notes`, { method: "POST", body: { text: "  " } })).status, 400);
  assert.equal((await api("/api/admin/stats")).body.byStatus.contacted, 1);
});

test("settings: capacities and website text", async () => {
  const s = await api("/api/admin/settings");
  assert.equal(s.body.programs.length, 3, "defaults created");
  const saved = await api("/api/admin/settings", {
    method: "PUT",
    body: { site: { tagline: "  Bright   futures ", phone: "011 000 0000", bogus: "x", classes: { babies: { name: "Twinkles", details: ["a", "", "b"] }, hacker: { name: "x" } } } },
  });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.site, { tagline: "Bright futures", phone: "011 000 0000", classes: { babies: { name: "Twinkles", details: ["a", "b"] } } });
  assert.deepEqual((await h.call("/api/site")).body.site, saved.body.site, "public endpoint serves it");
  assert.equal((await api("/api/admin/settings", { method: "PUT", body: { site: { email: "nope" } } })).status, 400);
  assert.equal((await api("/api/admin/settings", { method: "PUT", body: { site: { mapUrl: "javascript:alert(1)" } } })).status, 400);
});

test("analytics responds with every section", async () => {
  const a = await api("/api/admin/analytics");
  assert.equal(a.status, 200);
  for (const key of ["totals", "monthly", "programs", "weeks", "funnel", "arrears", "lowAttendance", "transitions", "birthdays", "forecast", "insights"]) {
    assert.ok(key in a.body, key);
  }
  assert.equal(a.body.monthly.length, 12);
});

test("media admin without Cloudinary keys", async () => {
  const m = await api("/api/admin/media");
  assert.equal(m.status, 200);
  assert.equal(m.body.cloudinary, false);
  assert.equal((await api("/api/admin/media", { method: "POST", body: { publicId: "elsewhere/x" } })).status, 400, "outside our folder");
});
