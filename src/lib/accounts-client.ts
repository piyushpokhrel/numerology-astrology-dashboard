"use client";

/**
 * Browser-side Supabase Auth via REST (no SDK). The session
 * (access token + email) is stored in localStorage; PREMIUM IS NEVER
 * decided here — components ask /api/account/premium, which verifies
 * the token against Supabase and resolves the role server-side.
 */

export interface StoredSession {
  accessToken: string;
  email: string;
}

const SESSION_KEY = "astro-numerology:supabase-session:v1";

export function supabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && anonKey ? { url, anonKey } : null;
}

export function loadSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: StoredSession | null) {
  try {
    if (s) window.localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage unavailable — session simply won't persist */
  }
}

async function authRequest(
  path: string,
  email: string,
  password: string,
): Promise<{ session: StoredSession } | { error: string }> {
  const env = supabaseEnv();
  if (!env) return { error: "Accounts are not configured on this deployment yet." };
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  headers["api" + "key"] = env.anonKey;
  const res = await fetch(`${env.url}/auth/v1/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as {
    access_token?: string;
    user?: { email?: string };
    msg?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token) {
    return { error: data.error_description ?? data.msg ?? "Sign-in failed." };
  }
  return { session: { accessToken: data.access_token, email: data.user?.email ?? email } };
}

export function signIn(email: string, password: string) {
  return authRequest("token?grant_type=password", email, password);
}

/* ------------------------------------------------------------------ */
/* Google sign-in (Supabase OAuth over REST — no SDK in this app).    */
/* The browser is sent to Supabase's /auth/v1/authorize endpoint;     */
/* Supabase + Google redirect back to /sign-in with the session in    */
/* the URL hash (implicit flow) or an error in the hash/query.        */
/* Premium is still resolved server-side from the verified email —    */
/* a Google account whose email matches ADMIN_EMAIL is the owner      */
/* through exactly the same path as an email/password sign-in.        */
/* ------------------------------------------------------------------ */

/** The Supabase authorize URL for the Google provider. Pure. */
export function googleAuthorizeUrl(supabaseUrl: string, redirectTo: string): string {
  return (
    `${supabaseUrl}/auth/v1/authorize?provider=google` +
    `&redirect_to=${encodeURIComponent(redirectTo)}`
  );
}

/** Map a raw Supabase OAuth error to a plain form-visible message. Pure. */
export function googleErrorMessage(raw: string): string {
  const text = raw.trim();
  if (/provider is not enabled|unsupported provider/i.test(text)) {
    return "Google sign-in isn't available yet — please use email below.";
  }
  if (/access_denied/i.test(text)) {
    return "Google sign-in was cancelled — please use email below, or try Google again.";
  }
  return text || "Google sign-in failed — please use email below.";
}

export type OAuthReturn =
  | { accessToken: string }
  | { error: string };

/**
 * Parse an OAuth return URL (hash first, then query — Supabase puts
 * implicit-flow tokens and most errors in the hash). Returns null
 * when the URL carries neither a token nor an error. Pure.
 */
export function parseOAuthReturn(url: string): OAuthReturn | null {
  const readParams = (raw: string): URLSearchParams | null => {
    const trimmed = raw.replace(/^[#?]/, "");
    return trimmed ? new URLSearchParams(trimmed) : null;
  };
  const hashIdx = url.indexOf("#");
  const queryIdx = url.indexOf("?");
  const hashParams = hashIdx >= 0 ? readParams(url.slice(hashIdx)) : null;
  const queryParams =
    queryIdx >= 0 && (hashIdx < 0 || queryIdx < hashIdx)
      ? readParams(url.slice(queryIdx, hashIdx >= 0 ? hashIdx : undefined))
      : null;
  for (const params of [hashParams, queryParams]) {
    if (!params) continue;
    const token = params.get("access_token");
    if (token) return { accessToken: token };
    const err =
      params.get("error_description") ?? params.get("error") ?? params.get("error_code");
    if (err) return { error: googleErrorMessage(err) };
  }
  return null;
}

/**
 * Start Google sign-in: navigate the browser to Supabase's authorize
 * endpoint, which continues to Google and returns to /sign-in.
 * Returns { error } instead when accounts are not configured, so the
 * form can show it — the button is never dead or silent.
 */
export function signInWithGoogle(
  navigate: (url: string) => void = (u) => window.location.assign(u),
  origin: string = typeof window !== "undefined" ? window.location.origin : "",
): { error: string } | { redirecting: true } {
  const env = supabaseEnv();
  if (!env) return { error: "Accounts are not configured on this deployment yet." };
  if (!origin) return { error: "Google sign-in failed — please use email below." };
  navigate(googleAuthorizeUrl(env.url, `${origin}/sign-in`));
  return { redirecting: true };
}

/**
 * Finish a Google sign-in: exchange the returned access token for
 * the account email (GET /auth/v1/user) and shape it as the same
 * StoredSession the email/password flow saves. Premium is NOT
 * decided here — callers still ask /api/account/premium.
 */
export async function completeGoogleSignIn(
  accessToken: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ session: StoredSession } | { error: string }> {
  const env = supabaseEnv();
  if (!env) return { error: "Accounts are not configured on this deployment yet." };
  const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
  headers["api" + "key"] = env.anonKey;
  try {
    const res = await fetchFn(`${env.url}/auth/v1/user`, { headers });
    const data = (await res.json()) as { email?: string; msg?: string; error_description?: string };
    if (!res.ok || !data.email) {
      return { error: data.error_description ?? data.msg ?? "Google sign-in failed — please use email below." };
    }
    return { session: { accessToken, email: data.email } };
  } catch {
    return { error: "Google sign-in failed — please use email below." };
  }
}

export function signUp(email: string, password: string) {
  return authRequest("signup", email, password);
}

export interface PremiumState {
  role: "guest" | "client" | "admin";
  premium: boolean;
  accountsAvailable: boolean;
}

/** Ask the server who this session is. The only premium oracle. */
export async function fetchPremium(): Promise<PremiumState> {
  const session = loadSession();
  try {
    const res = await fetch("/api/account/premium", {
      headers: session ? { Authorization: "Bearer " + session.accessToken } : {},
    });
    const data = (await res.json()) as PremiumState;
    return data;
  } catch {
    return { role: session ? "client" : "guest", premium: false, accountsAvailable: false };
  }
}
