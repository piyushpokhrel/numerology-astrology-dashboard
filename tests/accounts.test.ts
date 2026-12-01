/**
 * Milestone 12 — accounts: role resolution, premium bypass logic,
 * config reporting. No real credentials anywhere: env objects are
 * fabricated, sessions are mocked user objects.
 *
 * Rules under test:
 *  - admin email → admin + premium automatically
 *  - any other signed-in email → client, not premium
 *  - no session → guest, not premium
 *  - accountsAvailable is false until BOTH Supabase env vars exist
 *  - config status reports key presence as booleans only
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  accountsConfigured,
  configStatus,
  isPremium,
  resolvePremium,
  resolveRole,
} from "../src/lib/accounts.ts";

const ADMIN = "owner@example.com";

test("ACCOUNTS: role resolution — admin / client / guest", () => {
  assert.equal(resolveRole(ADMIN, ADMIN), "admin");
  assert.equal(resolveRole("Owner@Example.com", ADMIN), "admin", "case-insensitive");
  assert.equal(resolveRole("customer@example.com", ADMIN), "client");
  assert.equal(resolveRole(null, ADMIN), "guest");
  assert.equal(resolveRole(undefined, ADMIN), "guest");
  assert.equal(resolveRole("customer@example.com", undefined), "client", "no ADMIN_EMAIL set → nobody is admin");
  assert.equal(resolveRole(ADMIN, undefined), "client", "without ADMIN_EMAIL even the owner address is a client");
});

test("ACCOUNTS: premium bypass logic with mocked sessions", () => {
  assert.deepEqual(resolvePremium({ email: ADMIN }, ADMIN), { role: "admin", premium: true });
  assert.deepEqual(resolvePremium({ email: "customer@example.com" }, ADMIN), { role: "client", premium: false });
  assert.deepEqual(resolvePremium(null, ADMIN), { role: "guest", premium: false });
  assert.deepEqual(resolvePremium({}, ADMIN), { role: "guest", premium: false });
  assert.equal(isPremium("admin"), true);
  assert.equal(isPremium("client"), false);
  assert.equal(isPremium("guest"), false);
});

test("ACCOUNTS: config reporting — accountsAvailable + booleans only", () => {
  assert.equal(accountsConfigured({}), false);
  assert.equal(accountsConfigured({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" }), false);
  assert.equal(
    accountsConfigured({
      NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
    }),
    true,
  );
  const status = configStatus({
    NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
    ADMIN_EMAIL: ADMIN,
    GEMINI_API_KEY: "g",
  });
  assert.deepEqual(status, {
    accountsAvailable: true,
    adminConfigured: true,
    stripeConfigured: false,
    geminiConfigured: true,
    supabaseConfigured: true,
  });
  // Booleans only — no value from the env leaks into the status object.
  assert.ok(!JSON.stringify(status).includes("anon"));
  assert.ok(!JSON.stringify(status).includes(ADMIN));
});

/* ------------------------------------------------------------------ */
/* Milestone 18 — Google sign-in (Supabase OAuth over REST).          */
/* The OAuth helpers are pure / dependency-injected, so no real       */
/* Google provider is involved: navigation and fetch are fakes.       */
/* ------------------------------------------------------------------ */

import {
  completeGoogleSignIn,
  googleAuthorizeUrl,
  googleErrorMessage,
  parseOAuthReturn,
  signInWithGoogle,
} from "../src/lib/accounts-client.ts";

const SUPA = "https://proj.supabase.co";
const ORIGIN = "https://numerology-astrology-dashboard.vercel.app";

function withSupabaseEnv(run: () => void | Promise<void>) {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = SUPA;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  const restore = () => {
    if (prevUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  };
  return Promise.resolve()
    .then(run)
    .finally(restore);
}

test("GOOGLE: authorize URL carries provider=google and the /sign-in redirect", () => {
  const url = googleAuthorizeUrl(SUPA, `${ORIGIN}/sign-in`);
  assert.equal(
    url,
    `${SUPA}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(`${ORIGIN}/sign-in`)}`,
  );
  assert.ok(url.includes("provider=google"));
});

test("GOOGLE: signInWithGoogle navigates to the authorize URL; unconfigured → error, no navigation", async () => {
  await withSupabaseEnv(() => {
    const visited: string[] = [];
    const result = signInWithGoogle((u) => visited.push(u), ORIGIN);
    assert.deepEqual(result, { redirecting: true });
    assert.deepEqual(visited, [googleAuthorizeUrl(SUPA, `${ORIGIN}/sign-in`)]);
  });
  // No Supabase env → a form-visible error and the browser stays put.
  const visited: string[] = [];
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try {
    const result = signInWithGoogle((u) => visited.push(u), ORIGIN);
    assert.ok("error" in result && result.error.length > 0);
    assert.deepEqual(visited, []);
  } finally {
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  }
});

test("GOOGLE: OAuth return parsing — token, provider-not-enabled error, plain URL", () => {
  assert.deepEqual(
    parseOAuthReturn(`${ORIGIN}/sign-in#access_token=tok123&token_type=bearer&type=signup`),
    { accessToken: "tok123" },
  );
  const denied = parseOAuthReturn(
    `${ORIGIN}/sign-in#error=server_error&error_description=${encodeURIComponent("Unsupported provider: provider is not enabled")}`,
  );
  assert.ok(denied && "error" in denied);
  assert.match(denied.error, /isn't available yet/);
  assert.equal(parseOAuthReturn(`${ORIGIN}/sign-in`), null);
  assert.equal(googleErrorMessage("access_denied"), "Google sign-in was cancelled — please use email below, or try Google again.");
});

test("GOOGLE: completing sign-in shapes the stored session; failures surface as errors", async () => {
  await withSupabaseEnv(async () => {
    const okFetch = (async (url: string, init?: { headers?: Record<string, string> }) => {
      assert.equal(url, `${SUPA}/auth/v1/user`);
      assert.equal(init?.headers?.Authorization, "Bearer tok123");
      return { ok: true, json: async () => ({ email: "owner@example.com" }) };
    }) as unknown as typeof fetch;
    assert.deepEqual(await completeGoogleSignIn("tok123", okFetch), {
      session: { accessToken: "tok123", email: "owner@example.com" },
    });
    const badFetch = (async () => ({
      ok: false,
      json: async () => ({ msg: "invalid token" }),
    })) as unknown as typeof fetch;
    const failed = await completeGoogleSignIn("tok123", badFetch);
    assert.ok("error" in failed && failed.error === "invalid token");
  });
});
