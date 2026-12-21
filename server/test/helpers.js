// Shared test setup: an in-memory MongoDB, the Express app on a random port, and a fake Google sign-in.
const { MongoMemoryServer } = require("mongodb-memory-server");
const { OAuth2Client } = require("google-auth-library");
const mongoose = require("mongoose");

// Stand in for Google: in tests the "credential" is JSON describing the account.
OAuth2Client.prototype.verifyIdToken = async ({ idToken }) => {
  const payload = JSON.parse(idToken);
  return { getPayload: () => payload };
};

const ADMIN = "boss@example.com";
let mongo;
let server;
let base;
let ip = 0;

async function start() {
  mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGODB_URI: mongo.getUri("hollywoodstar_test"),
    JWT_SECRET: "test-secret",
    ADMIN_EMAILS: ADMIN,
    GOOGLE_CLIENT_ID: "test-client-id",
  });
  const app = require("../src/app");
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  base = `http://127.0.0.1:${server.address().port}`;
}

async function stop() {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
}

// Each call looks like a different visitor, so rate limits only apply when a test asks for them.
async function call(path, { token, method = "GET", body, ip: from } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": from || `10.0.${Math.floor(++ip / 250)}.${ip % 250}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null), headers: res.headers };
}

const credential = (email, verified = true) => JSON.stringify({ email, email_verified: verified, name: "Test Person" });
const signIn = (path, email, verified) => call(path, { method: "POST", body: { credential: credential(email, verified) } });

async function adminToken() {
  const res = await signIn("/api/auth/google", ADMIN);
  if (res.status !== 200) throw new Error("admin sign-in failed: " + JSON.stringify(res.body));
  return res.body.token;
}

module.exports = { start, stop, call, signIn, adminToken, ADMIN, baseUrl: () => base };
