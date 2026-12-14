import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * MATRIX OF DESTINY — engine, reading and gate tests.
 *
 * The engine is locked against the published worked examples of the
 * canonical Ladini method (spec: files/destiny-matrix-method.md §8),
 * transcribed from five independent sources, plus the golden profile
 * cross-checked against matrix-destiny.com's own live calculator
 * output (files/matrix-destiny-site-walkthrough.md). If a formula
 * drifts, these tests fail before a wrong chart can ship.
 *
 * The gate tests exercise the real paid-content handler
 * (src/lib/destiny-matrix-gate.ts): unauthenticated and non-owner
 * requests must be denied with NO paid text in the response body.
 */

import {
  destinyMatrix,
  periodEnergyAtAge,
  reduce22,
} from "../src/lib/destiny-matrix.ts";
import { buildMatrixFreeSections } from "../src/lib/destiny-matrix-reading.ts";
import {
  buildMatrixPaidSections,
  MATRIX_PAID_HEADINGS,
} from "../src/lib/destiny-matrix-paid.ts";
import { matrixPaidPost } from "../src/lib/destiny-matrix-gate.ts";
import { redBookProfileKey } from "../src/lib/redbook.ts";

/* ------------------------------------------------------------------ */
/* Reduction rule (spec §2)                                            */
/* ------------------------------------------------------------------ */

test("MATRIX reduction — repeated digit sum, 22 never reduced", () => {
  assert.equal(reduce22(22), 22);
  assert.equal(reduce22(23), 5);
  assert.equal(reduce22(25), 7); // day 25 → The Chariot
  assert.equal(reduce22(29), 11); // day 29 → Strength
  assert.equal(reduce22(28), 10);
  assert.equal(reduce22(38), 11);
  assert.equal(reduce22(49), 13);
  assert.equal(reduce22(44), 8);
  // Year digit sums: 1987 → 25 → 7; 1999 → 28 → 10 (two rounds).
  assert.equal(destinyMatrix("1987-06-15").points.C, 7);
  assert.equal(destinyMatrix("1999-06-15").points.C, 10);
  // Day 29 → 11, and the month is never reduced (December stays 12).
  assert.equal(destinyMatrix("2000-01-29").points.A, 11);
  assert.equal(destinyMatrix("1990-12-25").points.B, 12);
});

/* ------------------------------------------------------------------ */
/* §8.1 — 15 March 1990 (Numato)                                       */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.1 — 15 Mar 1990 (Numato)", () => {
  const c = destinyMatrix("1990-03-15");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [15, 3, 19, 10, 11]);
  assert.deepEqual([p.J, p.O, p.S], [8, 5, 19]);
  assert.deepEqual([p.K, p.P, p.T], [14, 17, 7]);
  assert.deepEqual([p.L, p.Q], [3, 22]);
  assert.deepEqual([p.M, p.N], [21, 4]);
  assert.deepEqual([p.F, p.G, p.H, p.I], [18, 22, 11, 7]);
  assert.deepEqual(c.karmicTail, [21, 4, 10]);
  assert.equal(p.R, 6);
  assert.equal(p.R1, 9); // love middle
  assert.equal(p.R2, 9); // money middle
  assert.deepEqual(
    [c.purposes.personal, c.purposes.social, c.purposes.spiritual, c.purposes.planetary],
    [20, 22, 6, 10],
  );
});

/* ------------------------------------------------------------------ */
/* §8.2 — 19 April 1979 (chartdestinymatrix)                           */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.2 — 19 Apr 1979 (chartdestinymatrix)", () => {
  const c = destinyMatrix("1979-04-19");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [19, 4, 8, 4, 8]);
  assert.deepEqual([p.F, p.G, p.H, p.I], [5, 12, 12, 5]);
  assert.equal(c.sky, 8);
  assert.equal(c.earth, 9);
  assert.deepEqual([p.J, p.K, p.L, p.M], [9, 12, 16, 12]);
  assert.deepEqual([p.O, p.P, p.Q, p.N], [10, 16, 6, 16]); // published outer points
  assert.deepEqual(c.karmicTail, [12, 16, 4]);
  assert.equal(p.R, 10);
  assert.deepEqual([c.loveLine.readiness, c.loveLine.nature, c.loveLine.friction], [12, 22, 10]);
  assert.deepEqual([c.moneyLine.entry, c.moneyLine.profession, c.moneyLine.flow], [16, 8, 10]);
  assert.equal(c.purposes.personal, 17);
  assert.equal(c.fatherLine, 17);
  assert.equal(c.motherLine, 17);
  assert.equal(c.purposes.social, 7);
});

/* ------------------------------------------------------------------ */
/* §8.3 — 25 December 1990 (chartdestinymatrix)                        */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.3 — 25 Dec 1990 (chartdestinymatrix)", () => {
  const c = destinyMatrix("1990-12-25");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [7, 12, 19, 11, 13]);
  assert.deepEqual([p.F, p.G, p.H, p.I], [19, 4, 3, 18]);
  assert.equal(c.sky, 5);
  assert.equal(c.earth, 8);
  assert.deepEqual([p.J, p.K, p.L, p.M], [20, 7, 5, 6]);
  assert.deepEqual(c.karmicTail, [6, 17, 11]);
  assert.equal(p.R, 11);
  assert.deepEqual([c.loveLine.readiness, c.loveLine.nature, c.loveLine.friction], [6, 17, 11]);
  assert.deepEqual([c.moneyLine.entry, c.moneyLine.profession, c.moneyLine.flow], [5, 16, 11]);
  assert.equal(c.purposes.personal, 13);
  assert.equal(c.fatherLine, 22);
  assert.equal(c.motherLine, 22);
  assert.equal(c.purposes.social, 8);
});

/* ------------------------------------------------------------------ */
/* §8.4 — 27 October 1985 (destinymatrix.io, fullest chart)            */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.4 — 27 Oct 1985 (destinymatrix.io)", () => {
  const c = destinyMatrix("1985-10-27");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [9, 10, 5, 6, 3]);
  assert.deepEqual([p.F, p.G, p.H, p.I], [19, 15, 11, 15]);
  // All eight rays (X1 near centre, X2 near rim). The source swaps the
  // H/I letters (§10.2): values here are asserted BY POSITION — the
  // bottom-right (H = C+D) rays are 14, 7 and the bottom-left (I =
  // D+A) rays are 18, 6.
  assert.deepEqual([p.J, p.O], [12, 21]);
  assert.deepEqual([p.K, p.P], [13, 5]);
  assert.deepEqual([p.L, p.Q], [8, 13]);
  assert.deepEqual([p.M, p.N], [9, 15]);
  assert.deepEqual([p.F1, p.F2], [22, 5]);
  assert.deepEqual([p.G1, p.G2], [18, 6]);
  assert.deepEqual([p.H1, p.H2], [14, 7]);
  assert.deepEqual([p.I1, p.I2], [18, 6]);
  assert.deepEqual(c.karmicTail, [9, 15, 6]);
  assert.equal(p.R, 17); // the source's "love point"
  assert.equal(p.R2, 7); // the source's "money point"
  assert.equal(p.R1, 8); // the source's "linking/heart number"
  assert.deepEqual(
    [c.sky, c.earth, c.purposes.personal, c.purposes.social, c.purposes.spiritual, c.purposes.planetary],
    [16, 14, 3, 6, 9, 15],
  );
  assert.deepEqual(
    c.healthCard.rows.map((r) => [r.physics, r.energy, r.emotions]),
    [
      [9, 10, 19], [21, 5, 8], [12, 13, 7], [15, 16, 4],
      [3, 3, 6], [8, 9, 17], [5, 6, 11],
    ],
  );
  assert.deepEqual(c.healthCard.result, { physics: 10, energy: 8, emotions: 9 });
  // Age ring: midpoint of edge A→F at age 5 is r(9+19) = 10, as published.
  const cell = periodEnergyAtAge(c, 5);
  assert.equal(cell.startAge, 5);
  assert.equal(cell.value, 10);
  assert.equal(c.ageRing.length, 64);
});

/* ------------------------------------------------------------------ */
/* §8.5 — 19 April 1986 (matrixofdestiny.io, health + channel)         */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.5 — 19 Apr 1986 (matrixofdestiny.io)", () => {
  const c = destinyMatrix("1986-04-19");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [19, 4, 6, 11, 4]);
  assert.equal(p.M, 15);
  assert.equal(p.L, 10);
  assert.equal(p.R, 7);
  assert.equal(p.R1, 22); // published "Relationship Heart Arcana" = 22
  assert.deepEqual(
    c.healthCard.rows.map((r) => [r.physics, r.energy, r.emotions]),
    [
      [19, 4, 5], [6, 12, 18], [5, 8, 13], [9, 12, 21],
      [4, 4, 8], [10, 15, 7], [6, 11, 17],
    ],
  );
  assert.deepEqual(c.healthCard.result, { physics: 14, energy: 12, emotions: 17 });
});

/* ------------------------------------------------------------------ */
/* §8.6 — 28 November 1987 (destinymatrix.org)                         */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.6 — 28 Nov 1987 (destinymatrix.org)", () => {
  const c = destinyMatrix("1987-11-28");
  const p = c.points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [10, 11, 7, 10, 11]);
  assert.deepEqual([p.F, p.G, p.H, p.I], [21, 18, 17, 20]);
});

/* ------------------------------------------------------------------ */
/* §8.7 spot check — 17 January 2001 (astrochart.co)                   */
/* ------------------------------------------------------------------ */

test("MATRIX golden §8.7 — 17 Jan 2001 (astrochart.co)", () => {
  const p = destinyMatrix("2001-01-17").points;
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [17, 1, 3, 21, 6]);
});

/* ------------------------------------------------------------------ */
/* Golden profile — cross-checked against matrix-destiny.com live      */
/* ------------------------------------------------------------------ */

test("MATRIX golden profile 2003-01-07 — matches the live reference calculator", () => {
  const c = destinyMatrix("2003-01-07");
  const p = c.points;
  // Their output: left 7, top 1, right 5, bottom 13, centre 8;
  // corners UL 8, UR 6, BL 20, BR 18.
  assert.deepEqual([p.A, p.B, p.C, p.D, p.E], [7, 1, 5, 13, 8]);
  assert.deepEqual([p.F, p.G, p.I, p.H], [8, 6, 20, 18]);
  assert.deepEqual(c.karmicTail, [21, 7, 13]); // their "(21-7-13)"
  assert.equal(c.sky, 14);
  assert.equal(c.earth, 12);
  assert.equal(c.purposes.personal, 8);
  assert.equal(c.fatherLine, 8);
  assert.equal(c.motherLine, 8);
  assert.equal(c.purposes.social, 16);
  assert.equal(c.purposes.spiritual, 6);
  assert.equal(c.purposes.planetary, 22);
  // Their full health card, every row.
  assert.deepEqual(
    c.healthCard.rows.map((r) => [r.physics, r.energy, r.emotions]),
    [
      [7, 1, 8], [22, 10, 5], [15, 9, 6], [5, 17, 22],
      [8, 8, 16], [13, 21, 7], [5, 13, 18],
    ],
  );
  assert.deepEqual(c.healthCard.result, { physics: 12, energy: 16, emotions: 10 });
  // Channel for the golden profile.
  assert.deepEqual([c.loveLine.readiness, c.loveLine.nature, c.loveLine.friction], [21, 10, 7]);
  assert.deepEqual([c.moneyLine.entry, c.moneyLine.profession, c.moneyLine.flow], [13, 20, 7]);
});

test("MATRIX determinism — same date, identical chart", () => {
  assert.deepEqual(destinyMatrix("2003-01-07"), destinyMatrix("2003-01-07"));
  assert.deepEqual(destinyMatrix("1985-10-27"), destinyMatrix("1985-10-27"));
});

/* ------------------------------------------------------------------ */
/* Readings — free + paid builders, framing discipline                 */
/* ------------------------------------------------------------------ */

const BANNED = [/you will/i, /will definitely/i, /guaranteed/i, /you'll/i];

test("MATRIX free reading — four sections, golden facts, honest framing", () => {
  const chart = destinyMatrix("2003-01-07");
  const sections = buildMatrixFreeSections(chart, "2026-12-01");
  assert.equal(sections.length, 4);
  assert.match(sections[0].heading, /Personal Qualities/);
  assert.match(sections[1].heading, /21 – 7 – 13/);
  const all = JSON.stringify(sections);
  assert.match(all, /8 — Justice/); // centre + personal purpose
  assert.match(all, /21 — The World/); // tail head
  assert.match(all, /Traditional association, not a prediction/);
  for (const re of BANNED) assert.doesNotMatch(all, re);
});

test("MATRIX paid reading — six sections, golden facts, honest framing", () => {
  const chart = destinyMatrix("2003-01-07");
  const sections = buildMatrixPaidSections(chart, "2026-12-01");
  assert.deepEqual(sections.map((s) => s.heading), [...MATRIX_PAID_HEADINGS]);
  const all = JSON.stringify(sections);
  // Money line 13 – 20 – 7 and love line 21 – 10 – 7 surface.
  assert.match(all, /13 — Death/);
  assert.match(all, /20 — Judgement/);
  assert.match(all, /21 — The World/);
  // Health is labelled symbolism, not diagnosis.
  assert.match(all, /NOT a medical reading/);
  // Current age-ring period on 2026-12-01 (age 23): ages 23.75–25, 15.
  assert.match(all, /ages 23\.75–25/);
  assert.match(all, /15 — The Devil/);
  for (const re of BANNED) assert.doesNotMatch(all, re);
});

/* ------------------------------------------------------------------ */
/* The gate — the paid API denies non-owners totally                   */
/* ------------------------------------------------------------------ */

const GOLDEN_BODY = { dob: "2003-01-07", fullName: "Piyush Pokhrel" };
const GOLDEN_KEY = redBookProfileKey(GOLDEN_BODY);

function paidRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/destiny-matrix/paid", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

function stubFetch(handler: (url: string) => unknown): typeof fetch {
  return (async (url: string) => handler(url)) as unknown as typeof fetch;
}

test("MATRIX gate — unauthenticated request denied, no paid text in body", async () => {
  const res = await matrixPaidPost(paidRequest(GOLDEN_BODY), { env: {} });
  assert.equal(res.status, 403);
  const body = JSON.stringify(res.body);
  assert.equal(res.body.unlocked, false);
  for (const heading of MATRIX_PAID_HEADINGS) {
    assert.ok(!body.includes(heading), `denied body leaked: ${heading}`);
  }
  assert.ok(!body.includes("channel read in full"));
  assert.ok(!body.includes("Life Guidance"));
});

test("MATRIX gate — bad request and bogus session denied", async () => {
  const bad = await matrixPaidPost(paidRequest({ fullName: "X" }), { env: {} });
  assert.equal(bad.status, 400);
  const bogus = await matrixPaidPost(
    paidRequest({ ...GOLDEN_BODY, sessionId: "cs_test_fake" }),
    { env: { STRIPE_SECRET_KEY: "sk_test_x" }, fetchFn: stubFetch(() => ({ ok: false })) },
  );
  assert.equal(bogus.status, 403);
});

test("MATRIX gate — signed-in non-owner denied; owner (admin) unlocked", async () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
    ADMIN_EMAIL: "owner@example.com",
  };
  const clientFetch = stubFetch((url) =>
    url.includes("/auth/v1/user")
      ? { ok: true, json: async () => ({ email: "someone@example.com" }) }
      : { ok: false },
  );
  const denied = await matrixPaidPost(
    paidRequest(GOLDEN_BODY, { Authorization: "Bearer token123" }),
    { env, fetchFn: clientFetch, today: "2026-12-01" },
  );
  assert.equal(denied.status, 403);

  const adminFetch = stubFetch((url) =>
    url.includes("/auth/v1/user")
      ? { ok: true, json: async () => ({ email: "owner@example.com" }) }
      : { ok: false },
  );
  const open = await matrixPaidPost(
    paidRequest(GOLDEN_BODY, { Authorization: "Bearer token123" }),
    { env, fetchFn: adminFetch, today: "2026-12-01" },
  );
  assert.equal(open.status, 200);
  assert.equal(open.body.unlocked, true);
  assert.equal(open.body.via, "admin");
  const sections = open.body.sections as Array<{ heading: string }>;
  assert.deepEqual(sections.map((s) => s.heading), [...MATRIX_PAID_HEADINGS]);
});

test("MATRIX gate — Red Book purchase unlocks only its own profile", async () => {
  const env = { STRIPE_SECRET_KEY: "sk_test_x" };
  const paidFetch = stubFetch((url) =>
    url.includes("api.stripe.com")
      ? {
          ok: true,
          json: async () => ({
            payment_status: "paid",
            metadata: { profileKey: GOLDEN_KEY },
          }),
        }
      : { ok: false },
  );
  const open = await matrixPaidPost(
    paidRequest({ ...GOLDEN_BODY, sessionId: "cs_test_123" }),
    { env, fetchFn: paidFetch, today: "2026-12-01" },
  );
  assert.equal(open.status, 200);
  assert.equal(open.body.via, "redbook");

  // Same paid session, different profile → denied.
  const other = await matrixPaidPost(
    paidRequest(
      { dob: "1990-03-15", fullName: "Someone Else", sessionId: "cs_test_123" },
    ),
    { env, fetchFn: paidFetch, today: "2026-12-01" },
  );
  assert.equal(other.status, 403);

  // Unpaid session → denied.
  const unpaidFetch = stubFetch(() => ({
    ok: true,
    json: async () => ({ payment_status: "unpaid", metadata: { profileKey: GOLDEN_KEY } }),
  }));
  const unpaid = await matrixPaidPost(
    paidRequest({ ...GOLDEN_BODY, sessionId: "cs_test_123" }),
    { env, fetchFn: unpaidFetch, today: "2026-12-01" },
  );
  assert.equal(unpaid.status, 403);
});
