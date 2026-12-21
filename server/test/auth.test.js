const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const h = require("./helpers");

before(h.start);
after(h.stop);

test("health and sign-in config are public", async () => {
  assert.equal((await h.call("/api/health")).status, 200);
  const cfg = await h.call("/api/auth/config");
  assert.equal(cfg.status, 200);
  assert.equal(cfg.body.googleClientId, "test-client-id");
});

test("staff sign-in only for ADMIN_EMAILS, any letter case", async () => {
  assert.equal((await h.signIn("/api/auth/google", "Boss@Example.com")).status, 200);
  assert.equal((await h.signIn("/api/auth/google", "someone@example.com")).status, 403);
  assert.equal((await h.signIn("/api/auth/google", h.ADMIN, false)).status, 403, "unverified Google email");
  assert.equal((await h.call("/api/auth/google", { method: "POST", body: {} })).status, 400, "missing credential");
});

test("admin routes require an admin session", async () => {
  assert.equal((await h.call("/api/admin/learners")).status, 401, "no token");
  assert.equal((await h.call("/api/admin/learners", { token: "garbage" })).status, 401, "bad token");
  const noRole = jwt.sign({ email: h.ADMIN }, "test-secret");
  assert.equal((await h.call("/api/admin/learners", { token: noRole })).status, 401, "token without a role");
  const parentRole = jwt.sign({ role: "parent", email: h.ADMIN }, "test-secret");
  assert.equal((await h.call("/api/admin/learners", { token: parentRole })).status, 401, "parent role");
  const otherSecret = jwt.sign({ role: "admin", email: h.ADMIN }, "not-the-secret");
  assert.equal((await h.call("/api/admin/learners", { token: otherSecret })).status, 401, "forged signature");
  const expired = jwt.sign({ role: "admin", email: h.ADMIN, exp: Math.floor(Date.now() / 1000) - 60 }, "test-secret");
  assert.equal((await h.call("/api/admin/learners", { token: expired })).status, 401, "expired");
  assert.equal((await h.call("/api/admin/me", { token: await h.adminToken() })).status, 200);
});
