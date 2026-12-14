import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * DEEP EXPLANATIONS (milestone 16) — the layered per-section
 * explanations of /report, plus the time-events layer. Locked facts:
 *
 *   Golden profile (Piyush Pokhrel, 2003-01-07, Ghorahi fixture):
 *   Life Path derivation MUST show the compound 13 reducing to 4 with
 *   the components 1 + 7 + 5; the Chaldean name compound is 56; the
 *   Moon's nakshatra is Shatabhisha, pada 3; the Chinese sign is the
 *   Water Horse (zodiac year 2002, because CNY 2003 fell on Feb 1).
 *   On 2026-11-29 the running Mahadasha is Saturn (2025-08-23 →
 *   2044-08-23) and the running Antardasha is Saturn (→ 2028-08-26).
 *
 *   A second profile must produce its OWN values throughout — none of
 *   the golden profile's distinctive values may leak into it.
 *
 *   Every period instance the engines produce must carry a non-empty
 *   events & occasions text whose dates match the engine output
 *   exactly, framed as traditional association — with NO predictive
 *   phrasing anywhere in the events layer.
 */

import {
  buildExplanations,
  type ReportExplanations,
} from "../src/lib/explanations.ts";
import {
  challenges,
  coreProfile,
  displayNumber,
  pinnacles,
  type CoreProfile,
} from "../src/lib/numerology.ts";
import { chineseProfile, CNY_DATES } from "../src/lib/chinese.ts";
import { westernChart, type ChartInput } from "../src/lib/western.ts";
import {
  antardashas,
  dashaAt,
  vedicChart,
} from "../src/lib/vedic.ts";
import type { Profile } from "../src/lib/profile.ts";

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

const SECOND: Profile = {
  fullName: "Asha Sharma",
  dob: "1995-11-23",
  birthTime: "12:00",
  birthPlace: "Toronto, Canada",
  createdAt: "2026-11-26T00:00:00.000Z",
  updatedAt: "2026-11-26T00:00:00.000Z",
};

// Toronto — 12:00 EST = 17:00 UTC.
const TORONTO_INPUT: ChartInput = {
  utc: new Date("1995-11-23T17:00:00.000Z"),
  latitude: 43.6532,
  longitudeEast: -79.3832,
};

const ON_DATE = "2026-11-29";

function build(profile: Profile, input: ChartInput): ReportExplanations {
  return buildExplanations({
    profile,
    onDateISO: ON_DATE,
    chartInput: input,
    core: coreProfile(profile.fullName, profile.dob, ON_DATE),
    chinese: chineseProfile(profile.dob),
    western: westernChart(input),
    vedic: vedicChart(input),
  });
}

const golden = build(GOLDEN, GHORAHI_INPUT);
const second = build(SECOND, TORONTO_INPUT);

/** Every human-readable string in an explanation set, joined. */
function allText(ex: ReportExplanations): string {
  const parts: string[] = [];
  for (const s of ex.sections) {
    parts.push(s.title, s.source, ...s.whatItIs, ...s.derivation, ...s.connections);
    for (const r of s.readings) parts.push(r.heading, ...r.lines);
    for (const p of s.periods) parts.push(p.label, p.span, p.rulerLabel, p.events);
  }
  return parts.join("\n");
}

function wordCount(ex: ReportExplanations, id: string): number {
  const s = ex.sections.find((x) => x.id === id)!;
  const txt = [
    ...s.whatItIs,
    ...s.derivation,
    ...s.readings.flatMap((r) => [r.heading, ...r.lines]),
    ...s.connections,
    ...s.periods.map((p) => p.events),
  ].join(" ");
  return txt.split(/\s+/).filter(Boolean).length;
}

/* ------------------------------------------------------------------ */
/* Golden values, in the derivations                                   */
/* ------------------------------------------------------------------ */

test("EXPLAIN golden — Life Path derivation shows compound 13 → 4 with its components", () => {
  const d = golden.numerology.derivation.join("\n");
  assert.ok(d.includes("1 + 7 + 5 = 13"), "components shown: 1 + 7 + 5 = 13");
  assert.ok(d.includes("13 → 1+3 = 4"), "reduction shown: 13 → 1+3 = 4");
  assert.ok(d.includes("Your Life Path is 4"), "Life Path 4 stated");
});

test("EXPLAIN golden — name derivations show both tables and the Chaldean compound 56", () => {
  const d = golden.numerology.derivation.join("\n");
  assert.ok(d.includes("P — Pythagorean 7 · Chaldean 8"), "letter tables side by side");
  assert.ok(d.includes("total compound 56"), "Chaldean compound 56");
  assert.ok(d.includes("PIYUSH = 24, POKHREL = 32"), "Chaldean word sums");
  assert.ok(d.includes("Soul Urge 5"), "Soul Urge derived");
  assert.ok(d.includes("Personality 7"), "Personality derived");
});

test("EXPLAIN golden — Vedic derivation shows Shatabhisha pada 3 and the ayanamsa math", () => {
  const d = golden.vedic.derivation.join("\n");
  assert.ok(d.includes("Shatabhisha"), "nakshatra named in derivation");
  assert.ok(d.includes("pada 3"), "pada 3 in derivation");
  assert.ok(d.includes("23.8991°") || d.includes("23.90°"), "ayanamsa value shown");
  const readings = golden.vedic.readings.map((r) => r.heading).join(" ");
  assert.ok(readings.includes("Shatabhisha"), "pada reading present");
  assert.ok(readings.includes("Aquarius"), "Lagna Aquarius read");
});

test("EXPLAIN golden — Chinese derivation shows the CNY boundary and Water Horse", () => {
  const d = golden.chinese.derivation.join("\n");
  assert.ok(d.includes("2003-02-01"), "CNY 2003 date shown");
  assert.ok(d.includes("zodiac year, 2002") || d.includes("zodiac year 2002"), "boundary rule applied");
  const headings = golden.chinese.readings.map((r) => r.heading).join(" ");
  assert.ok(headings.includes("Water Horse"), "Water Horse read");
  assert.ok(headings.includes("Goat"), "secret friend Goat read");
  assert.ok(headings.includes("Rat"), "clash Rat read");
});

test("EXPLAIN golden — Western derivation shows the sign division and Pisces Ascendant", () => {
  const d = golden.western.derivation.join("\n");
  assert.ok(d.includes("Pisces"), "Ascendant Pisces in derivation");
  assert.ok(d.includes("floor(longitude ÷ 30)"), "sign rule stated");
  assert.equal(golden.western.readings.length, 12, "10 planets + chart ruler + balance readings");
});

test("EXPLAIN depth — every main section carries 250+ words of real content", () => {
  for (const id of ["numerology", "chinese", "western", "vedic"]) {
    assert.ok(wordCount(golden, id) >= 250, `${id} has ${wordCount(golden, id)} words (≥250)`);
  }
});

/* ------------------------------------------------------------------ */
/* Second profile — its own values, no leakage                         */
/* ------------------------------------------------------------------ */

test("EXPLAIN second profile — its own values throughout", () => {
  const text = allText(second);
  assert.ok(text.includes("Wood Pig"), "second profile is the Wood Pig");
  assert.ok(
    second.numerology.derivation.join("\n").includes("11 + 5 + 6 = 22"),
    "second Life Path components 11 + 5 + 6 = 22",
  );
  assert.ok(text.includes("ASHA = "), "second profile's own name in the word sums");
});

test("EXPLAIN second profile — no golden values leak", () => {
  const text = allText(second);
  for (const goldenOnly of ["Shatabhisha", "Water Horse", "Piyush", "1 + 7 + 5 = 13", "Ghorahi"]) {
    assert.ok(!text.includes(goldenOnly), `no leak of "${goldenOnly}"`);
  }
  const goldenText = allText(golden);
  assert.ok(!goldenText.includes("Wood Pig"), "no reverse leak of Wood Pig");
  assert.ok(!goldenText.includes("Asha"), "no reverse leak of the second name");
});

/* ------------------------------------------------------------------ */
/* Hygiene — no placeholders, deterministic                            */
/* ------------------------------------------------------------------ */

test("EXPLAIN hygiene — no placeholder tokens in any generated explanation", () => {
  for (const [name, ex] of [["golden", golden], ["second", second]] as const) {
    const text = allText(ex);
    assert.ok(!text.includes("{"), `${name}: no "{" token`);
    assert.ok(!text.includes("${"), `${name}: no template residue`);
    assert.ok(!/TODO/i.test(text), `${name}: no TODO`);
    assert.ok(!/Lorem/i.test(text), `${name}: no Lorem`);
    assert.ok(!/sample/i.test(text), `${name}: no "sample"`);
    assert.ok(!text.includes("undefined"), `${name}: no "undefined"`);
    assert.ok(!/\bNaN\b/.test(text), `${name}: no NaN`);
  }
});

test("EXPLAIN determinism — same input, identical output", () => {
  assert.deepEqual(build(GOLDEN, GHORAHI_INPUT), golden);
  assert.deepEqual(build(SECOND, TORONTO_INPUT), second);
});

/* ------------------------------------------------------------------ */
/* TIME-EVENTS layer — every period instance, engine-exact spans       */
/* ------------------------------------------------------------------ */

test("TIME golden — Pinnacles 1–4 carry engine-exact age spans and events", () => {
  const pin = pinnacles(GOLDEN.dob);
  const periods = golden.numerology.periods.filter((p) => p.kind === "pinnacle");
  assert.equal(periods.length, 4);
  for (const [i, p] of periods.entries()) {
    const engine = pin.pinnacles[i];
    assert.equal(p.span, `Ages ${engine.startAge}–${engine.endAge ?? "end of life"}`);
    // Both-ways display is the site's product rule: a master pinnacle
    // renders "11/2", never a bare 11.
    assert.equal(p.rulerLabel, `Number ${displayNumber(engine.value)}`);
    assert.ok(p.events.length > 40, `Pinnacle ${engine.index} events non-empty`);
  }
  assert.equal(periods[0].span, "Ages 0–32", "golden Pinnacle 1 span locked");
  assert.equal(periods[0].rulerLabel, "Number 8", "golden Pinnacle 1 value locked");
});

test("TIME golden — Challenges carry the engine's values and spans", () => {
  const chal = challenges(GOLDEN.dob);
  const periods = golden.numerology.periods.filter((p) => p.kind === "challenge");
  assert.equal(periods.length, 4);
  const byLabel = new Map(periods.map((p) => [p.label, p]));
  assert.equal(byLabel.get("First Challenge")?.rulerLabel, `Number ${chal.first}`);
  assert.equal(byLabel.get("Second Challenge")?.rulerLabel, `Number ${chal.second}`);
  assert.equal(byLabel.get("Main Challenge")?.rulerLabel, `Number ${chal.main}`);
  assert.equal(byLabel.get("Fourth Challenge")?.rulerLabel, `Number ${chal.fourth}`);
  assert.equal(byLabel.get("Main Challenge")?.current, true, "Main Challenge in force");
});

test("TIME golden — personal cycles for the report date carry the core values", () => {
  const core: CoreProfile = coreProfile(GOLDEN.fullName, GOLDEN.dob, ON_DATE);
  const py = golden.numerology.periods.find((p) => p.kind === "personal-year")!;
  const pm = golden.numerology.periods.find((p) => p.kind === "personal-month")!;
  const pd = golden.numerology.periods.find((p) => p.kind === "personal-day")!;
  assert.equal(py.rulerLabel, `Number ${core.personalYear}`);
  assert.equal(pm.rulerLabel, `Number ${core.personalMonth}`);
  assert.equal(pd.rulerLabel, `Number ${core.personalDay}`);
  assert.equal(py.span, "2026-01-01 → 2026-12-31");
  assert.equal(pd.span, ON_DATE);
  assert.ok(py.current && pm.current && pd.current, "all three cycles current");
});

test("TIME golden — full Mahadasha sequence with engine-exact dates; Saturn current, Mercury next", () => {
  const vedic = vedicChart(GHORAHI_INPUT);
  const periods = golden.vedic.periods.filter((p) => p.kind === "mahadasha");
  assert.equal(periods.length, vedic.dashas.length, "the full listed sequence is covered");
  for (const [i, p] of periods.entries()) {
    const d = vedic.dashas[i];
    assert.equal(p.label.startsWith(`${d.lord} Mahadasha`), true);
    assert.equal(p.span, `${d.startISO.slice(0, 10)} → ${d.endISO.slice(0, 10)}`);
    assert.ok(p.events.length > 40, `${d.lord} events non-empty`);
  }
  const current = periods.find((p) => p.current)!;
  assert.equal(current.label, "Saturn Mahadasha");
  assert.equal(current.span, "2025-08-23 → 2044-08-23");
  const next = periods[periods.indexOf(current) + 1];
  assert.equal(next.label, "Mercury Mahadasha");
  assert.ok(next.span.startsWith("2044-08-23"), "next period starts where Saturn ends");
});

test("TIME golden — Antardashas of the current Mahadasha, engine-exact; Saturn–Saturn current", () => {
  const vedic = vedicChart(GHORAHI_INPUT);
  const maha = dashaAt(vedic.dashas, new Date(`${ON_DATE}T12:00:00`))!;
  const subs = antardashas(maha);
  const periods = golden.vedic.periods.filter((p) => p.kind === "antardasha");
  assert.equal(periods.length, 9, "all nine sub-periods of the running Mahadasha");
  for (const [i, p] of periods.entries()) {
    assert.equal(p.span, `${subs[i].startISO.slice(0, 10)} → ${subs[i].endISO.slice(0, 10)}`);
    assert.equal(p.rulerLabel, subs[i].lord);
  }
  const current = periods.find((p) => p.current)!;
  assert.equal(current.label, "Saturn Antardasha (inside Saturn Mahadasha)");
  assert.equal(current.span, "2025-08-23 → 2028-08-26");
});

test("TIME golden — Chinese year outlook entries carry CNY dates and relations", () => {
  const periods = golden.chinese.periods;
  assert.equal(periods.length, 5, "five year-by-year entries");
  const first = periods[0];
  assert.equal(first.label, "2026 — Fire Horse year");
  assert.ok(first.span.includes(CNY_DATES[2026]), "CNY 2026 date in span");
  assert.equal(first.current, true, "2026 is the running year on the report date");
  const y2027 = periods.find((p) => p.label.startsWith("2027"))!;
  assert.ok(y2027.events.includes("secret-friend"), "2027 read as the secret-friend year");
});

test("TIME framing — every period's events are framed as traditional association, never prediction", () => {
  for (const [name, ex] of [["golden", golden], ["second", second]] as const) {
    assert.ok(ex.allPeriods.length >= 30, `${name}: the full period set is present (${ex.allPeriods.length})`);
    for (const p of ex.allPeriods) {
      assert.ok(p.events.length > 0, `${name} ${p.label}: events non-empty`);
      assert.ok(/radition/.test(p.events), `${name} ${p.label}: framed as tradition`);
      assert.ok(
        p.events.includes("not a prediction"),
        `${name} ${p.label}: carries the not-a-prediction label`,
      );
      assert.ok(!/you will/i.test(p.events), `${name} ${p.label}: no "you will"`);
      assert.ok(!/will definitely/i.test(p.events), `${name} ${p.label}: no "will definitely"`);
      assert.ok(!/guaranteed/i.test(p.events), `${name} ${p.label}: no guarantees`);
      assert.ok(!/you'll/i.test(p.events), `${name} ${p.label}: no "you'll"`);
    }
  }
});

test("TIME second profile — its own periods and dates, none of the golden spans", () => {
  const saturnGolden = golden.vedic.periods.find(
    (p) => p.kind === "mahadasha" && p.current,
  )!;
  const secondCurrent = second.vedic.periods.find(
    (p) => p.kind === "mahadasha" && p.current,
  )!;
  assert.ok(secondCurrent, "second profile has a current Mahadasha");
  assert.notEqual(
    `${secondCurrent.label}|${secondCurrent.span}`,
    `${saturnGolden.label}|${saturnGolden.span}`,
    "second profile's current period is its own",
  );
  const secondText = second.allPeriods.map((p) => `${p.label} ${p.span}`).join("\n");
  assert.ok(!secondText.includes("2044-08-23"), "golden Saturn end date does not leak");
  const secondPin = second.numerology.periods.filter((p) => p.kind === "pinnacle");
  const enginePin = pinnacles(SECOND.dob);
  assert.equal(secondPin[0].span, `Ages ${enginePin.pinnacles[0].startAge}–${enginePin.pinnacles[0].endAge}`);
});
