const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const h = require("./helpers");

let admin, parent, mine, sibling, other;
const enrolled = () => new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1).toISOString();

before(async () => {
  await h.start();
  admin = await h.adminToken();
  const add = async (data) => (await h.call("/api/admin/learners", { token: admin, method: "POST", body: data })).body;
  mine = await add({ firstName: "Amahle", lastName: "D", program: "babies", monthlyFee: 2000, enrolledOn: enrolled(), guardianEmail: "Mum@Example.com", notes: "STAFF ONLY" });
  sibling = await add({ firstName: "Lwazi", lastName: "D", program: "preschool", monthlyFee: 1800, enrolledOn: enrolled(), guardianEmail: "mum@example.com" });
  other = await add({ firstName: "Other", lastName: "Child", program: "toddlers", monthlyFee: 2000, enrolledOn: enrolled(), guardianEmail: "else@example.com" });
  await add({ firstName: "Gone", lastName: "C", program: "toddlers", status: "left", guardianEmail: "left@example.com" });
  const period = new Date().toISOString().slice(0, 7);
  await h.call("/api/admin/payments", { token: admin, method: "POST", body: { learner: mine._id, amount: 2000, period, notes: "INTERNAL" } });
  for (const [title, audience] of [["For all", "all"], ["Babies only", "babies"], ["Toddlers only", "toddlers"]]) {
    await h.call("/api/admin/notices", { token: admin, method: "POST", body: { title, body: "x", audience } });
  }
  parent = (await h.signIn("/api/auth/parent/google", "MUM@example.com")).body.token;
});
after(h.stop);

const p = (path, opts = {}) => h.call(path, { token: parent, ...opts });

test("parent sign-in rules", async () => {
  assert.ok(parent, "linked parent signs in");
  assert.equal((await h.signIn("/api/auth/parent/google", "stranger@example.com")).status, 403);
  assert.equal((await h.signIn("/api/auth/parent/google", "mum@example.com", false)).status, 403, "unverified");
  assert.equal((await h.signIn("/api/auth/parent/google", "left@example.com")).status, 403, "child has left");
  assert.equal((await h.signIn("/api/auth/google", "mum@example.com")).status, 403, "not staff");
});

test("roles never cross", async () => {
  for (const path of ["/api/admin/me", "/api/admin/learners", "/api/admin/analytics"]) assert.equal((await p(path)).status, 401, path);
  assert.equal((await h.call("/api/parent/me", { token: admin })).status, 401);
});

test("parent sees only their own children, without staff notes", async () => {
  const me = await p("/api/parent/me");
  assert.deepEqual(me.body.children.map((c) => c.firstName), ["Amahle", "Lwazi"]);
  assert.ok(!JSON.stringify(me.body).includes("STAFF ONLY"));
  assert.equal(me.headers.get("cache-control"), "no-store");
  for (const sub of ["attendance", "fees"]) assert.equal((await p(`/api/parent/children/${other._id}/${sub}`)).status, 404);
  assert.equal((await p(`/api/parent/children/${other._id}`, { method: "PATCH", body: { address: "x" } })).status, 404);
  assert.equal((await p("/api/parent/children/not-an-id/fees")).status, 404);
});

test("fees match the admin figure and hide internal notes", async () => {
  const fees = await p(`/api/parent/children/${mine._id}/fees`);
  assert.equal(fees.body.owing, 4000);
  assert.equal(fees.body.months.length, 2);
  assert.ok(!JSON.stringify(fees.body).includes("INTERNAL"));
  const a = await h.call("/api/admin/analytics", { token: admin });
  assert.equal(a.body.arrears.find((x) => x.learner.name === "Amahle D").owing, 4000);
});

test("notices are filtered to the family's classes", async () => {
  const titles = (await p("/api/parent/notices")).body.items.map((n) => n.title).sort();
  assert.deepEqual(titles, ["Babies only", "For all"]);
});

test("parents can edit only contact details and medical notes", async () => {
  const res = await p(`/api/parent/children/${mine._id}`, {
    method: "PATCH",
    body: { medicalNotes: "Egg allergy", monthlyFee: 1, status: "left", guardianEmail: "evil@example.com", program: "preschool", notes: "x" },
  });
  assert.equal(res.status, 200);
  const after = (await h.call(`/api/admin/learners/${mine._id}`, { token: admin })).body;
  assert.equal(after.medicalNotes, "Egg allergy");
  assert.equal(after.monthlyFee, 2000);
  assert.equal(after.status, "active");
  assert.equal(after.guardianEmail, "mum@example.com");
  assert.equal(after.program, "babies");
  assert.equal(after.notes, "STAFF ONLY");
  assert.deepEqual(after.parentUpdatedFields, ["medicalNotes"]);
  assert.equal((await p(`/api/parent/children/${mine._id}`, { method: "PATCH", body: { address: "x".repeat(301) } })).status, 400);
  assert.equal((await h.call(`/api/admin/learners/${mine._id}/seen`, { token: admin, method: "POST" })).status, 200);
  assert.equal((await h.call(`/api/admin/learners/${mine._id}`, { token: admin })).body.parentUpdatedAt, undefined);
});

test("access ends as soon as the link is removed", async () => {
  await h.call(`/api/admin/learners/${mine._id}`, { token: admin, method: "PATCH", body: { guardianEmail: "" } });
  assert.deepEqual((await p("/api/parent/me")).body.children.map((c) => c.firstName), ["Lwazi"]);
  await h.call(`/api/admin/learners/${sibling._id}`, { token: admin, method: "PATCH", body: { status: "left" } });
  assert.equal((await p("/api/parent/me")).status, 401);
});
