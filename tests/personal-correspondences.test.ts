import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * PERSONAL CORRESPONDENCES (milestone 14) — the general metaphysics
 * table applied to a profile's OWN chart. The golden profile's values
 * below were computed by the site's engines for the Ghorahi fixture
 * (2003-01-07 09:50 local = 04:05 UTC) and are locked here:
 *
 *   Western Ascendant Pisces → traditional chart ruler Jupiter, in
 *   Leo, house 6 → correspondence 3 / Tin / Thursday / 183.58 Hz.
 *   On 2026-11-29 the Vimshottari Mahadasha AND Antardasha are both
 *   Saturn → 8 / Lead / Saturday / 147.85 Hz — and Saturn's 8 is also
 *   the profile's Attitude (8) and its active Pinnacle 1 value (8),
 *   so a Saturn/8 convergence MUST be reported.
 *   Life Path 4 → Rahu in the Mulank table; Rahu is a node, so no
 *   metal and no weekday may be claimed for it.
 *   Sun in Capricorn → Gold / Sunday.
 *
 * A second profile (different name, DOB, place) must produce its own
 * values — no golden numbers may leak into it.
 */

import { personalCorrespondences } from "../src/lib/personal-correspondences.ts";
import { correspondence } from "../src/lib/metaphysics.ts";
import type { Profile } from "../src/lib/profile.ts";
import type { ChartInput } from "../src/lib/western.ts";

const GOLDEN: Profile = {
  fullName: "Piyush Pokhrel",
  dob: "2003-01-07",
  birthTime: "09:50",
  birthPlace: "Ghorahi, Dang, Nepal",
  createdAt: "2026-11-26T00:00:00.000Z",
  updatedAt: "2026-11-26T00:00:00.000Z",
};

// Ghorahi, Dang, Nepal — 09:50 local (UTC+5:45) = 04:05 UTC.
const GHORAHI_INPUT: ChartInput = {
  utc: new Date("2003-01-07T04:05:00.000Z"),
  latitude: 28.0483,
  longitudeEast: 82.4866,
};

const ON_DATE = "2026-11-29";

const golden = personalCorrespondences(GOLDEN, ON_DATE, GHORAHI_INPUT);

test("PERSONAL golden — chart ruler is Jupiter with its full correspondence", () => {
  const ruler = golden.keyPlanets.find((k) => k.roles.includes("chart-ruler"));
  assert.ok(ruler, "a chart ruler key planet exists");
  assert.equal(ruler.planet, "Jupiter");
  assert.equal(golden.ascendantSign, "Pisces");
  assert.equal(ruler.correspondence.number, 3);
  assert.equal(ruler.correspondence.metal, "Tin");
  assert.equal(ruler.correspondence.weekday, "Thursday");
  assert.equal(ruler.correspondence.toneHz, 183.58);
  assert.equal(ruler.correspondence.toneNote, "F#");
  assert.equal(ruler.placement?.sign, "Leo");
  assert.equal(ruler.placement?.house, 6);
});

test("PERSONAL golden — current Mahadasha AND Antardasha lord is Saturn (8 / Lead / Saturday)", () => {
  const maha = golden.keyPlanets.find((k) => k.roles.includes("mahadasha-lord"));
  const antar = golden.keyPlanets.find((k) => k.roles.includes("antardasha-lord"));
  assert.ok(maha && antar, "both period lords are key planets");
  assert.equal(maha.planet, "Saturn");
  assert.equal(antar.planet, "Saturn");
  // Both roles land on the SAME key-planet entry, with both reasons kept.
  assert.equal(maha, antar);
  assert.equal(maha.roles.length, 2);
  for (const c of [maha.correspondence]) {
    assert.equal(c.number, 8);
    assert.equal(c.metal, "Lead");
    assert.equal(c.weekday, "Saturday");
    assert.equal(c.toneHz, 147.85);
    assert.equal(c.toneNote, "D");
  }
  assert.equal(maha.placement?.sign, "Gemini");
});

test("PERSONAL golden — Saturn/8 convergence links Attitude 8 and active Pinnacle 1 value 8", () => {
  const conv = golden.convergences.find((c) => c.planet === "Saturn");
  assert.ok(conv, "a Saturn convergence is reported");
  assert.equal(conv.number, 8);
  assert.ok(
    conv.routes.some((r) => r.includes("Attitude")),
    `routes name the Attitude: ${conv.routes.join(" | ")}`,
  );
  assert.ok(
    conv.routes.some((r) => r.includes("Pinnacle 1")),
    `routes name the active Pinnacle: ${conv.routes.join(" | ")}`,
  );
  assert.ok(conv.routes.some((r) => r.includes("Mahadasha")), "routes name the Mahadasha route");
  assert.ok(conv.routes.length >= 4, "at least four independent routes");
  // The underlying links themselves:
  const attitude = golden.numberLinks.find((l) => l.label === "Attitude");
  assert.equal(attitude?.value, 8);
  assert.equal(attitude?.planet, "Saturn");
  const pinnacle = golden.numberLinks.find((l) => l.label.includes("Pinnacle"));
  assert.equal(pinnacle?.value, 8);
  assert.equal(pinnacle?.planet, "Saturn");
  assert.equal(golden.activePinnacle.index, 1);
  assert.equal(golden.activePinnacle.value, 8);
});

test("PERSONAL golden — Life Path 4 links to Rahu, with NO metal/weekday claimed", () => {
  const lp = golden.numberLinks.find((l) => l.label === "Life Path");
  assert.ok(lp);
  assert.equal(lp.value, 4);
  assert.equal(lp.root, 4);
  assert.equal(lp.planet, "Rahu");
  assert.equal(lp.correspondence?.number, 4);
  assert.equal(lp.correspondence?.metal, null);
  assert.equal(lp.correspondence?.weekday, null);
  assert.match(lp.note, /no metal and\s+no weekday|no metal.*no weekday/i);
  // Rahu is also key here (Moon's nakshatra Shatabhisha is Rahu-ruled)
  // and must still carry no placement in the Western bodies and no tone.
  const rahu = golden.keyPlanets.find((k) => k.planet === "Rahu");
  assert.ok(rahu, "Rahu is a key planet via the nakshatra lordship");
  assert.ok(rahu.roles.includes("nakshatra-lord"));
  assert.equal(rahu.placement, null);
  assert.ok(rahu.nodePlacement, "the mean sidereal node placement is reported instead");
  assert.equal(rahu.correspondence.toneHz, 0);
});

test("PERSONAL golden — Sun placement is Capricorn with Gold / Sunday", () => {
  const sun = golden.placements.find((p) => p.planet === "Sun");
  assert.ok(sun);
  assert.equal(sun.sign, "Capricorn");
  assert.equal(sun.house, 11);
  assert.equal(sun.correspondence.number, 1);
  assert.equal(sun.correspondence.metal, "Gold");
  assert.equal(sun.correspondence.weekday, "Sunday");
  assert.equal(sun.correspondence.toneHz, 136.1);
  // The Sun is also a key planet.
  assert.ok(golden.keyPlanets.some((k) => k.planet === "Sun" && k.roles.includes("sun")));
});

test("PERSONAL golden — all ten placements carry the general table's values, outer planets keep nulls", () => {
  assert.equal(golden.placements.length, 10);
  for (const p of golden.placements) {
    const general = correspondence(p.planet);
    assert.deepEqual(p.correspondence, general, `${p.planet} matches the general table`);
    assert.ok(p.house >= 1 && p.house <= 12);
  }
  for (const outer of ["Uranus", "Neptune", "Pluto"]) {
    const p = golden.placements.find((x) => x.planet === outer)!;
    assert.equal(p.correspondence.number, null, `${outer} has no Mulank number`);
    assert.equal(p.correspondence.metal, null, `${outer} has no classical metal`);
    assert.equal(p.correspondence.weekday, null, `${outer} has no classical weekday`);
    assert.ok(p.correspondence.toneHz > 0, `${outer} still has a Cousto tone (modern)`);
  }
  // Every number link is accounted for: 9 core numbers, each either
  // linked to the graha the Mulank table actually gives, or honestly null.
  assert.equal(golden.numberLinks.length, 9);
  for (const l of golden.numberLinks) {
    if (l.root >= 1 && l.root <= 9) assert.ok(l.planet, `${l.label} links somewhere`);
    else assert.equal(l.planet, null, `${l.label} (root ${l.root}) honestly unlinked`);
  }
  // Determinism.
  assert.deepEqual(personalCorrespondences(GOLDEN, ON_DATE, GHORAHI_INPUT), golden);
});

/* ------------------------------------------------------------------ */
/* Second profile — its own chart, no golden leakage                   */
/* ------------------------------------------------------------------ */

const SECOND: Profile = {
  fullName: "Maria Garcia",
  dob: "1988-11-02",
  birthTime: "12:00",
  birthPlace: "New York, USA",
  createdAt: "2026-11-26T00:00:00.000Z",
  updatedAt: "2026-11-26T00:00:00.000Z",
};

// New York — 12:00 local (EST, UTC−5) = 17:00 UTC.
const NYC_INPUT: ChartInput = {
  utc: new Date("1988-11-02T17:00:00.000Z"),
  latitude: 40.71,
  longitudeEast: -74.01,
};

const second = personalCorrespondences(SECOND, ON_DATE, NYC_INPUT);

test("PERSONAL second profile — key planets are ITS OWN (Capricorn Ascendant → Saturn ruler; Moon Mahadasha)", () => {
  assert.equal(second.ascendantSign, "Capricorn");
  const ruler = second.keyPlanets.find((k) => k.roles.includes("chart-ruler"));
  assert.equal(ruler?.planet, "Saturn"); // Capricorn's traditional ruler — not golden's Jupiter
  const maha = second.keyPlanets.find((k) => k.roles.includes("mahadasha-lord"));
  assert.equal(maha?.planet, "Moon"); // not golden's Saturn Mahadasha
  assert.equal(maha?.correspondence.metal, "Silver");
  assert.equal(maha?.correspondence.weekday, "Monday");
  const nak = second.keyPlanets.find((k) => k.roles.includes("nakshatra-lord"));
  assert.equal(nak?.planet, "Ketu"); // Magha is Ketu-ruled
  assert.equal(nak?.correspondence.metal, null);
  assert.equal(nak?.correspondence.weekday, null);
});

test("PERSONAL second profile — placements and links differ from golden; nothing leaks", () => {
  const sun2 = second.placements.find((p) => p.planet === "Sun")!;
  assert.equal(sun2.sign, "Scorpio"); // golden's Sun is Capricorn
  assert.notEqual(sun2.sign, golden.placements.find((p) => p.planet === "Sun")!.sign);
  const lp2 = second.numberLinks.find((l) => l.label === "Life Path")!;
  assert.equal(lp2.value, 3); // golden's Life Path is 4
  assert.equal(lp2.planet, "Jupiter");
  // No convergence may cite golden's signature Saturn/Attitude/Pinnacle
  // combination for this profile: her Attitude is 4 and Pinnacle 1 is 4.
  const attitude2 = second.numberLinks.find((l) => l.label === "Attitude")!;
  assert.equal(attitude2.value, 4);
  assert.equal(attitude2.planet, "Rahu");
  // Outer planets keep their honest nulls for her too.
  for (const outer of ["Uranus", "Neptune", "Pluto"]) {
    const p = second.placements.find((x) => x.planet === outer)!;
    assert.equal(p.correspondence.metal, null);
    assert.equal(p.correspondence.weekday, null);
    assert.equal(p.correspondence.number, null);
  }
  // Her convergences, whatever they are, are computed from HER data:
  // each must pair a key-planet (chart) route with a number route from
  // HER core numbers — e.g. Moon/2 via her Moon + Mahadasha + Birthday 2,
  // Sun/1 via her Sun + her active Pinnacle (Pinnacle 2 at age 38) value 1.
  assert.ok(second.convergences.length >= 1, "her chart has convergences of its own");
  for (const c of second.convergences) {
    assert.ok(c.routes.length >= 2, "a convergence needs two or more independent routes");
    assert.equal(c.correspondence.number, c.number);
    assert.ok(
      second.keyPlanets.some((k) => k.planet === c.planet),
      `${c.planet} convergence rests on a key planet in HER chart`,
    );
    assert.ok(
      second.numberLinks.some((l) => l.planet === c.planet),
      `${c.planet} convergence rests on one of HER core numbers`,
    );
  }
  const moonConv = second.convergences.find((c) => c.planet === "Moon");
  assert.ok(moonConv, "her Moon/2 convergence exists");
  assert.equal(moonConv.number, 2);
  assert.ok(moonConv.routes.some((r) => r.includes("Birthday")));
  // And golden's Saturn convergence must NOT appear for her: her
  // Mahadasha is the Moon, and neither her Attitude nor her active
  // Pinnacle carries 8.
  assert.ok(!second.convergences.some((c) => c.planet === "Saturn"));
});
