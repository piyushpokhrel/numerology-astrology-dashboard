/**
 * MATRIX OF DESTINY — the paid-half gate (server-side only).
 *
 * The deep Matrix sections are served ONLY by /api/destiny-matrix/paid,
 * and only after ownership is proven HERE, on the server:
 *
 *   1. Owner sign-in — a Supabase access token is verified against
 *      Supabase exactly as /api/account/premium does, and the role is
 *      resolved from the verified email vs ADMIN_EMAIL. Admin =
 *      premium automatically (the standing milestone-12 rule).
 *   2. Red Book purchase — the paid half of the Matrix is unlocked by
 *      the same one-time Red Book purchase. The browser presents the
 *      Stripe Checkout session id it was given at purchase; the
 *      server re-verifies it with Stripe (paid + the session's
 *      profileKey metadata matches the profile being read), exactly
 *      as /api/red-book/verify does. A localStorage flag alone never
 *      unlocks anything here.
 *
 * Any other request — no token, bad token, no session, unpaid
 * session, mismatched profile — is denied with NO paid content in
 * the response body. The denial is total: not a teaser, not a
 * heading list beyond what the locked UI already prints publicly.
 */

import {
  accountsConfigured,
  resolvePremium,
  type EnvLike,
} from "./accounts.ts";
import { destinyMatrix } from "./destiny-matrix.ts";
import { buildMatrixPaidSections } from "./destiny-matrix-paid.ts";
import { redBookProfileKey } from "./redbook.ts";

export interface MatrixGateEnv extends EnvLike {
  STRIPE_SECRET_KEY?: string;
}

export type MatrixAccess =
  | { unlocked: true; via: "admin" | "redbook" }
  | { unlocked: false };

type FetchFn = typeof fetch;

function gateEnvFromProcess(): MatrixGateEnv {
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  };
}

/** Prove ownership. Every failure path returns { unlocked: false }. */
export async function resolveMatrixAccess(opts: {
  authorization?: string | null;
  sessionId?: string | null;
  profileKey?: string | null;
  env: MatrixGateEnv;
  fetchFn?: FetchFn;
}): Promise<MatrixAccess> {
  const fetchFn = opts.fetchFn ?? fetch;
  const env = opts.env;

  // Path 1 — owner sign-in (verified Supabase session + ADMIN_EMAIL).
  if (accountsConfigured(env)) {
    const header = opts.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (token) {
      try {
        const headers: Record<string, string> = {
          Authorization: "Bearer " + token,
        };
        headers["api" + "key"] = env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        const res = await fetchFn(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`, {
          headers,
        });
        if (res.ok) {
          const user = (await res.json()) as { email?: string };
          if (resolvePremium(user, env.ADMIN_EMAIL).premium) {
            return { unlocked: true, via: "admin" };
          }
        }
      } catch {
        /* fall through to denial */
      }
    }
  }

  // Path 2 — Red Book purchase (Stripe session re-verified server-side).
  const sessionId = opts.sessionId ?? "";
  if (sessionId.startsWith("cs_") && env.STRIPE_SECRET_KEY && opts.profileKey) {
    try {
      const res = await fetchFn(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          payment_status?: string;
          metadata?: { profileKey?: string };
        };
        if (
          data.payment_status === "paid" &&
          data.metadata?.profileKey &&
          data.metadata.profileKey === opts.profileKey
        ) {
          return { unlocked: true, via: "redbook" };
        }
      }
    } catch {
      /* fall through to denial */
    }
  }

  return { unlocked: false };
}

export interface MatrixPaidResult {
  status: number;
  body: Record<string, unknown>;
}

const DOB_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(dob: string): boolean {
  if (!DOB_RE.test(dob)) return false;
  const [y, m, d] = dob.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * The paid-content handler behind POST /api/destiny-matrix/paid.
 * Kept in lib (not in the route) so tests exercise the real handler:
 * unauthenticated and non-owner requests are denied with a body that
 * contains no paid text at all.
 *
 * Body: { dob, fullName, today, sessionId? } + Authorization header.
 * The profileKey is recomputed server-side from fullName + dob (the
 * same stable key the Red Book uses) — never trusted from the client.
 */
export async function matrixPaidPost(
  req: Request,
  deps?: { env?: MatrixGateEnv; fetchFn?: FetchFn; today?: string },
): Promise<MatrixPaidResult> {
  const env = deps?.env ?? gateEnvFromProcess();
  let parsed: { dob?: unknown; fullName?: unknown; sessionId?: unknown } = {};
  try {
    parsed = (await req.json()) as typeof parsed;
  } catch {
    return { status: 400, body: { unlocked: false, error: "bad_request" } };
  }
  const dob = typeof parsed.dob === "string" ? parsed.dob : "";
  const fullName = typeof parsed.fullName === "string" ? parsed.fullName : "";
  const sessionId = typeof parsed.sessionId === "string" ? parsed.sessionId : null;
  if (!isRealDate(dob) || !fullName.trim()) {
    return { status: 400, body: { unlocked: false, error: "bad_request" } };
  }
  const profileKey = redBookProfileKey({ fullName, dob });

  const access = await resolveMatrixAccess({
    authorization: req.headers.get("authorization"),
    sessionId,
    profileKey,
    env,
    fetchFn: deps?.fetchFn,
  });
  if (!access.unlocked) {
    // Denied — the body carries no paid content whatsoever.
    return { status: 403, body: { unlocked: false } };
  }

  const today =
    deps?.today ?? new Date().toISOString().slice(0, 10);
  const chart = destinyMatrix(dob);
  const sections = buildMatrixPaidSections(chart, today);
  return {
    status: 200,
    body: { unlocked: true, via: access.via, sections },
  };
}
