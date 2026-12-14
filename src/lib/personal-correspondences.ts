/**
 * PERSONAL CORRESPONDENCES (milestone 14) — the general metaphysics
 * table (metaphysics.ts) applied to ONE person's own chart.
 *
 * The general table is the same for everyone: Sun = 1 / Gold / Sunday,
 * Saturn = 8 / Lead / Saturday, and so on. This module joins that table
 * to a single profile's computed chart, so the visitor sees what the
 * table says about THEIR planets, THEIR core numbers and THEIR current
 * periods. Nothing here is hardcoded to any person and nothing is
 * invented:
 *
 *   - Placements come from westernChart() (tropical, whole-sign).
 *   - Key-planet status comes from chartRuler(), the Vedic Moon's
 *     nakshatra lord, and dashaAt()/antardashaAt() for the given date.
 *   - Number links use GRAHA_NUMBERS (the Mulank table, MODERN Indian
 *     numerology) matched against the profile's own core numbers from
 *     coreProfile()/pinnacles()/challenges(). A number with no graha
 *     (0 — the Mulank table runs 1–9) reports NO link; none is forced.
 *   - Rahu and Ketu carry Mulank numbers (4 and 7) but are lunar
 *     nodes, not classical planets: the Agrippa table gives them no
 *     metal and no weekday, and this module never invents one. Their
 *     tone is likewise absent (correspondence() returns 0 Hz) — the
 *     Cosmic Octave is defined on orbital periods of bodies.
 *   - Convergences are reported ONLY when the computed data actually
 *     matches: a planet must be key in this chart by a chart route
 *     (luminary, ruler, nakshatra lord, period lord) AND at least one
 *     of the profile's core numbers must carry that planet's number.
 *
 * Labels, exactly as in metaphysics.ts: metals + weekdays are
 * TRADITIONAL (Agrippa's classical table), numbers are MODERN
 * (Mulank), tones are MODERN (Cousto's Cosmic Octave, 1978 — the
 * audible octave of an orbital frequency, never a planet's actual
 * sound). Correspondences are a traditional frame placed over computed
 * positions; they are not physics, and nothing here is medical or
 * financial advice.
 */

import { correspondence, CORRESPONDENCE_SOURCE, type Correspondence } from "./metaphysics.ts";
import {
  chartRuler,
  westernChart,
  type ChartInput,
  type PlanetPosition,
  type WesternChart,
  type ZodiacSign,
} from "./western.ts";
import {
  antardashaAt,
  dashaAt,
  GRAHA_NUMBERS,
  vedicChart,
  type DashaLord,
  type VedicChart,
} from "./vedic.ts";
import {
  challenges,
  coreProfile,
  parseISODate,
  pinnacles,
  reduceNumber,
  type Pinnacle,
} from "./numerology.ts";
import { PLACE_PRESETS, DEFAULT_LOCATION } from "./geo.ts";
import type { Profile } from "./profile.ts";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One planet's placement in THIS profile's Western chart, joined with its general correspondence. */
export interface PersonalPlacement {
  planet: string;
  sign: ZodiacSign;
  /** Whole-sign house, 1–12. */
  house: number;
  degreeInSign: number;
  longitude: number;
  correspondence: Correspondence;
}

export type KeyPlanetRole =
  | "sun"
  | "moon"
  | "chart-ruler"
  | "nakshatra-lord"
  | "mahadasha-lord"
  | "antardasha-lord";

export interface KeyPlanet {
  planet: string;
  /** Every independent reason this planet is key in THIS chart (a planet can hold several roles). */
  roles: KeyPlanetRole[];
  /** Human-readable reasons, one per role, in role order. */
  reasons: string[];
  /** Western placement, or null for Rahu/Ketu (nodes have no Western-chart body placement here). */
  placement: PersonalPlacement | null;
  /** For Rahu/Ketu: the MEAN sidereal node placement from the Vedic chart. */
  nodePlacement: { sign: ZodiacSign; house: number } | null;
  correspondence: Correspondence;
}

/** One of the profile's core numbers, linked to the graha that carries its root — if any does. */
export interface NumberLink {
  /** e.g. "Life Path", "Active Pinnacle 1 (ages 0–32)". */
  label: string;
  /** The number exactly as its engine computed it (master numbers preserved where the engine preserves them). */
  value: number;
  /** The fully reduced root (0–9) — the digit the Mulank table is matched on. */
  root: number;
  /** The graha carrying that root in GRAHA_NUMBERS, or null when none does. */
  planet: string | null;
  correspondence: Correspondence | null;
  /** Honest notes: Rahu/Ketu have no classical metal/weekday; a null planet explains itself. */
  note: string;
}

/** A planet/number arrived at by two or more independent computed routes. */
export interface Convergence {
  planet: string;
  number: number;
  /** The routes, chart routes first, then number routes. */
  routes: string[];
  text: string;
  correspondence: Correspondence;
}

export interface PersonalCorrespondences {
  profileName: string;
  dob: string;
  onDate: string;
  ascendantSign: ZodiacSign;
  /** Vedic sidereal Ascendant (Lagna) sign. */
  lagnaSign: ZodiacSign;
  /** All ten Western bodies, in chart order, each with its correspondence. */
  placements: PersonalPlacement[];
  keyPlanets: KeyPlanet[];
  numberLinks: NumberLink[];
  convergences: Convergence[];
  /** The active Pinnacle on onDate, and the profile's age that day. */
  activePinnacle: Pinnacle;
  ageOnDate: number;
  /** Provenance + labelling for the whole result. */
  source: string;
}

export const PERSONAL_CORRESPONDENCE_SOURCE =
  `${CORRESPONDENCE_SOURCE} Applied personally: placements are this profile's own ` +
  `westernChart()/vedicChart() output; key planets are its chart ruler, nakshatra lord and ` +
  `current period lords; number links match its own core numbers against the Mulank table. ` +
  `Rahu/Ketu carry Mulank numbers (4/7) but are lunar nodes — the classical table gives them ` +
  `no metal, no weekday and no Cosmic Octave tone, and none is invented for them.`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function ageOn(dobISO: string, onDateISO: string): number {
  const dob = parseISODate(dobISO);
  const on = parseISODate(onDateISO);
  let age = on.year - dob.year;
  if (on.month < dob.month || (on.month === dob.month && on.day < dob.day)) age--;
  return age;
}

/**
 * Default chart input when the caller passes none — the same
 * derivation narration.ts uses: the profile's birth time (or noon),
 * at the birth-place preset when the place text matches one, else the
 * site's labelled default location.
 */
function defaultChartInput(profile: Profile): ChartInput {
  const place = (profile.birthPlace ?? "").toLowerCase();
  const preset =
    PLACE_PRESETS.find((p) => place.includes(p.label.split(",")[0].toLowerCase())) ?? null;
  const loc = preset ?? DEFAULT_LOCATION;
  const time = profile.birthTime || "12:00";
  const [y, m, d] = profile.dob.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm) - loc.utcOffsetHours * 3600_000;
  return { utc: new Date(utcMs), latitude: loc.latitude, longitudeEast: loc.longitudeEast };
}

/** The graha carrying a Mulank root (1–9), or null — the table has no 0. */
function grahaForNumber(root: number): DashaLord | null {
  for (const [graha, n] of Object.entries(GRAHA_NUMBERS) as Array<[DashaLord, number]>) {
    if (n === root) return graha;
  }
  return null;
}

const NODE_NOTE = (planet: string, root: number) =>
  `${planet} carries number ${root} in the MODERN Mulank table, but ${planet} is a lunar ` +
  `node, not one of the seven classical planets — the Agrippa table gives it no metal and ` +
  `no weekday, and none is invented here.`;

/* ------------------------------------------------------------------ */
/* The engine                                                          */
/* ------------------------------------------------------------------ */

export function personalCorrespondences(
  profile: Profile,
  onDateISO: string,
  chartInput?: ChartInput,
): PersonalCorrespondences {
  const input = chartInput ?? defaultChartInput(profile);
  const western: WesternChart = westernChart(input);
  const vedic: VedicChart = vedicChart(input);
  const core = coreProfile(profile.fullName, profile.dob, onDateISO);
  const pinSet = pinnacles(profile.dob);
  const chal = challenges(profile.dob);
  const age = ageOn(profile.dob, onDateISO);
  const activePinnacle =
    pinSet.pinnacles.find(
      (p) => age >= p.startAge && (p.endAge === null || age <= p.endAge),
    ) ?? pinSet.pinnacles[pinSet.pinnacles.length - 1];

  /* (a) Every planet's placement in THIS chart + its correspondence. */
  const placements: PersonalPlacement[] = western.positions.map((p: PlanetPosition) => ({
    planet: p.body,
    sign: p.sign,
    house: p.house,
    degreeInSign: p.degreeInSign,
    longitude: p.longitude,
    correspondence: correspondence(p.body),
  }));
  const placementOf = (planet: string): PersonalPlacement | null =>
    placements.find((p) => p.planet === planet) ?? null;

  /* (b) Key planets, flagged with reasons. */
  const onDate = new Date(`${onDateISO}T12:00:00`);
  const ruler = chartRuler(western);
  const nak = vedic.moonNakshatra;
  const maha = dashaAt(vedic.dashas, onDate);
  const antar = maha ? antardashaAt(maha, onDate) : null;

  const keyByPlanet = new Map<string, KeyPlanet>();
  const addKey = (planet: string, role: KeyPlanetRole, reason: string) => {
    const existing = keyByPlanet.get(planet);
    if (existing) {
      if (!existing.roles.includes(role)) {
        existing.roles.push(role);
        existing.reasons.push(reason);
      }
      return;
    }
    const isNode = planet === "Rahu" || planet === "Ketu";
    keyByPlanet.set(planet, {
      planet,
      roles: [role],
      reasons: [reason],
      placement: isNode ? null : placementOf(planet),
      nodePlacement: isNode
        ? planet === "Rahu"
          ? { sign: vedic.nodes.rahuSign, house: vedic.nodes.rahuHouse }
          : { sign: vedic.nodes.ketuSign, house: vedic.nodes.ketuHouse }
        : null,
      correspondence: correspondence(planet),
    });
  };

  const sun = placementOf("Sun")!;
  const moon = placementOf("Moon")!;
  addKey(
    "Sun",
    "sun",
    `Your Sun — the Western chart's luminary of identity, in ${sun.sign}, house ${sun.house}.`,
  );
  addKey(
    "Moon",
    "moon",
    `Your Moon — the chart's luminary of feeling, in ${moon.sign}, house ${moon.house}; in the Vedic chart its nakshatra sets your dasha sequence.`,
  );
  addKey(
    ruler.ruler,
    "chart-ruler",
    `Your chart ruler — ${ruler.ruler} traditionally rules your ${western.ascendantSign} Ascendant, and stands in ${ruler.position.sign}, house ${ruler.position.house} in your chart.`,
  );
  addKey(
    nak.lord,
    "nakshatra-lord",
    `Lord of your Vedic Moon's nakshatra — your Moon stands in ${nak.name}, pada ${nak.pada}, ruled by ${nak.lord}; that lordship opens your Vimshottari dasha sequence.`,
  );
  if (maha) {
    addKey(
      maha.lord,
      "mahadasha-lord",
      `Your current Mahadasha lord on ${onDateISO} — the ${maha.lord} major period runs ${maha.startISO.slice(0, 10)} to ${maha.endISO.slice(0, 10)}.`,
    );
  }
  if (antar) {
    addKey(
      antar.lord,
      "antardasha-lord",
      `Your current Antardasha lord on ${onDateISO} — the ${antar.lord} sub-period inside the ${maha!.lord} Mahadasha runs ${antar.startISO.slice(0, 10)} to ${antar.endISO.slice(0, 10)}.`,
    );
  }
  const keyPlanets = [...keyByPlanet.values()];

  /* (c) Number links: this profile's core numbers against the Mulank table. */
  const linkSpecs: Array<{ label: string; value: number }> = [
    { label: "Life Path", value: core.lifePath },
    { label: "Destiny (Pythagorean)", value: core.destinyPythagorean },
    { label: "Soul Urge", value: core.soulUrge },
    { label: "Personality", value: core.personality },
    { label: "Birthday", value: core.birthday },
    { label: "Attitude", value: core.attitude },
    { label: `Personal Year (${onDateISO.slice(0, 4)})`, value: core.personalYear },
    {
      label: `Active Pinnacle ${activePinnacle.index} (ages ${activePinnacle.startAge}–${activePinnacle.endAge ?? "end of life"})`,
      value: activePinnacle.value,
    },
    { label: "Main Challenge", value: chal.main },
  ];
  const numberLinks: NumberLink[] = linkSpecs.map(({ label, value }) => {
    const root = reduceNumber(value, false);
    const planet = grahaForNumber(root);
    if (!planet) {
      return {
        label,
        value,
        root,
        planet: null,
        correspondence: null,
        note: `No graha in the Mulank table carries the number ${root} — the table runs 1–9, so this number has no planet link. None is forced.`,
      };
    }
    return {
      label,
      value,
      root,
      planet,
      correspondence: correspondence(planet),
      note:
        planet === "Rahu" || planet === "Ketu"
          ? NODE_NOTE(planet, root)
          : `${planet} carries number ${root} in the MODERN Mulank (graha–number) table.`,
    };
  });

  /* (d) Convergences: a planet key by a chart route whose number is
   *     ALSO carried by at least one of this profile's core numbers. */
  const ROLE_ROUTE_LABELS: Record<KeyPlanetRole, string> = {
    sun: "Your Sun",
    moon: "Your Moon",
    "chart-ruler": "Chart ruler",
    "nakshatra-lord": `Nakshatra lord (${nak.name})`,
    "mahadasha-lord": "Current Mahadasha lord",
    "antardasha-lord": "Current Antardasha lord",
  };
  const convergences: Convergence[] = [];
  for (const kp of keyPlanets) {
    const n = kp.correspondence.number;
    if (n === null) continue;
    const numberRoutes = numberLinks
      .filter((l) => l.planet === kp.planet)
      .map((l) => `${l.label} ${l.value}${l.root !== l.value ? ` (root ${l.root})` : ""}`);
    if (numberRoutes.length === 0) continue;
    const chartRoutes = kp.roles.map((r) => ROLE_ROUTE_LABELS[r]);
    const routes = [...chartRoutes, ...numberRoutes];
    convergences.push({
      planet: kp.planet,
      number: n,
      routes,
      text:
        `${kp.planet} and the number ${n} arrive by ${routes.length} independent routes in your own chart: ` +
        `${routes.join("; ")}. In the traditional frame this is read as a point where your chart's ` +
        `structure and your numbers reinforce the same theme — a correspondence, labelled TRADITIONAL/MODERN, not a physical effect.`,
      correspondence: kp.correspondence,
    });
  }
  convergences.sort(
    (a, b) => b.routes.length - a.routes.length || a.planet.localeCompare(b.planet),
  );

  return {
    profileName: profile.fullName,
    dob: profile.dob,
    onDate: onDateISO,
    ascendantSign: western.ascendantSign,
    lagnaSign: vedic.lagna.sign,
    placements,
    keyPlanets,
    numberLinks,
    convergences,
    activePinnacle,
    ageOnDate: age,
    source: PERSONAL_CORRESPONDENCE_SOURCE,
  };
}
