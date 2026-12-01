/**
 * THE MATRIX OF DESTINY (Destiny Matrix) — calculation engine.
 *
 * A MODERN authored system: created by Natalia Ladini in 2006, built
 * from the birth DATE only (no time, no place, no name) and the
 * symbolism of the 22 Major Arcana in Tarot de Marseille numbering
 * (8 = Justice, 11 = Strength, 22 = The Fool). It is not a classical
 * system and has no ancient lineage — the site labels it MODERN and
 * never repeats the "thousands of years" marketing claim.
 *
 * Everything here is pure deterministic arithmetic, locked by the
 * published worked examples in tests/destiny-matrix.test.ts (spec:
 * files/destiny-matrix-method.md, §2–§8). Canonical choices where
 * sources disagree (spec §12):
 *   - Reduction is REPEATED DIGIT SUM while > 22; 22 is never reduced;
 *     the month is never reduced. (Subtract-22 schools are a minority
 *     variant and are NOT implemented.)
 *   - Corner letters follow the majority: H = C + D (bottom-right),
 *     I = D + A (bottom-left).
 *   - Talents use the BOOK convention (istruzionemessina): personal
 *     talent K, mother's-line talent G2ᵇ, father's-line talent F2ᵇ,
 *     built from the lineage points of step 9. The variant convention
 *     (chartdestinymatrix: the sky-axis triple B – P – K) is a
 *     different subsystem and is not merged in; B, P and K are all
 *     still computed and shown in the points table.
 *   - Near-centre points on the C and D axes ("C3"/"D3") are
 *     UNCONFIRMED in the sources and are deliberately NOT computed.
 *
 * Interpretations attached to positions are the tradition's, stated
 * as associations — never predictions, never advice.
 */

/* ------------------------------------------------------------------ */
/* The one rule: reduction to 1–22 (spec §2)                           */
/* ------------------------------------------------------------------ */

export function reduce22(n: number): number {
  let x = Math.trunc(Math.abs(n));
  while (x > 22) {
    x = String(x)
      .split("")
      .reduce((a, d) => a + Number(d), 0);
  }
  return x;
}

function digitSum(n: number): number {
  return String(Math.abs(Math.trunc(n)))
    .split("")
    .reduce((a, d) => a + Number(d), 0);
}

/* ------------------------------------------------------------------ */
/* The 22 energies — Major Arcana, Marseille numbering (spec §10)      */
/* ------------------------------------------------------------------ */

export const ARCANA_NAMES: Readonly<Record<number, string>> = {
  1: "The Magician",
  2: "The High Priestess",
  3: "The Empress",
  4: "The Emperor",
  5: "The Hierophant",
  6: "The Lovers",
  7: "The Chariot",
  8: "Justice",
  9: "The Hermit",
  10: "The Wheel of Fortune",
  11: "Strength",
  12: "The Hanged Man",
  13: "Death",
  14: "Temperance",
  15: "The Devil",
  16: "The Tower",
  17: "The Star",
  18: "The Moon",
  19: "The Sun",
  20: "Judgement",
  21: "The World",
  22: "The Fool",
};

export function arcanaName(n: number): string {
  return ARCANA_NAMES[n] ?? `Arcanum ${n}`;
}

/* ------------------------------------------------------------------ */
/* Point roles — one-line traditional meanings (spec §11)              */
/* ------------------------------------------------------------------ */

export const POINT_ROLES: Readonly<Record<string, string>> = {
  A: "Personality — the portrait given at birth; how you present",
  B: "Talents — the gift from above; spiritual talent, the soul-searching zone",
  C: "Material karma — the material task, worked on until about age 40",
  D: "Karmic task — the main lesson of this incarnation; outer end of the karmic tail",
  E: "Centre — character core and comfort zone; the most-read point of the chart",
  F: "Ancestral program — top-left corner; father's-line start",
  G: "Ancestral program — top-right corner; mother's-line start",
  H: "Ancestral program — bottom-right corner; father's-line end",
  I: "Ancestral program — bottom-left corner; mother's-line end",
  J: "On the A–E axis, near the centre — personality moving inward",
  K: "On the B–E axis, near the centre — talent moving inward; personal talent (book convention)",
  L: "On the C–E axis, near the centre — the money channel: how money comes in",
  M: "On the D–E axis, near the centre — readiness for relationships; head of the karmic tail",
  O: "On the A–E axis, near the rim — personality in outer life",
  P: "On the B–E axis, near the rim — talent in outer life; intellect talent (sky-axis convention)",
  Q: "On the C–E axis, near the rim — the material task in outer life",
  N: "On the D–E axis, near the rim — the karmic tail's present position",
  S: "Nearest the centre on the A–E axis — feeds the health card's heart row",
  T: "Nearest the centre on the B–E axis — feeds the health card's heart row",
  F1: "Father's-line ray, near the centre",
  F2: "Father's-line ray, near the rim",
  G1: "Mother's-line ray, near the centre",
  G2: "Mother's-line ray, near the rim",
  H1: "Father's-line ray (lower), near the centre",
  H2: "Father's-line ray (lower), near the rim",
  I1: "Mother's-line ray (lower), near the centre",
  I2: "Mother's-line ray (lower), near the rim",
  R: "Channel hub — the flow of money; where friction with a partner tends to appear",
  R1: "Love line, middle — the general nature of relationships",
  R2: "Money line, middle — profession and the area of success",
};

/** Display order for the full points table. */
export const POINT_ORDER: readonly string[] = [
  "A", "B", "C", "D", "E",
  "F", "G", "H", "I",
  "J", "K", "L", "M",
  "O", "P", "Q", "N",
  "S", "T",
  "F1", "F2", "G1", "G2", "H1", "H2", "I1", "I2",
  "R", "R1", "R2",
];

/* ------------------------------------------------------------------ */
/* The chart                                                           */
/* ------------------------------------------------------------------ */

export interface MatrixPoints {
  A: number; B: number; C: number; D: number; E: number;
  F: number; G: number; H: number; I: number;
  J: number; K: number; L: number; M: number;
  O: number; P: number; Q: number; N: number;
  S: number; T: number;
  F1: number; F2: number; G1: number; G2: number;
  H1: number; H2: number; I1: number; I2: number;
  R: number; R1: number; R2: number;
}

export interface HealthRow {
  chakra: string;
  /** The row's traditional theme (matrix-destiny.com's row labels). */
  theme: string;
  physics: number;
  energy: number;
  emotions: number;
}

export interface AgeCell {
  /** Inclusive start age of the cell, in years (multiples of 1.25). */
  startAge: number;
  /** Exclusive end age. */
  endAge: number;
  value: number;
}

export interface DestinyMatrix {
  dob: string;
  points: MatrixPoints;
  /** Sky line value r(B + D) — the vertical axis summary. */
  sky: number;
  /** Earth line value r(A + C) — the horizontal axis summary. */
  earth: number;
  /** Father's / male generational line value r(F + H). */
  fatherLine: number;
  /** Mother's / female generational line value r(G + I). */
  motherLine: number;
  purposes: {
    /** r(sky + earth) — birth to ~40. */
    personal: number;
    /** r(fatherLine + motherLine) — ~40 to ~60. */
    social: number;
    /** r(personal + social) — ~60 onward. */
    spiritual: number;
    /** r(social + spiritual) — ~60 onward. */
    planetary: number;
  };
  /** Karmic tail, read from the centre outward: [M, N, D]. */
  karmicTail: [number, number, number];
  loveLine: {
    /** M — readiness for relationships, how partners meet. */
    readiness: number;
    /** R1 — the general nature of the relationship. */
    nature: number;
    /** R — where friction with a partner tends to appear. */
    friction: number;
  };
  moneyLine: {
    /** L — the money channel, how money comes in. */
    entry: number;
    /** R2 — profession and the area of success. */
    profession: number;
    /** R — the flow of money. */
    flow: number;
  };
  /**
   * Book-convention talents (spec §5.6, convention 2): personal
   * talent K; talents carried by the mother's line (G2ᵇ) and the
   * father's line (F2ᵇ), built from the lineage points below.
   */
  talents: { personal: number; motherLine: number; fatherLine: number };
  /** Book-notation lineage points (spec §4 step 9) — NOT ray points. */
  lineage: {
    ancSum: number;
    F1b: number; F2b: number;
    G1b: number; G2b: number;
    H1b: number; H2b: number;
    I1b: number; I2b: number;
    centreAnc: number;
  };
  /** Parent–children reading points (spec §5.7, book source). */
  parentChildren: {
    /** A, B, H1ᵇ, I1ᵇ — the child's character and parenting guidance. */
    character: number[];
    /** A, O, J — parent–child karma. */
    karma: number[];
    /** K, F2ᵇ, G2ᵇ — the child's self-realisation and talents. */
    selfRealisation: number[];
  };
  healthCard: {
    rows: HealthRow[];
    result: { physics: number; energy: number; emotions: number };
  };
  /** The 64 age-ring cells, ages 0–80 in 1.25-year steps (spec §6). */
  ageRing: AgeCell[];
}

const CHAKRA_ROWS: ReadonlyArray<{ chakra: string; theme: string }> = [
  { chakra: "Sahasrara", theme: "Mission" },
  { chakra: "Ajna", theme: "Destiny, egregores" },
  { chakra: "Vishuddha", theme: "Destiny, egregores" },
  { chakra: "Anahata", theme: "Relationships, picture of the world" },
  { chakra: "Manipura", theme: "Status, possessions" },
  { chakra: "Svadhisthana", theme: "Love of children, joy" },
  { chakra: "Muladhara", theme: "Body, materia" },
];

/** One edge of the age ring: 8 cell values from anchor X to anchor Y. */
function ageEdge(x: number, y: number): number[] {
  const r = reduce22;
  const mid = r(x + y); // +5 years
  const q1 = r(x + mid); // +2.5
  const q3 = r(mid + y); // +7.5
  const p1 = r(x + q1); // +1.25
  const p3 = r(q1 + mid); // +3.75
  const p5 = r(mid + q3); // +6.25
  const p7 = r(q3 + y); // +8.75
  return [x, p1, q1, p3, mid, p5, q3, p7];
}

/**
 * Compute the complete Matrix of Destiny for a birth date
 * ("YYYY-MM-DD"). Pure and deterministic.
 */
export function destinyMatrix(dob: string): DestinyMatrix {
  const [year, month, day] = dob.split("-").map(Number);
  const r = reduce22;

  // Step 1 — base points and centre.
  const A = r(day);
  const B = month; // never reduced (1–12)
  const C = r(digitSum(year));
  const D = r(A + B + C);
  const E = r(A + B + C + D);

  // Step 2 — ancestral square.
  const F = r(A + B);
  const G = r(B + C);
  const H = r(C + D);
  const I = r(D + A);

  // Step 3 — line values.
  const sky = r(B + D);
  const earth = r(A + C);

  // Step 4 — inner axis points (near centre).
  const J = r(A + E);
  const K = r(B + E);
  const L = r(C + E);
  const M = r(D + E);

  // Step 5 — outer axis points (near rim) + nearest-centre points.
  const O = r(A + J);
  const P = r(B + K);
  const Q = r(C + L);
  const N = r(D + M);
  const S = r(J + E);
  const T = r(K + E);

  // Diagonal rays (same two-point pattern: X1 = X + E near centre,
  // X2 = X + X1 near rim).
  const F1 = r(F + E); const F2 = r(F + F1);
  const G1 = r(G + E); const G2 = r(G + G1);
  const H1 = r(H + E); const H2 = r(H + H1);
  const I1 = r(I + E); const I2 = r(I + I1);

  // Step 7 — money & love channel.
  const R = r(M + L);
  const R1 = r(R + M);
  const R2 = r(R + L);

  // Step 8 — purposes.
  const fatherLine = r(F + H);
  const motherLine = r(G + I);
  const personal = r(sky + earth);
  const social = r(fatherLine + motherLine);
  const spiritual = r(personal + social);
  const planetary = r(social + spiritual);

  // Step 9 — book-notation lineage points (talents / parent–children).
  const ancSum = r(F + G + H + I);
  const F2b = r(F + ancSum); const G2b = r(G + ancSum);
  const H2b = r(H + ancSum); const I2b = r(I + ancSum);
  const F1b = r(F + F2b); const G1b = r(G + G2b);
  const H1b = r(H + H2b); const I1b = r(I + I2b);
  const centreAnc = r(E + ancSum);

  // Health card (spec §7).
  const physicsCol = [A, O, J, S, E, L, C];
  const energyCol = [B, P, K, T, E, M, D];
  const rows: HealthRow[] = CHAKRA_ROWS.map((row, i) => ({
    ...row,
    physics: physicsCol[i],
    energy: energyCol[i],
    emotions: r(physicsCol[i] + energyCol[i]),
  }));
  const result = {
    physics: r(physicsCol.reduce((a, b) => a + b, 0)),
    energy: r(energyCol.reduce((a, b) => a + b, 0)),
    emotions: r(rows.reduce((a, row) => a + row.emotions, 0)),
  };

  // Age ring (spec §6): anchors clockwise A 0, F 10, B 20, G 30,
  // C 40, H 50, D 60, I 70, back to A at 80.
  const anchors = [A, F, B, G, C, H, D, I];
  const ringValues: number[] = [];
  for (let e = 0; e < 8; e++) {
    ringValues.push(...ageEdge(anchors[e], anchors[(e + 1) % 8]));
  }
  const ageRing: AgeCell[] = ringValues.map((value, i) => ({
    startAge: i * 1.25,
    endAge: (i + 1) * 1.25,
    value,
  }));

  return {
    dob,
    points: {
      A, B, C, D, E, F, G, H, I, J, K, L, M, O, P, Q, N, S, T,
      F1, F2, G1, G2, H1, H2, I1, I2, R, R1, R2,
    },
    sky,
    earth,
    fatherLine,
    motherLine,
    purposes: { personal, social, spiritual, planetary },
    karmicTail: [M, N, D],
    loveLine: { readiness: M, nature: R1, friction: R },
    moneyLine: { entry: L, profession: R2, flow: R },
    talents: { personal: K, motherLine: G2b, fatherLine: F2b },
    lineage: { ancSum, F1b, F2b, G1b, G2b, H1b, H2b, I1b, I2b, centreAnc },
    parentChildren: {
      character: [A, B, H1b, I1b],
      karma: [A, O, J],
      selfRealisation: [K, F2b, G2b],
    },
    healthCard: { rows, result },
    ageRing,
  };
}

/**
 * The age-ring cell in force at a given age in years (fractional
 * ages allowed). The ring runs 0–80; past 80 it begins again at A,
 * as the chart's rim closes back on itself (spec §3, §6).
 */
export function periodEnergyAtAge(chart: DestinyMatrix, ageYears: number): AgeCell {
  const wrapped = ((ageYears % 80) + 80) % 80;
  const idx = Math.min(63, Math.floor(wrapped / 1.25));
  return chart.ageRing[idx];
}

/** Age in whole years on a given ISO date ("YYYY-MM-DD"). */
export function ageInYearsOn(dob: string, onDateISO: string): number {
  const [by, bm, bd] = dob.split("-").map(Number);
  const [y, m, d] = onDateISO.split("-").map(Number);
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age -= 1;
  return age;
}

/** Fractional age in years on a given ISO date (for the age ring). */
export function fractionalAgeOn(dob: string, onDateISO: string): number {
  const birth = Date.parse(`${dob}T00:00:00Z`);
  const on = Date.parse(`${onDateISO}T00:00:00Z`);
  return (on - birth) / (365.2425 * 24 * 60 * 60 * 1000);
}
