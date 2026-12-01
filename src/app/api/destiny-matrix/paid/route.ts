/**
 * POST /api/destiny-matrix/paid — the deep Matrix of Destiny sections.
 *
 * Thin wrapper over src/lib/destiny-matrix-gate.ts: the paid half of
 * the Matrix analysis exists only behind that gate. Ownership is
 * proven server-side (owner sign-in via the verified Supabase session
 * + ADMIN_EMAIL, or the Red Book purchase via a Stripe Checkout
 * session re-verified with Stripe). Denied requests receive no paid
 * content — see the gate module for the full contract.
 */

import { NextResponse } from "next/server";
import { matrixPaidPost } from "@/lib/destiny-matrix-gate";

export async function POST(req: Request) {
  const { status, body } = await matrixPaidPost(req);
  return NextResponse.json(body, { status });
}
