import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * GOLDEN REFERENCE CASES (milestone 15) — the engines checked against
 * values PUBLISHED by third parties, plus full-stack determinism.
 *
 * Why this file exists: the competitor pattern this product refuses
 * is an accuracy claim with no evidence. Here the evidence is locked
 * in code — if an engine change moves any position outside the stated
 * tolerance of a published value, the build fails.
 *
 * TOLERANCE: published tables print to 1 arc-minute (0.0167°) and the
 * reference charts below were computed with the Swiss Ephemeris — the
 * same ephemeris family astronomy-engine reproduces. Every case was
 * probed before being locked: the largest observed difference was
 * 0.018°, so the locked tolerance is 0.05° throughout — inside the
 * 0.1° ceiling, never tuned per-case to force a pass.
 *
 * SOURCES (all public, cited per case):
 *  - astrotheme.com chart pages, which publish the Astro-Databank
 *    (Rodden) birth records and positions.
 *  - natalcharts.com Einstein page (same Astro-Databank record,
 *    Rodden AA) — its Vedic table for the sidereal case.
 *  - astro-seek.com online ephemerides (00:00 UT daily tables).
 *  - Rajvidya Astro (rajvidya.com) published Lahiri sidereal
 *    ephemeris — noon table, ayanamsa 23.857° for 2000-01-01.
 */

import { coreProfile } from "../src/lib/numerology.ts";
import { chineseProfile, yearOutlook } from "../src/lib/chinese.ts";
import { westernChart, type ChartInput, type PlanetName } from "../src/lib/western.ts";
import { vedicChart } from "../src/lib/vedic.ts";
import {
  calculatorAnswer,
  toolChinese,
  toolCoreNumbers,
  toolDasha,
  toolPersonalCycles,
  toolWestern,
  type ChatContext,
} from "../src/lib/chat-tools.ts";
import type { Profile } from "../src/lib/profile.ts";

const TOL = 0.05; // degrees — see header

function close(actual: number, expected: number, label: string) {
  const diff = Math.abs(actual - expected);
  assert.ok(diff <= TOL, `${label}: engine ${actual.toFixed(3)} vs published ${expected.toFixed(3)} (diff ${diff.toFixed(3)} > ${TOL})`);
}

function pos(chart: ReturnType<typeof westernChart>, body: PlanetName): number {
  return chart.positions.find((p) => p.body === body)!.longitude;
}

/* ------------------------------------------------------------------ */
/* Case 1 — Albert Einstein (Astro-Databank, Rodden AA)               */
/* Born 14 Mar 1879, 11:30 LMT, Ulm (48.40°N, 9.99°E) = 10:50 UT.     */
/* Published (astrotheme): Sun 23°30′ Pisces, Moon 14°32′ Sagittarius,*/
/* Ascendant 11°38′ Cancer, MC 12°50′ Pisces.                         */
/* Published Vedic (natalcharts, same record): sidereal Moon          */
/* 22°21′ Scorpio in Jyeshtha pada 2; sidereal Sun 1°20′ Pisces.      */
/* ------------------------------------------------------------------ */

test("GOLDEN REF 1 — Einstein: Western big three + MC match the published chart", () => {
  const chart = westernChart({
    utc: new Date(Date.UTC(1879, 2, 14, 10, 50, 0)),
    latitude: 48.4,
    longitudeEast: 9.99,
  });
  close(pos(chart, "Sun"), 330 + 23.5, "Einstein Sun"); // 23°30′ Pisces
  close(pos(chart, "Moon"), 240 + 14 + 32 / 60, "Einstein Moon"); // 14°32′ Sagittarius
  close(chart.ascendant, 90 + 11 + 38 / 60, "Einstein Ascendant"); // 11°38′ Cancer
  close(chart.midheaven, 330 + 12 + 50 / 60, "Einstein MC"); // 12°50′ Pisces
  assert.equal(chart.ascendantSign, "Cancer");
});

test("GOLDEN REF 1 — Einstein: Vedic Moon/Sun + nakshatra match the published sidereal table", () => {
  const chart = vedicChart({
    utc: new Date(Date.UTC(1879, 2, 14, 10, 50, 0)),
    latitude: 48.4,
    longitudeEast: 9.99,
  });
  const moon = chart.grahas.find((g) => g.body === "Moon")!;
  const sun = chart.grahas.find((g) => g.body === "Sun")!;
  close(moon.sidereal, 210 + 22 + 21 / 60, "Einstein sidereal Moon"); // 22°21′ Scorpio
  close(sun.sidereal, 330 + 1 + 20 / 60, "Einstein sidereal Sun"); // 1°20′ Pisces
  assert.equal(chart.moonNakshatra.name, "Jyeshtha");
  assert.equal(chart.moonNakshatra.pada, 2);
});

/* ------------------------------------------------------------------ */
/* Case 2 — Marilyn Monroe (Astro-Databank via astrotheme;            */
/* corroborated by the published Matrix Software chart report).       */
/* Born 1 Jun 1926, 09:30 PST, Los Angeles (34.0522°N, 118.2437°W)    */
/* = 17:30 UT. Published: Sun 10°27′ Gemini, Moon 19°06′ Aquarius,    */
/* Ascendant 13°04′ Leo, MC 6°00′ Taurus.                             */
/* ------------------------------------------------------------------ */

test("GOLDEN REF 2 — Monroe: Western big three + MC match the published chart", () => {
  const chart = westernChart({
    utc: new Date(Date.UTC(1926, 5, 1, 17, 30, 0)),
    latitude: 34.0522,
    longitudeEast: -118.2437,
  });
  close(pos(chart, "Sun"), 60 + 10 + 27 / 60, "Monroe Sun"); // 10°27′ Gemini
  close(pos(chart, "Moon"), 300 + 19 + 6 / 60, "Monroe Moon"); // 19°06′ Aquarius
  close(chart.ascendant, 120 + 13 + 4 / 60, "Monroe Ascendant"); // 13°04′ Leo
  close(chart.midheaven, 30 + 6, "Monroe MC"); // 6°00′ Taurus
  assert.equal(chart.ascendantSign, "Leo");
});

/* ------------------------------------------------------------------ */
/* Case 3 — astro-seek ephemeris, 2000-01-01 00:00 UT.                */
/* Published row: sidereal time 06:39:51; Sun 9°51′ Capricorn,        */
/* Moon 7°17′ Scorpio, Mercury 1°06′ Capricorn, Venus 0°57′           */
/* Sagittarius, Mars 27°34′ Aquarius, Jupiter 25°13′ Aries,           */
/* Saturn 10°24′ Taurus, Uranus 14°47′ Aquarius, Neptune 3°10′        */
/* Aquarius, Pluto 11°26′ Sagittarius.                                */
/* ------------------------------------------------------------------ */

const EPHEMERIS_CASES: ReadonlyArray<{
  label: string;
  utc: Date;
  lstPublishedDeg: number;
  bodies: ReadonlyArray<{ body: PlanetName; longitude: number }>;
}> = [
  {
    label: "astro-seek ephemeris 2000-01-01 00:00 UT",
    utc: new Date(Date.UTC(2000, 0, 1, 0, 0, 0)),
    lstPublishedDeg: (6 + 39 / 60 + 51 / 3600) * 15, // sidereal time 06:39:51
    bodies: [
      { body: "Sun", longitude: 270 + 9 + 51 / 60 },
      { body: "Moon", longitude: 210 + 7 + 17 / 60 },
      { body: "Mercury", longitude: 270 + 1 + 6 / 60 },
      { body: "Venus", longitude: 240 + 0 + 57 / 60 },
      { body: "Mars", longitude: 300 + 27 + 34 / 60 },
      { body: "Jupiter", longitude: 0 + 25 + 13 / 60 },
      { body: "Saturn", longitude: 30 + 10 + 24 / 60 },
      { body: "Uranus", longitude: 300 + 14 + 47 / 60 },
      { body: "Neptune", longitude: 300 + 3 + 10 / 60 },
      { body: "Pluto", longitude: 240 + 11 + 26 / 60 },
    ],
  },
  {
    // astro-seek ephemeris, June 1990, day 1, 00:00 UT.
    // Published row: sidereal time 16:36:53; Sun 10°15′ Gemini,
    // Moon 17°54′ Virgo, Mercury 15°50′ Taurus, Venus 1°49′ Taurus,
    // Mars 0°30′ Aries, Jupiter 12°48′ Cancer, Saturn 24°45′
    // Capricorn, Uranus 8°41′ Capricorn, Neptune 14°03′ Capricorn,
    // Pluto 15°43′ Scorpio.
    label: "astro-seek ephemeris 1990-06-01 00:00 UT",
    utc: new Date(Date.UTC(1990, 5, 1, 0, 0, 0)),
    lstPublishedDeg: (16 + 36 / 60 + 53 / 3600) * 15, // sidereal time 16:36:53
    bodies: [
      { body: "Sun", longitude: 60 + 10 + 15 / 60 },
      { body: "Moon", longitude: 150 + 17 + 54 / 60 },
      { body: "Mercury", longitude: 30 + 15 + 50 / 60 },
      { body: "Venus", longitude: 30 + 1 + 49 / 60 },
      { body: "Mars", longitude: 0 + 0 + 30 / 60 },
      { body: "Jupiter", longitude: 90 + 12 + 48 / 60 },
      { body: "Saturn", longitude: 270 + 24 + 45 / 60 },
      { body: "Uranus", longitude: 270 + 8 + 41 / 60 },
      { body: "Neptune", longitude: 270 + 14 + 3 / 60 },
      { body: "Pluto", longitude: 210 + 15 + 43 / 60 },
    ],
  },
];

for (const c of EPHEMERIS_CASES) {
  test(`GOLDEN REF — ${c.label}: all ten longitudes + sidereal time match`, () => {
    const chart = westernChart({ utc: c.utc, latitude: 51.5, longitudeEast: 0 });
    for (const { body, longitude } of c.bodies) {
      close(pos(chart, body), longitude, `${c.label} ${body}`);
    }
    close(chart.lstDegrees, c.lstPublishedDeg, `${c.label} LST`);
  });
}

/* ------------------------------------------------------------------ */
/* Case 5 — Rajvidya published Lahiri sidereal ephemeris.             */
/* 2000-01-01 noon row (ayanamsa 23.857°, as printed in the table's   */
/* header): Sun 16.52° Sagittarius, Moon 19.47° Libra (Swati, pada    */
/* 4), Mars 4.12° Aquarius, Mercury 8.05° Sagittarius, Jupiter 1.40°  */
/* Aries, Venus 7.72° Scorpio, Saturn 16.54° Aries — absolute          */
/* sidereal longitudes below. Probed at 12:00 UT, the instant the     */
/* published noon values correspond to.                               */
/* ------------------------------------------------------------------ */

test("GOLDEN REF 5 — Rajvidya Lahiri ephemeris 2000-01-01: sidereal grahas + Moon nakshatra match", () => {
  const chart = vedicChart({
    utc: new Date(Date.UTC(2000, 0, 1, 12, 0, 0)),
    latitude: 28.61,
    longitudeEast: 77.21,
  });
  const published: ReadonlyArray<{ body: PlanetName; sidereal: number }> = [
    { body: "Sun", sidereal: 240 + 16.52 },
    { body: "Moon", sidereal: 180 + 19.47 },
    { body: "Mars", sidereal: 300 + 4.12 },
    { body: "Mercury", sidereal: 240 + 8.05 },
    { body: "Jupiter", sidereal: 0 + 1.4 },
    { body: "Venus", sidereal: 210 + 7.72 },
    { body: "Saturn", sidereal: 0 + 16.54 },
  ];
  for (const { body, sidereal } of published) {
    const g = chart.grahas.find((x) => x.body === body)!;
    close(g.sidereal, sidereal, `Rajvidya sidereal ${body}`);
  }
  assert.equal(chart.moonNakshatra.name, "Swati");
  assert.equal(chart.moonNakshatra.pada, 4);
  // The ayanamsa the table prints for this date, and the code's value.
  close(chart.ayanamsa, 23.857, "Rajvidya ayanamsa 2000-01-01");
});

/* ------------------------------------------------------------------ */
/* DETERMINISM — the full engine stack, twice, deep-equal.            */
/* This is the consistency guarantee stated on the Science page:      */
/* same birth details → same chart, same numbers, every time.         */
/* ------------------------------------------------------------------ */

const GOLDEN_PROFILE: Profile = {
  fullName: "Piyush Pokhrel",
  dob: "2003-01-07",
  birthTime: "09:50",
  birthPlace: "Ghorahi, Dang, Nepal",
  createdAt: "2026-11-26T00:00:00.000Z",
  updatedAt: "2026-11-26T00:00:00.000Z",
};
const GOLDEN_INPUT: ChartInput = {
  utc: new Date("2003-01-07T04:05:00Z"), // 09:50 Asia/Kathmandu
  latitude: 28.0483,
  longitudeEast: 82.4866,
};

const SECOND_PROFILE: Profile = {
  fullName: "Marilyn Monroe",
  dob: "1926-06-01",
  birthTime: "09:30",
  birthPlace: "Los Angeles, USA",
  createdAt: "2026-11-26T00:00:00.000Z",
  updatedAt: "2026-11-26T00:00:00.000Z",
};
const SECOND_INPUT: ChartInput = {
  utc: new Date("1926-06-01T17:30:00Z"), // 09:30 PST
  latitude: 34.0522,
  longitudeEast: -118.2437,
};

function fullStack(profile: Profile, input: ChartInput, today: string) {
  return {
    core: coreProfile(profile.fullName, profile.dob, today),
    chinese: chineseProfile(profile.dob),
    outlook2027: yearOutlook(chineseProfile(profile.dob), 2027),
    western: westernChart(input),
    vedic: vedicChart(input),
  };
}

test("DETERMINISM — golden profile: full engine stack is identical across repeated runs", () => {
  const a = fullStack(GOLDEN_PROFILE, GOLDEN_INPUT, "2026-11-29");
  const b = fullStack(GOLDEN_PROFILE, GOLDEN_INPUT, "2026-11-29");
  assert.deepEqual(a, b);
  // Locked golden facts (verified across milestones 1–14):
  assert.equal(a.core.lifePath, 4);
  assert.equal(a.chinese.animal, "Horse");
  assert.equal(a.chinese.element, "Water");
  assert.equal(a.western.ascendantSign, "Pisces");
  assert.equal(a.vedic.moonNakshatra.name, "Shatabhisha");
  assert.equal(a.vedic.moonNakshatra.pada, 3);
});

test("DETERMINISM — second profile: full engine stack is identical across repeated runs", () => {
  const a = fullStack(SECOND_PROFILE, SECOND_INPUT, "2026-11-29");
  const b = fullStack(SECOND_PROFILE, SECOND_INPUT, "2026-11-29");
  assert.deepEqual(a, b);
  assert.equal(a.western.ascendantSign, "Leo");
  assert.equal(a.chinese.animal, "Tiger");
});

test("DETERMINISM — chat calculator: same question + profile yields identical facts on repeat calls", () => {
  const ctx: ChatContext = {
    profile: GOLDEN_PROFILE,
    chartInput: GOLDEN_INPUT,
    today: "2026-11-29",
  };
  const questions = [
    "What is my life path and how is it derived?",
    "What dasha am I in?",
    "my personal year for 2027",
    "what is my chinese sign?",
    "Show today's Panchanga",
    "Show my western chart",
  ];
  for (const q of questions) {
    const first = calculatorAnswer(q, ctx);
    const second = calculatorAnswer(q, ctx);
    assert.deepEqual(second, first, `calculator answer drifted for "${q}"`);
  }
  // The underlying tools, called directly, are equally stable.
  assert.deepEqual(toolCoreNumbers(GOLDEN_PROFILE, ctx.today), toolCoreNumbers(GOLDEN_PROFILE, ctx.today));
  assert.deepEqual(toolPersonalCycles(GOLDEN_PROFILE.dob, "2027-06-01"), toolPersonalCycles(GOLDEN_PROFILE.dob, "2027-06-01"));
  assert.deepEqual(toolChinese(GOLDEN_PROFILE.dob), toolChinese(GOLDEN_PROFILE.dob));
  assert.deepEqual(toolDasha(ctx, ctx.today), toolDasha(ctx, ctx.today));
  assert.deepEqual(toolWestern(ctx), toolWestern(ctx));
});
