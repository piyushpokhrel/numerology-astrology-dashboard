/**
 * DEEP EXPLANATIONS (milestone 16) — layered, per-section explanations
 * of the unified report, generated deterministically from the visitor's
 * OWN computed data. Piyush's direction: "go more deeper on explanation
 * for each sections", plus "specific events and occasions at every
 * instance of Time".
 *
 * Every section explanation carries four layers:
 *   a. WHAT IT IS — the system and its tradition, in plain words,
 *      labelled classical / modern where the site distinguishes.
 *   b. HOW YOUR VALUES ARE DERIVED — the arithmetic and astronomy with
 *      the visitor's own figures substituted and shown, step by step.
 *      This site's promise is "every number shows its math".
 *   c. HOW TO READ IT — the traditional reading of the visitor's key
 *      results, item by item, labelled as traditional interpretation.
 *   d. CONNECTIONS — where this section's results converge with the
 *      other systems for THIS profile, reusing the convergence engine
 *      in personal-correspondences.ts (never duplicated logic).
 *
 * Plus the TIME-EVENTS layer: every period instance the engines
 * produce (personal cycles, Pinnacles, Challenges, Mahadashas,
 * Antardashas, Chinese year outlooks) carries an "events & occasions"
 * text drawn from a fixed traditional-signification table keyed by the
 * period's ruler (number, graha, or animal). The framing is a hard
 * rule: "traditionally associated with occasions such as…" — these are
 * traditional associations, NEVER predictions, with no guaranteed
 * outcomes, no fear language, and no medical or financial advice.
 *
 * Nothing here is invented: every number, position, date and age comes
 * from numerology.ts / western.ts / vedic.ts / chinese.ts, and every
 * interpretation string is a labelled traditional reading keyed by a
 * computed value. No profile → no explanation (the report page keeps
 * its NoProfile behaviour); no sample person exists anywhere in here.
 */

import {
  analyzeName,
  challenges,
  digitSum,
  displayNumber,
  isMasterNumber,
  isVowel,
  lifePath,
  masterRoot,
  parseISODate,
  pinnacles,
  reduceNumber,
  type CoreProfile,
} from "./numerology.ts";
import { bothWays, numberMeaning } from "./meanings.ts";
import {
  CNY_DATES,
  fiveYearRelations,
  yearOutlook,
  type ChineseProfile,
} from "./chinese.ts";
import {
  chartRuler,
  formatInSign,
  qualityBalance,
  signElement,
  tightestAspect,
  ZODIAC_SIGNS,
  type ChartInput,
  type WesternChart,
  type ZodiacSign,
} from "./western.ts";
import {
  antardashas,
  dashaAt,
  nakshatraLordChain,
  padaReading,
  PADA_SPAN,
  NAKSHATRA_SPAN,
  type VedicChart,
} from "./vedic.ts";
import { personalCorrespondences } from "./personal-correspondences.ts";
import type { Profile } from "./profile.ts";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface ReadingItem {
  heading: string;
  lines: string[];
}

export type PeriodKind =
  | "personal-year"
  | "personal-month"
  | "personal-day"
  | "pinnacle"
  | "challenge"
  | "mahadasha"
  | "antardasha"
  | "chinese-year";

export interface PeriodExplanation {
  kind: PeriodKind;
  /** e.g. "Personal Year — 2026", "Saturn Mahadasha". */
  label: string;
  /** Exact span from the engines: calendar dates or age ranges, unchanged. */
  span: string;
  /** The period's ruler, e.g. "Number 9", "Saturn (Shani)", "Fire Horse". */
  rulerLabel: string;
  /** True when this period is the one in force on the report date. */
  current: boolean;
  /**
   * The events & occasions text — traditional associations only,
   * framed as such. Never a prediction.
   */
  events: string;
}

export interface SectionExplanation {
  id: "glance" | "numerology" | "chinese" | "western" | "vedic";
  title: string;
  /** Layer a — what this system/section is, and its tradition. */
  whatItIs: string[];
  /** Layer b — the derivation of THIS visitor's values, math shown. */
  derivation: string[];
  /** Layer c — traditional readings of the key results, item by item. */
  readings: ReadingItem[];
  /** Layer d — computed convergences with the other systems. */
  connections: string[];
  /** Time-events layer — every period instance this section carries. */
  periods: PeriodExplanation[];
  /** Citation / labelling for the whole section. */
  source: string;
}

export interface ReportExplanations {
  glance: SectionExplanation;
  numerology: SectionExplanation;
  chinese: SectionExplanation;
  western: SectionExplanation;
  vedic: SectionExplanation;
  sections: SectionExplanation[];
  /** Every period instance across all sections, in report order. */
  allPeriods: PeriodExplanation[];
}

/* ------------------------------------------------------------------ */
/* Traditional signification tables — EVENTS & OCCASIONS               */
/*                                                                     */
/* Fixed traditional associations, keyed by ruler. These name the      */
/* OCCASION CATEGORIES a tradition links to a ruler — beginnings,      */
/* weddings, examinations, completions — stated neutrally. They are    */
/* not predictions and carry no outcome, favourable or otherwise.      */
/* ------------------------------------------------------------------ */

const OCCASION_FRAME =
  "Traditionally associated with occasions such as";

/** Number significations (modern published numerology, Decoz tradition). */
export const NUMBER_OCCASIONS: Readonly<Record<number, string>> = {
  1: "new beginnings — starting a course, a venture or a new role; first agreements signed; independent first steps, such as a first home of one's own or a solo project launched",
  2: "partnership occasions — engagements and weddings, joint agreements signed, a business partnership formed, mediation and reconciliation meetings, moving in together",
  3: "expressive and social occasions — celebrations and gatherings, performances, launches and publications, presentations and interviews, short trips taken with friends",
  4: "foundation occasions — property paperwork and leases signed, renovation and building work, formal registrations, systems and routines set up, long-term structures put in place",
  5: "change and movement occasions — travel and relocation, a change of role or workplace, short courses begun, moves between homes, travel documents and applications processed",
  6: "family and home occasions — weddings within the family, births and naming ceremonies, housewarmings, reunions and family gatherings, occasions centred on elders and the home",
  7: "study and reflection occasions — examinations and assessments, research milestones, retreats and periods of quiet study, writing and analysis projects brought to a point",
  8: "career and authority occasions — promotions and role changes, business registrations, negotiations and settlements, awards and recognition events, organisational milestones",
  9: "completion occasions — graduations and completions, farewells and retirements, final settlements and handovers, charitable and community service events, chapters formally closed",
  11: "occasions of heightened visibility — public speaking and teaching engagements, mentoring occasions, launches before an audience, creative work shown publicly",
  22: "large-scale occasions — major building or founding projects, large contracts signed, long-horizon commitments undertaken, organisations established",
  33: "service occasions — teaching and community leadership roles, caregiving milestones in the family, charitable undertakings, ceremonies of recognition for service",
};

/** Graha significations (Parashari tradition — the karaka scheme of BPHS). */
export const PLANET_OCCASIONS: Readonly<Record<string, string>> = {
  Sun: "occasions involving authority and recognition — promotions and honours ceremonies, official and government paperwork completed, occasions centred on the father or elders, a leadership role formally begun",
  Moon: "home and family occasions — moving house, family gatherings, occasions centred on the mother, naming ceremonies, short journeys, public-facing gatherings",
  Mars: "energetic and competitive occasions — sporting events and contests, property and land paperwork, engineering and technical projects, occasions involving siblings, applications pursued with drive",
  Mercury: "study and commerce occasions — examinations and results, contracts signed, courses begun, business launches, interviews, writing and publication milestones, short business trips",
  Jupiter: "expansive and ceremonial occasions — weddings, births and naming ceremonies, graduations, religious and cultural ceremonies, a mentorship begun, long-distance travel, legal formalities concluded",
  Venus: "celebratory occasions — engagements and weddings, artistic performances and exhibitions, festivals and parties, a vehicle or cherished object acquired, occasions of dress and adornment",
  Saturn: "long-term commitments signed, property and land matters settled, retirement and pension milestones, occasions involving elders and institutions, long projects reaching a milestone, community service undertaken",
  Rahu: "unconventional occasions — foreign travel and relocation abroad, technology launches, occasions crossing cultures or industries, large public events, work with foreign collaborators",
  Ketu: "release and retreat occasions — completions and farewells, pilgrimages and retreats, research conclusions, letting-go ceremonies, behind-the-scenes work brought to a milestone",
};

/** Chinese animal significations (traditional sign readings). */
export const ANIMAL_OCCASIONS: Readonly<Record<string, string>> = {
  Rat: "resource occasions — networking gatherings, resource-planning milestones, quick-turnaround projects, stores and supplies organised",
  Ox: "patient-work occasions — long projects advanced, land and property matters, methodical work milestones, commitments honoured steadily",
  Tiger: "bold occasions — launches and competitions, leadership moments, journeys undertaken decisively, causes championed publicly",
  Rabbit: "diplomatic occasions — home and family gatherings, artistic events, negotiations conducted gently, reconciliations",
  Dragon: "occasions of scale — large public events, launches and celebrations, honours received, ambitious projects unveiled",
  Snake: "strategic occasions — research milestones, private negotiations, planning retreats, studies deepened quietly",
  Horse: "movement occasions — travel and journeys, sporting and outdoor events, relocations, work carried between places",
  Goat: "family and artistic occasions — weddings within the family circle, community gatherings, creative work shared, occasions of care",
  Monkey: "inventive occasions — problem-solving showcases, technical launches, playful social gatherings, skills demonstrated",
  Rooster: "occasions of presentation — results and announcements, performances, precision work displayed, ceremonies of order and punctuality",
  Dog: "community occasions — service and team commitments, organisational milestones, occasions of loyalty honoured, neighbourhood and group events",
  Pig: "occasions of plenty — feasts and celebrations, family reunions, long-planned gatherings and purchases, hospitality extended",
};

/** The framed events & occasions text for a number-ruled period. */
export function numberOccasionsText(n: number): string {
  const occ = NUMBER_OCCASIONS[n] ?? NUMBER_OCCASIONS[reduceNumber(n, false)];
  return `${OCCASION_FRAME} ${occ}. (Traditional association, not a prediction.)`;
}

/** The framed events & occasions text for a graha-ruled period. */
export function planetOccasionsText(planet: string): string {
  const occ = PLANET_OCCASIONS[planet];
  if (!occ) return "";
  return `${OCCASION_FRAME} ${occ}. (Traditional association, not a prediction.)`;
}

/** The framed events & occasions text for a Chinese-animal-ruled year. */
export function animalOccasionsText(animal: string): string {
  const occ = ANIMAL_OCCASIONS[animal];
  if (!occ) return "";
  return `${OCCASION_FRAME} ${occ}. (Traditional association, not a prediction.)`;
}

/* ------------------------------------------------------------------ */
/* Small derivation helpers                                            */
/* ------------------------------------------------------------------ */

/** "2003" → "2+0+0+3". */
function digitExpansion(n: number): string {
  return String(Math.abs(Math.trunc(n))).split("").join("+");
}

/** The reduction steps of n AFTER its first figure: 13 → "1+3 = 4"; 8 → "". */
function reductionTail(n: number, preserveMaster: boolean): string {
  const parts: string[] = [];
  let x = n;
  while (x > 9) {
    if (preserveMaster && isMasterNumber(x)) {
      parts.push(`kept whole — ${x} is a master number`);
      break;
    }
    const s = digitSum(x);
    parts.push(`${digitExpansion(x)} = ${s}`);
    x = s;
  }
  return parts.join(" → ");
}

/** The reduction of n shown as arithmetic: 13 → "13 → 1+3 = 4". */
function reductionShown(n: number, preserveMaster: boolean): string {
  const tail = reductionTail(n, preserveMaster);
  return tail ? `${n} → ${tail}` : String(n);
}

/** " = 13 → 1+3 = 4" style suffix for a sum, or "" when no reduction happens. */
function reducedSuffix(n: number, preserveMaster: boolean): string {
  const tail = reductionTail(n, preserveMaster);
  return tail ? ` → ${tail}` : "";
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function fmtDeg(lon: number): string {
  return `${lon.toFixed(2)}°`;
}

/* ------------------------------------------------------------------ */
/* Reading composition tables (traditional doctrine, labelled)         */
/* ------------------------------------------------------------------ */

/** What each body signifies in the classical scheme (outer three = modern additions). */
const PLANET_SIGNIFICATIONS: Readonly<Record<string, { text: string; era: "CLASSICAL" | "MODERN" }>> = {
  Sun: { text: "identity, vitality and authority", era: "CLASSICAL" },
  Moon: { text: "mind, feeling, memory and the mother", era: "CLASSICAL" },
  Mercury: { text: "speech, learning, trade and calculation", era: "CLASSICAL" },
  Venus: { text: "love, beauty, comfort and art", era: "CLASSICAL" },
  Mars: { text: "drive, courage, assertion and contest", era: "CLASSICAL" },
  Jupiter: { text: "growth, law, teaching and protection", era: "CLASSICAL" },
  Saturn: { text: "discipline, endurance, labour and time", era: "CLASSICAL" },
  Uranus: { text: "sudden change, invention and the unconventional", era: "MODERN" },
  Neptune: { text: "dreams, imagination and dissolution of boundaries", era: "MODERN" },
  Pluto: { text: "power, depth and transformation", era: "MODERN" },
};

/** Traditional mode of each sign: element, quality, and a short classical descriptor. */
const SIGN_MODES: Readonly<Record<string, string>> = {
  Aries: "initiative and direct force",
  Taurus: "steadiness, resources and the senses",
  Gemini: "curiosity, exchange and duality",
  Cancer: "protection, home and feeling",
  Leo: "expression, pride and presence",
  Virgo: "craft, analysis and service",
  Libra: "balance, partnership and judgement",
  Scorpio: "depth, intensity and shared resources",
  Sagittarius: "search, teaching and distance",
  Capricorn: "ambition, structure and mastery",
  Aquarius: "principle, fellowship and the future",
  Pisces: "compassion, imagination and release",
};

function signMode(sign: string): string {
  return `${signElement(sign as ZodiacSign)} sign — ${SIGN_MODES[sign] ?? ""}`;
}

/** The traditional topic of each house (whole-sign counting). */
const HOUSE_TOPICS: Readonly<Record<number, string>> = {
  1: "the body, temperament and outlook on life",
  2: "money, possessions and values",
  3: "siblings, messages and short journeys",
  4: "home, roots and parents",
  5: "children, pleasure and creative work",
  6: "daily labour, routines and service",
  7: "marriage and open partnership",
  8: "shared resources and what is held in common",
  9: "teaching, law, long journeys and belief",
  10: "career, honour and public standing",
  11: "friends, gains and hopes",
  12: "retreat, quiet work and what is hidden",
};

/** The engine's element-relation codes, phrased in plain words. */
const ELEMENT_RELATION_PHRASES: Readonly<Record<string, string>> = {
  same: "the year's element is the same as yours — your natural mode is amplified",
  "year-feeds-you": "the year's element generates yours in the feeding cycle — a resourcing relation",
  "you-feed-year": "your element generates the year's in the feeding cycle — an output relation",
  "year-controls-you": "the year's element restrains yours in the controlling cycle — friction to manage, stated neutrally",
  "you-control-year": "your element restrains the year's in the controlling cycle — your discipline shapes the relation",
};

/** Traditional five-phase (Chinese element) descriptors. */
const CHINESE_ELEMENT_NOTES: Readonly<Record<string, string>> = {
  Wood: "growth, planning and reaching outward — the phase of spring in the traditional cycle",
  Fire: "expression, warmth and visibility — the phase of summer",
  Earth: "stability, nourishment and the centre — the phase between seasons",
  Metal: "precision, structure and refinement — the phase of autumn",
  Water: "flow, adaptability and reflection — the phase of winter",
};

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

export interface ExplanationInput {
  profile: Profile;
  /** The report date (ISO) — personal cycles and current periods anchor here. */
  onDateISO: string;
  chartInput: ChartInput;
  core: CoreProfile;
  chinese: ChineseProfile;
  western: WesternChart;
  vedic: VedicChart;
}

/* ------------------------------------------------------------------ */
/* AT A GLANCE — how the three highlights were picked                  */
/* ------------------------------------------------------------------ */

function glanceExplanation(inp: ExplanationInput): SectionExplanation {
  const { western, vedic, onDateISO } = inp;
  const current = dashaAt(vedic.dashas, new Date(`${onDateISO}T12:00:00`));
  const nak = vedic.moonNakshatra;
  return {
    id: "glance",
    title: "At a glance",
    whatItIs: [
      "The glance is not a fourth system — it is three highlights lifted from the charts below by fixed rules, so the eye lands first on the three facts the traditions themselves treat as load-bearing: the Ascendant (how the chart is oriented), the Moon's nakshatra (what sets the Vedic timing clock), and the dasha in force today (which long period is currently running).",
    ],
    derivation: [
      `Ascendant (Western): from your birth instant in UTC (${western.utcISO}) and your birthplace, the local sidereal time is ${western.lstDegrees.toFixed(2)}°; the Ascendant formula applied to that sidereal time and your latitude gives ${fmtDeg(western.ascendant)} ecliptic longitude — ${formatInSign(western.ascendant)}. The full working is in section 3.`,
      `Moon nakshatra (Vedic): your Moon's sidereal longitude is ${fmtDeg(vedic.grahas.find((g) => g.body === "Moon")!.sidereal)}; dividing the sidereal zodiac into 27 equal mansions of 13°20′ puts it in ${nak.name}, pada ${nak.pada}. The division math is shown in section 4.`,
      current
        ? `Current dasha (Vedic): the Vimshottari timeline computed from that nakshatra is searched for the period containing ${onDateISO} — the ${current.lord} Mahadasha (${current.startISO.slice(0, 10)} → ${current.endISO.slice(0, 10)}). The balance math that starts the sequence is shown in section 4.`
        : `Current dasha (Vedic): no period in the computed timeline contains ${onDateISO}, so the glance honestly shows none.`,
    ],
    readings: [
      {
        heading: `Ascendant — ${western.ascendantSign}`,
        lines: [
          `Traditional reading: the Ascendant sign colours temperament and outlook — ${western.ascendantSign} is a ${signMode(western.ascendantSign)}. Its ruler's placement, the chart's steering wheel in the classical scheme, is read in section 3.`,
        ],
      },
      {
        heading: `Moon in ${nak.name}, pada ${nak.pada}`,
        lines: [
          `Traditional reading: the birth star is read as the Moon's emotional signature in the Parashari tradition, and its lord (${nak.lord}) opens your dasha sequence — the pada-level reading is given in section 4.`,
        ],
      },
      ...(current
        ? [
            {
              heading: `Current period — ${current.lord} Mahadasha`,
              lines: [
                `Traditional reading: a Mahadasha is read as a background season of ${current.endISO.slice(0, 4) === current.startISO.slice(0, 4) ? "this period" : "these years"}, coloured by ${current.lord} — ${PLANET_SIGNIFICATIONS[current.lord]?.text ?? "its traditional significations"}. Its events & occasions are listed with the Vedic periods in section 4.`,
              ],
            },
          ]
        : []),
    ],
    connections: [
      "Each glance item is the same value computed once and expanded in its home section — the glance adds nothing of its own, which is why it can be trusted as a summary: if a figure below ever changed, the glance would change with it, because both come from the one derivation.",
    ],
    periods: [],
    source: "Highlights selected by fixed rule from sections 3 and 4 of this report.",
  };
}

/* ------------------------------------------------------------------ */
/* NUMEROLOGY                                                          */
/* ------------------------------------------------------------------ */

function numerologyExplanation(inp: ExplanationInput): SectionExplanation {
  const { profile, core, onDateISO } = inp;
  const lp = lifePath(profile.dob);
  const dob = parseISODate(profile.dob);
  const cyc = parseISODate(onDateISO);
  const ch = analyzeName(profile.fullName, "chaldean");
  const py = analyzeName(profile.fullName, "pythagorean");
  const pin = pinnacles(profile.dob);
  const chal = challenges(profile.dob);

  const letterRows = [...ch.cleaned]
    .map((letter, i) => `${letter} — Pythagorean ${py.letters[i]?.value ?? 0} · Chaldean ${ch.letters[i]?.value ?? 0}`)
    .join("; ");
  const wordSums = (a: typeof ch) =>
    a.words.map((w) => `${w.word} = ${w.compound}`).join(", ");
  const vowels = [...py.cleaned].filter((c) => isVowel(c));
  // Vowel/consonant sums recomputed directly from the letter table —
  // the same figures the engine's subset functions produce.
  const vowelTotal = [...py.cleaned].reduce(
    (acc, c, i) => acc + (isVowel(c) ? py.letters[i].value : 0),
    0,
  );
  const consonantTotal = py.compound - vowelTotal;

  const derivation: string[] = [
    `Life Path (component method): reduce each part of ${profile.dob} separately, keeping master numbers. Month ${dob.month} (${MONTH_NAMES[dob.month - 1]}) → component ${lp.monthComponent}. Day ${dob.day} → component ${lp.dayComponent}. Year ${dob.year}: digits ${digitExpansion(dob.year)} = ${digitSum(dob.year)}${digitSum(dob.year) > 9 ? ` → ${reductionTail(digitSum(dob.year), true)}` : ""} → component ${lp.yearComponent}. Add the three components: ${lp.monthComponent} + ${lp.dayComponent} + ${lp.yearComponent} = ${lp.compound}, then reduce: ${reductionShown(lp.compound, true)}. Your Life Path is ${displayNumber(core.lifePath)}.`,
    `Birthday: the day of birth alone — day ${dob.day}${reducedSuffix(dob.day, true)} — Birthday ${displayNumber(core.birthday)}. Attitude: birth month + birth day, each reduced first — ${lp.monthComponent} + ${lp.dayComponent} = ${lp.monthComponent + lp.dayComponent}${reducedSuffix(lp.monthComponent + lp.dayComponent, true)} — Attitude ${displayNumber(core.attitude)}.`,
    `Your name in the two letter tables, side by side: ${letterRows}.`,
    `Chaldean name number (Cheiro's table — note it assigns no letter the value 9, which the tradition holds sacred): word sums ${wordSums(ch)}; total compound ${ch.compound}${reducedSuffix(ch.compound, false)} — root ${ch.root}. The compound itself is read in Chaldean practice, not just its root: your compound is ${ch.compound}.`,
    `Pythagorean name number (the alphabet cycling 1–9): word sums ${wordSums(py)}; total compound ${py.compound}${reducedSuffix(py.compound, true)} — root ${displayNumber(py.root)}. Read as the Destiny/Expression number when all letters are used.`,
    `Soul Urge (vowels only, Pythagorean): your vowels are ${vowels.join(", ") || "none"}, summing to ${vowelTotal}${reducedSuffix(vowelTotal, true)} — Soul Urge ${displayNumber(core.soulUrge)}. Personality (consonants only): the remaining letters sum to ${consonantTotal}${reducedSuffix(consonantTotal, true)} — Personality ${displayNumber(core.personality)}. (Convention stated: Y counts as a consonant in this engine.)`,
    `Personal cycles for ${onDateISO}: Personal Year = reduced birth month + reduced birth day + reduced digit-sum of ${cyc.year}: ${reduceNumber(dob.month)} + ${reduceNumber(dob.day)} + ${reduceNumber(digitSum(cyc.year))} = ${reduceNumber(dob.month) + reduceNumber(dob.day) + reduceNumber(digitSum(cyc.year))}${reducedSuffix(reduceNumber(dob.month) + reduceNumber(dob.day) + reduceNumber(digitSum(cyc.year)), false)} — Personal Year ${core.personalYear}. Personal Month = Personal Year ${core.personalYear} + reduced calendar month ${reduceNumber(cyc.month)} (month ${cyc.month}) = ${core.personalYear + reduceNumber(cyc.month)}${reducedSuffix(core.personalYear + reduceNumber(cyc.month), false)} — Personal Month ${core.personalMonth}. Personal Day = Personal Month ${core.personalMonth} + reduced calendar day ${reduceNumber(cyc.day)} (day ${cyc.day}) = ${core.personalMonth + reduceNumber(cyc.day)}${reducedSuffix(core.personalMonth + reduceNumber(cyc.day), false)} — Personal Day ${core.personalDay}. Cycles never keep master numbers — that is the published method, stated rather than hidden.`,
    `Pinnacles (Decoz method; components are your Life Path components ${lp.monthComponent}/${lp.dayComponent}/${lp.yearComponent}): ${pin.pinnacles.map((p) => `Pinnacle ${p.index}: ${p.formula}, ages ${p.startAge}–${p.endAge ?? "end of life"}`).join("; ")}. The first Pinnacle's length comes from 36 − your Life Path root ${pin.lifePathRoot} = ${pin.firstEndAge}.`,
    `Challenges (Decoz method; components reduced ALL the way, masters do not survive — month ${chal.components.month}, day ${chal.components.day}, year ${chal.components.year}): First ${chal.formulas.first}; Second ${chal.formulas.second}; Main ${chal.formulas.main}; Fourth ${chal.formulas.fourth}.`,
  ];

  const coreReadings: ReadingItem[] = (
    [
      ["Life Path", core.lifePath, "the road — the tradition's name for the life's recurring curriculum"],
      ["Birthday", core.birthday, "the given talent carried from the day of birth"],
      ["Attitude", core.attitude, "the first response — how the tradition says you meet the world"],
      ["Destiny — Pythagorean", core.destinyPythagorean, "the work the full name points to, in the Pythagorean table"],
      ["Destiny — Chaldean", core.destinyChaldean, "the same name read in the Chaldean table — the two tables genuinely differ, and both are left standing"],
      ["Soul Urge", core.soulUrge, "the quiet motivation — what the vowels of the name ask for"],
      ["Personality", core.personality, "the outer manner — what the consonants present to others"],
    ] as Array<[string, number, string]>
  ).map(([role, value, gloss]) => {
    const bw = bothWays(value);
    return {
      heading: `${role} — ${bw.display}`,
      lines: [`Role in the reading: ${gloss}.`, ...bw.lines],
    };
  });

  const readings: ReadingItem[] = [
    ...coreReadings,
    {
      heading: `Personal Year ${core.personalYear} (for ${cyc.year})`,
      lines: [
        `Traditional reading: ${numberMeaning(core.personalYear).text}. The Personal Year is read as the year's theme, the Personal Month (${core.personalMonth}) as its current task and the Personal Day (${core.personalDay}) as today's lean — themes from the modern published method, not forecasts.`,
      ],
    },
    {
      heading: `Main Challenge — ${chal.main}`,
      lines: [
        chal.main === 0
          ? "Yours is 0, which the Decoz tradition calls the choice challenge: no single friction dominates; all the themes are available, and the work is choosing among them. A challenge in this tradition is a teacher, never a threat."
          : `Traditional reading: the Main Challenge carries the theme of its number — ${numberMeaning(chal.main).text}. A challenge names a recurring friction to practise against; the tradition is explicit that it is a teacher, not a threat.`,
      ],
    },
    {
      heading: `Active Pinnacle — Pinnacle ${pin.pinnacles.find((p) => {
        const on = parseISODate(onDateISO);
        let age = on.year - dob.year;
        if (on.month < dob.month || (on.month === dob.month && on.day < dob.day)) age--;
        return age >= p.startAge && (p.endAge === null || age <= p.endAge);
      })?.index ?? 1}`,
      lines: [
        `Traditional reading: the active Pinnacle is read as the season currently being farmed — its number's theme is where the tradition says effort compounds. All four Pinnacles, with their age ranges and occasions, are listed in this section's periods below.`,
      ],
    },
  ];

  /* Periods — cycles, pinnacles, challenges. */
  const periods: PeriodExplanation[] = [];
  const yearSpan = `${cyc.year}-01-01 → ${cyc.year}-12-31`;
  periods.push({
    kind: "personal-year",
    label: `Personal Year — ${cyc.year}`,
    span: yearSpan,
    rulerLabel: `Number ${core.personalYear}`,
    current: true,
    events: numberOccasionsText(core.personalYear),
  });
  const monthName = MONTH_NAMES[cyc.month - 1];
  periods.push({
    kind: "personal-month",
    label: `Personal Month — ${monthName} ${cyc.year}`,
    span: `${onDateISO.slice(0, 7)}-01 → end of ${monthName} ${cyc.year}`,
    rulerLabel: `Number ${core.personalMonth}`,
    current: true,
    events: numberOccasionsText(core.personalMonth),
  });
  periods.push({
    kind: "personal-day",
    label: `Personal Day — ${onDateISO}`,
    span: onDateISO,
    rulerLabel: `Number ${core.personalDay}`,
    current: true,
    events: numberOccasionsText(core.personalDay),
  });
  const on = parseISODate(onDateISO);
  let ageNow = on.year - dob.year;
  if (on.month < dob.month || (on.month === dob.month && on.day < dob.day)) ageNow--;
  for (const p of pin.pinnacles) {
    periods.push({
      kind: "pinnacle",
      label: `Pinnacle ${p.index}`,
      span: `Ages ${p.startAge}–${p.endAge ?? "end of life"}`,
      rulerLabel: `Number ${displayNumber(p.value)}`,
      current: ageNow >= p.startAge && (p.endAge === null || ageNow <= p.endAge),
      events: numberOccasionsText(p.value),
    });
  }
  const challengeSpans: Array<[string, number, string]> = [
    ["First Challenge", chal.first, "Early life (the tradition's first span)"],
    ["Second Challenge", chal.second, "The adult years (the tradition's second span)"],
    ["Main Challenge", chal.main, "In force across most of life"],
    ["Fourth Challenge", chal.fourth, "The later years (the tradition's final span)"],
  ];
  for (const [label, value, span] of challengeSpans) {
    periods.push({
      kind: "challenge",
      label,
      span,
      rulerLabel: `Number ${value}`,
      current: label === "Main Challenge",
      events:
        value === 0
          ? "Tradition reads Challenge 0 as the choice challenge — all themes in play; the occasions that matter are the ones consciously chosen rather than defaulted into. (Traditional association, not a prediction.)"
          : `${numberOccasionsText(value)} In a Challenge, the tradition reads these occasions as the arena where the number's lesson is practised.`,
    });
  }

  return {
    id: "numerology",
    title: "Numerology — Chaldean & Pythagorean",
    whatItIs: [
      "Numerology reduces names and birth dates to small numbers by fixed arithmetic, then reads those numbers through a traditional set of meanings. Two letter tables are used here, and they are NOT the same system: the Pythagorean table (the alphabet cycling 1–9) is the modern Western standard, systematised in the published Decoz method; the Chaldean table (in Cheiro's Book of Numbers, 1926) is older in claimed origin, assigns values by sound, and deliberately gives no letter the value 9.",
      "Dates are read by the component method: month, day and year are reduced separately before they are added, which is why two people born a day apart can share a Life Path yet differ in their components. Master numbers 11, 22 and 33 are kept whole where the method keeps them — and reduced away where it does not (personal cycles, challenges). Both choices are stated wherever they apply.",
    ],
    derivation,
    readings,
    connections: [], // filled by buildExplanations (shared convergence pass)
    periods,
    source:
      "Arithmetic: this site's engines, exact and reproducible. Readings: modern published numerology (Decoz method) and Cheiro's Chaldean table (1926) — labelled MODERN / modern-classical, presented as traditional interpretation.",
  };
}

/* ------------------------------------------------------------------ */
/* CHINESE                                                             */
/* ------------------------------------------------------------------ */

function chineseExplanation(inp: ExplanationInput): SectionExplanation {
  const { profile, chinese, onDateISO } = inp;
  const dob = parseISODate(profile.dob);
  const onYear = parseISODate(onDateISO).year;
  const cnyOfBirthYear = CNY_DATES[dob.year];
  const beforeCny = chinese.zodiacYear === dob.year - 1;
  const animalIdx = (chinese.zodiacYear - 4) % 12;
  const stemIdx = (chinese.zodiacYear - 4) % 10;
  const outlook = yearOutlook(chinese, 2027); // the outlook year this report displays
  const rels = fiveYearRelations(chinese, onYear, 5);

  const derivation: string[] = [
    `Step 1 — which zodiac year? The Chinese year opens at Chinese New Year (Lichun-season boundary in the almanac tradition used here: the CNY date itself), not on January 1. Chinese New Year in ${dob.year} fell on ${cnyOfBirthYear}. You were born on ${profile.dob}${beforeCny ? `, BEFORE that date — so your birth belongs to the previous zodiac year, ${chinese.zodiacYear}` : `, on or after that date — so your birth belongs to zodiac year ${chinese.zodiacYear}`}. This single boundary rule is where most quick calculators go wrong for January and February births.`,
    `Step 2 — the animal: the twelve animals cycle in fixed order (Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog, Pig), anchored so that (zodiac year − 4) mod 12 counts from Rat. (${chinese.zodiacYear} − 4) mod 12 = ${animalIdx} → ${chinese.animal}.`,
    `Step 3 — the element and polarity: the ten heavenly stems cycle over the same years, two years per element. (${chinese.zodiacYear} − 4) mod 10 = ${stemIdx} → stem ${stemIdx + 1} of 10, which carries ${chinese.element}; an ${stemIdx % 2 === 0 ? "even" : "odd"} stem index makes it ${chinese.polarity}. The full combined cycle — 10 stems × 12 branches — repeats every 60 years, so a ${chinese.element} ${chinese.animal} year like yours returns on a 60-year rhythm. Your zodiac year ${chinese.zodiacYear} opened on ${chinese.cnyDate}.`,
    `Step 4 — the relations are pure wheel geometry. Secret friend (六合, six harmonies): the fixed pairing that contains ${chinese.animal} pairs it with ${chinese.secretFriend}. Clash (六冲): the sign exactly six places around the twelve-wheel from ${chinese.animal} — ${chinese.clash}. Trine (三合): the four trines divide the wheel into triangles; ${chinese.animal}'s triangle is ${chinese.trine.join(", ")}.`,
  ];

  const readings: ReadingItem[] = [
    {
      heading: `${chinese.element} ${chinese.animal} (${chinese.polarity})`,
      lines: [
        `Traditional reading: the animal is read as temperament and social style; the element colours it. ${chinese.animal}'s occasions in the tradition are these: ${ANIMAL_OCCASIONS[chinese.animal]}. The ${chinese.element} phase adds its own note — ${CHINESE_ELEMENT_NOTES[chinese.element]} — and ${chinese.polarity} polarity is read as the more ${chinese.polarity === "Yang" ? "outward, initiating" : "inward, receptive"} expression of the pair.`,
      ],
    },
    {
      heading: `Secret friend — ${chinese.secretFriend}`,
      lines: [
        `Traditional reading: the secret friend is the quiet ally — the sign whose people and years tend, in the tradition's telling, to help without being asked. Your ${outlook.year} outlook below is one such year when the ruling sign is your friend.`,
      ],
    },
    {
      heading: `Clash — ${chinese.clash}`,
      lines: [
        `Traditional reading: the clash sign is the opposite point of the wheel — read as friction to manage with patience, not as harm. In a ${chinese.clash} year the tradition advises deliberate pacing; the year-by-year entries below mark such years when they occur.`,
      ],
    },
    {
      heading: `${outlook.year} outlook — ${outlook.element} ${outlook.animal} year`,
      lines: [
        `${outlook.headline} ${outlook.notes[0] ?? ""} (Relations computed, not asserted: ${chinese.animal} to ${outlook.animal} is the "${outlook.relation}" relation on the wheel, and for the elements, ${ELEMENT_RELATION_PHRASES[outlook.elementRelation]}.)`,
      ],
    },
  ];

  const periods: PeriodExplanation[] = rels.map((r) => {
    const relationNote =
      r.relation === "own-sign"
        ? "Your own-sign year"
        : r.relation === "secret-friend"
          ? "A secret-friend year — the ruling sign is your closest ally"
          : r.relation === "trine"
            ? "A trine-ally year — the ruling sign shares your trine"
            : r.relation === "clash"
              ? "A clash year — the ruling sign is your opposite; the tradition advises patience and no impulsive leaps"
              : "A neutral year — no special alliance or clash";
    return {
      kind: "chinese-year" as const,
      label: `${r.year} — ${r.element} ${r.animal} year`,
      span: `Zodiac year ${r.year}, from Chinese New Year ${CNY_DATES[r.year] ?? ""}`,
      rulerLabel: `${r.element} ${r.animal} (${r.polarity})`,
      current: r.year === onYear,
      events: `${animalOccasionsText(r.animal)} For you: ${relationNote}; and for the elements, ${ELEMENT_RELATION_PHRASES[r.elementRelation]}.`,
    };
  });

  return {
    id: "chinese",
    title: "Chinese Astrology",
    whatItIs: [
      "Chinese astrology reads the YEAR of birth through the sexagenary cycle: twelve earthly-branch animals turning against ten heavenly stems, giving a combined sign — animal plus element plus polarity — that repeats every 60 years. It is a calendar tradition, older than any single text, carried in the Chinese almanac (the same almanac family that fixes Chinese New Year itself).",
      "Where Western astrology in this report reads the moment of birth against the sky, the Chinese reading works at year grain: it describes the year's weather you were born into, and then reads each later year by how its animal and element stand to yours — ally, friend, opposite, or neutral. Both readings are shown with their geometry so you can check them on the wheel yourself.",
    ],
    derivation,
    readings,
    connections: [],
    periods,
    source:
      "Calendar math: CNY boundary table 1900–2032 (published Chinese-calendar data, Hong Kong Observatory cross-check) + sexagenary formulas. Relations and readings: traditional Chinese compatibility doctrine (六合 / 六冲 / 三合; generating and controlling cycles) — labelled TRADITIONAL.",
  };
}

/* ------------------------------------------------------------------ */
/* WESTERN                                                             */
/* ------------------------------------------------------------------ */

function westernExplanation(inp: ExplanationInput): SectionExplanation {
  const { western } = inp;
  const ruler = chartRuler(western);
  const tight = tightestAspect(western);
  const qualities = qualityBalance(western);
  const sun = western.positions.find((p) => p.body === "Sun")!;
  const moon = western.positions.find((p) => p.body === "Moon")!;

  const derivation: string[] = [
    `The instant: your birth moment converted to UTC is ${western.utcISO}. Every position below is the geocentric apparent ecliptic longitude of the body at that instant, computed with astronomy-engine (the Sun from its solar-position routine, the Moon from its geocentric lunar routine, the planets from aberration-corrected geocentric vectors) — the same convention as published ephemerides, cross-checked against them within 0.013° on the engine's locked test date.`,
    `From longitude to sign: the tropical zodiac divides the ecliptic into twelve 30° signs from 0° Aries. A body's sign is floor(longitude ÷ 30); the remainder is its degree within the sign. Your Sun: ${fmtDeg(sun.longitude)} → sign index ${Math.floor(sun.longitude / 30)} → ${sun.sign}, at ${formatInSign(sun.longitude)}. Your Moon: ${fmtDeg(moon.longitude)} → ${moon.sign}, at ${formatInSign(moon.longitude)}. Every row of the table in this section is produced by that one division.`,
    `The angles: local sidereal time = Greenwich sidereal time at the instant + your birthplace's east longitude = ${western.lstDegrees.toFixed(2)}°. The Ascendant is the ecliptic degree rising on the eastern horizon at your latitude (${western.latitude.toFixed(2)}°), from the standard formula using that sidereal time and the obliquity 23.4393°: ${formatInSign(western.ascendant)} (${fmtDeg(western.ascendant)}). The Midheaven is the ecliptic degree culminating: ${formatInSign(western.midheaven)}.`,
    `Houses are whole-sign: the Ascendant's sign (${western.ascendantSign}) is the 1st house entire, and each following sign is the next house. A body's house is therefore just the count of signs from ${western.ascendantSign} to its own sign — your Sun in ${sun.sign} falls in house ${sun.house} by that count. No house cusps are interpolated; the convention is stated, not hidden.`,
    tight
      ? `Aspects: for every pair, the angular separation is compared with the five classical angles (0°, 60°, 90°, 120°, 180°) and kept when within orb (6°, widened to 8° when the Sun or Moon takes part; sextiles 4°/6°). Your tightest: ${tight.a} ${tight.type} ${tight.b} — separation ${tight.separation.toFixed(2)}°, orb ${tight.orb.toFixed(2)}°. ${western.aspects.length} major aspects in total fall within orb in your chart.`
      : `Aspects: every pair's separation was compared with the five classical angles under the stated orbs (6°/8°, sextiles 4°/6°); none falls within orb in your chart, and the section says so rather than stretching an orb to find one.`,
  ];

  const readings: ReadingItem[] = western.positions.map((p) => {
    const sig = PLANET_SIGNIFICATIONS[p.body];
    return {
      heading: `${p.body} in ${p.sign}, house ${p.house}`,
      lines: [
        `Traditional reading (${sig.era === "CLASSICAL" ? "classical" : "modern addition"}): ${p.body} signifies ${sig.text}. In ${p.sign} — a ${signMode(p.sign)} — that signification is expressed in the ${p.sign} manner; placed in house ${p.house}, it is read in the area of ${HOUSE_TOPICS[p.house]}. Position: ${formatInSign(p.longitude)}.`,
      ],
    };
  });
  readings.push({
    heading: `Chart ruler — ${ruler.ruler} in ${ruler.position.sign}, house ${ruler.position.house}`,
    lines: [
      ruler.note,
      `Traditional reading: because the ruler carries the Ascendant's brief, its own sign and house are read as the chart's direction of travel — here, ${ruler.ruler}'s significations (${PLANET_SIGNIFICATIONS[ruler.ruler].text}) pursued through ${HOUSE_TOPICS[ruler.position.house]}.`,
    ],
  });
  const dominant = (Object.entries(western.elementBalance) as Array<[string, number]>).sort(
    (a, b) => b[1] - a[1],
  )[0];
  readings.push({
    heading: `Element and quality balance`,
    lines: [
      `Counted from your ten placements: Fire ${western.elementBalance.Fire}, Earth ${western.elementBalance.Earth}, Air ${western.elementBalance.Air}, Water ${western.elementBalance.Water}; qualities — Cardinal ${qualities.Cardinal}, Fixed ${qualities.Fixed}, Mutable ${qualities.Mutable}. Traditional reading: the heaviest element, ${dominant[0]} with ${dominant[1]} of ten bodies, is read as the chart's dominant register — the mode its owner reaches for first. An element with few or no bodies is read as the mode that has to be practised deliberately rather than by instinct.`,
    ],
  });

  return {
    id: "western",
    title: "Western Astrology — Tropical Chart",
    whatItIs: [
      "Western astrology in this report is the tropical tradition: the zodiac is anchored to the seasons (0° Aries at the March equinox), and a chart is a map of where the Sun, Moon and planets actually stood, seen from the birthplace, at the birth moment. Its roots are Hellenistic (classical), its house and aspect doctrine medieval and earlier, and its outer planets — Uranus, Neptune, Pluto — are modern additions, labelled as such wherever they are read.",
      "Two orientation points organise the chart: the Ascendant, the degree rising in the east, which sets the houses; and the Midheaven, the degree culminating overhead, read traditionally with career and public standing. Everything else is placed relative to those.",
    ],
    derivation,
    readings,
    connections: [],
    periods: [],
    source:
      "Positions: astronomy-engine, geocentric apparent longitudes (verified against published ephemerides). Doctrine: classical Hellenistic/medieval tradition for the seven classical bodies and house topics; outer planets labelled MODERN additions.",
  };
}

/* ------------------------------------------------------------------ */
/* VEDIC                                                               */
/* ------------------------------------------------------------------ */

function vedicExplanation(inp: ExplanationInput): SectionExplanation {
  const { western, vedic, onDateISO } = inp;
  const moon = vedic.grahas.find((g) => g.body === "Moon")!;
  const nak = vedic.moonNakshatra;
  const onDate = new Date(`${onDateISO}T12:00:00`);
  const current = dashaAt(vedic.dashas, onDate);
  const yearsSince2000 = ((vedic.ayanamsa - 23.857) * 3600) / 50.28;
  const lagnaSignIdx = ZODIAC_SIGNS.indexOf(vedic.lagna.sign);
  const houseFromLagna = (sign: string) =>
    ((ZODIAC_SIGNS.indexOf(sign as ZodiacSign) - lagnaSignIdx + 12) % 12) + 1;

  const derivation: string[] = [
    `The ayanamsa — the offset between the tropical and sidereal zodiacs — is Lahiri: 23.857° at 2000-01-01 plus 50.28″ for each elapsed year. At your birth instant ${yearsSince2000.toFixed(2)} years had elapsed since that epoch, giving an ayanamsa of ${vedic.ayanamsa.toFixed(4)}°. Every sidereal longitude in this section is the tropical longitude minus that one number.`,
    `Lagna: your tropical Ascendant is ${fmtDeg(western.ascendant)} (${formatInSign(western.ascendant)}); ${western.ascendant.toFixed(2)}° − ${vedic.ayanamsa.toFixed(2)}° = ${vedic.lagna.sidereal.toFixed(2)}° sidereal → ${formatInSign(vedic.lagna.sidereal)} — your Lagna is ${vedic.lagna.sign}. The Moon: tropical ${fmtDeg(moon.tropical)} − ${vedic.ayanamsa.toFixed(2)}° = ${fmtDeg(moon.sidereal)} sidereal, in ${moon.sign}. Each graha row in the table is that same subtraction.`,
    `Nakshatra math: the sidereal zodiac is divided into 27 equal mansions of 13°20′ (${NAKSHATRA_SPAN.toFixed(4)}°) from 0° Aries. Your Moon at ${fmtDeg(moon.sidereal)}: ${moon.sidereal.toFixed(2)} ÷ 13.333 = ${(moon.sidereal / NAKSHATRA_SPAN).toFixed(2)} → mansion ${nak.index + 1} of 27, ${nak.name}, which spans ${nak.startDeg.toFixed(2)}°–${nak.endDeg.toFixed(2)}°. The Moon is ${(nak.traversed * 100).toFixed(1)}% of the way through it. Each mansion divides into 4 padas of 3°20′ (${PADA_SPAN.toFixed(4)}°): the Moon's position within ${nak.name} falls in pada ${nak.pada}.`,
    `Dasha balance: Vimshottari periods belong to the nakshatra's lord in fixed sequence (Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17 years — 120 in total). ${nak.name} is ruled by ${nak.lord}, whose full period is the lord's years; because the Moon had already traversed ${(nak.traversed * 100).toFixed(1)}% of the mansion at your birth, only the untraversed fraction runs from birth: (1 − ${nak.traversed.toFixed(4)}) × the lord's full years = ${vedic.dashas[0]?.years.toFixed(2)} years. So your ${vedic.dashas[0]?.lord} Mahadasha (the balance) runs ${vedic.dashas[0]?.startISO.slice(0, 10)} → ${vedic.dashas[0]?.endISO.slice(0, 10)}, and full periods follow in sequence, added as 365.25-day years.`,
    current
      ? `Antardashas divide a Mahadasha by the Parashari proportion: each sub-lord runs (its Vimshottari years ÷ 120) of the Mahadasha's actual span, in sequence from the Mahadasha lord. Inside your current ${current.lord} Mahadasha (${current.startISO.slice(0, 10)} → ${current.endISO.slice(0, 10)}), the sub-periods are listed with this section's periods below, each with its own dates from that proportion.`
      : `Antardashas divide a Mahadasha by the Parashari proportion — each sub-lord runs (its Vimshottari years ÷ 120) of the Mahadasha's span, in sequence from the Mahadasha lord.`,
  ];

  const readings: ReadingItem[] = [
    {
      heading: `Lagna — ${vedic.lagna.sign}`,
      lines: [
        `Traditional reading: the Lagna is the chart's anchor in the Parashari system — body, temperament and the direction of the life, read through the sign on it. Yours is ${vedic.lagna.sign}, a ${signMode(vedic.lagna.sign)}. Note it honestly differs from the Western Ascendant (${western.ascendantSign}) because the two zodiacs are offset by the ayanamsa; both are shown, neither is hidden.`,
      ],
    },
    ...vedic.grahas.map((g) => {
      const sig = PLANET_SIGNIFICATIONS[g.body];
      return {
        heading: `${g.graha} in ${g.sign}, house ${houseFromLagna(g.sign)} from Lagna`,
        lines: [
          `Traditional reading (classical): ${g.body} signifies ${sig.text}. Sidereal in ${g.sign} — a ${signMode(g.sign)} — it is read in that manner, in the ${HOUSE_TOPICS[houseFromLagna(g.sign)]} area of the chart (whole-sign houses counted from your ${vedic.lagna.sign} Lagna). Position: ${formatInSign(g.sidereal)} sidereal.`,
        ],
      };
    }),
    {
      heading: padaReading(vedic).heading,
      lines: padaReading(vedic).lines,
    },
    {
      heading: `The Moon's nakshatra-lord chain`,
      lines: nakshatraLordChain(vedic),
    },
    {
      heading: `Mean nodes — Rahu in ${vedic.nodes.rahuSign}, Ketu in ${vedic.nodes.ketuSign}`,
      lines: [
        `Traditional reading: Rahu (house ${vedic.nodes.rahuHouse} from Lagna) is read as appetite and worldly pursuit in its sign's area; Ketu (house ${vedic.nodes.ketuHouse}) as release and detachment in its. These are MEAN node longitudes (Meeus's formula minus the same ayanamsa) — labelled mean wherever this site shows them, because the true node oscillates around the mean and is an ephemeris upgrade, not something to invent.`,
      ],
    },
    ...(current
      ? [
          {
            heading: `Current Mahadasha — ${current.lord}`,
            lines: [
              `Traditional reading: the running Mahadasha is read as the background season of its span (${current.startISO.slice(0, 10)} → ${current.endISO.slice(0, 10)}), coloured by ${current.lord} — ${PLANET_SIGNIFICATIONS[current.lord]?.text ?? "the node's traditional significations"}. The occasions the tradition associates with ${current.lord} periods are listed with this section's periods below. A dasha is read as a season, not a sentence: it colours years rather than deciding days.`,
            ],
          },
        ]
      : []),
  ];

  /* Periods — the full Mahadasha sequence + the current Mahadasha's Antardashas. */
  const periods: PeriodExplanation[] = vedic.dashas.map((d) => ({
    kind: "mahadasha" as const,
    label: `${d.lord} Mahadasha${d.isBalance ? " (balance at birth)" : ""}`,
    span: `${d.startISO.slice(0, 10)} → ${d.endISO.slice(0, 10)}`,
    rulerLabel: d.lord,
    current: current?.lord === d.lord && current?.startISO === d.startISO,
    events: planetOccasionsText(d.lord),
  }));
  if (current) {
    const subs = antardashas(current);
    const antarNow = subs.find(
      (s) => onDate.getTime() >= Date.parse(s.startISO) && onDate.getTime() < Date.parse(s.endISO),
    );
    for (const s of subs) {
      periods.push({
        kind: "antardasha",
        label: `${s.lord} Antardasha (inside ${current.lord} Mahadasha)`,
        span: `${s.startISO.slice(0, 10)} → ${s.endISO.slice(0, 10)}`,
        rulerLabel: s.lord,
        current: antarNow?.lord === s.lord && antarNow?.startISO === s.startISO,
        events: planetOccasionsText(s.lord),
      });
    }
  }

  return {
    id: "vedic",
    title: "Vedic Astrology — Sidereal (Lahiri)",
    whatItIs: [
      "Vedic astrology (Jyotisha) in this report follows the Parashari tradition of the Brihat Parashara Hora Shastra — classical. It uses the SIDEREAL zodiac: the signs are anchored to the stars rather than the seasons, so every tropical longitude is shifted by the ayanamsa before it is read. That single shift is why your Vedic signs can differ from your Western ones, and the shift itself is shown numerically below rather than asserted.",
      "Two structures organise the system: the nakshatras — 27 lunar mansions that divide the zodiac more finely than the signs, with the Moon's mansion at birth treated as the emotional signature — and the Vimshottari dasha, a 120-year sequence of planetary periods whose order and starting balance are fixed entirely by that Moon mansion. The dasha is the tradition's timing clock: it does not describe character, it schedules emphasis.",
    ],
    derivation,
    readings,
    connections: [],
    periods,
    source:
      "Source: Brihat Parashara Hora Shastra — classical. Ayanamsa: Lahiri (23.857° @ 2000 + 50.28″/yr). Positions: the same astronomy-engine longitudes as section 3, shifted by the ayanamsa. Nodes: MEAN longitudes (Meeus), labelled mean.",
  };
}

/* ------------------------------------------------------------------ */
/* Assembly — the shared convergence pass fills layer (d)              */
/* ------------------------------------------------------------------ */

/**
 * Build the full set of section explanations for one profile on one
 * date. Pure and deterministic: identical input always produces
 * identical output. Convergences are computed ONCE by
 * personalCorrespondences() and distributed to the sections they
 * belong to — the logic is shared, never duplicated.
 */
export function buildExplanations(inp: ExplanationInput): ReportExplanations {
  const glance = glanceExplanation(inp);
  const numerology = numerologyExplanation(inp);
  const chinese = chineseExplanation(inp);
  const western = westernExplanation(inp);
  const vedic = vedicExplanation(inp);

  const pc = personalCorrespondences(inp.profile, inp.onDateISO, inp.chartInput);
  const convTexts = pc.convergences.map((c) => c.text);

  /* Numerology — every convergence is at root a number route. */
  numerology.connections =
    convTexts.length > 0
      ? convTexts
      : [
          "No computed convergence links your core numbers to a key planet of your chart on this date — checked, and reported as it stands rather than blended into one.",
        ];

  /* Western — the chart ruler's number link + the tropical/sidereal shift. */
  const ruler = chartRuler(inp.western);
  const rulerLink = pc.numberLinks.find((l) => l.planet === ruler.ruler);
  const shifted = inp.vedic.grahas.filter((g) => {
    const w = inp.western.positions.find((p) => p.body === g.body);
    return w && w.sign !== g.sign;
  });
  western.connections = [
    rulerLink && rulerLink.planet
      ? `Your chart ruler ${ruler.ruler} carries the number ${rulerLink.root} in the MODERN Mulank (graha–number) table. In your own numbers, that root appears as: ${pc.numberLinks
          .filter((l) => l.planet === ruler.ruler)
          .map((l) => `${l.label} ${displayNumber(l.value)}`)
          .join("; ")}.`
      : `Your chart ruler ${ruler.ruler} has no number link in the modern Mulank table matched by your core numbers on this date — reported plainly.`,
    `Tropical vs sidereal: of the seven classical grahas, ${shifted.length} stand in a different sign in your Vedic chart than here — ${shifted.length ? shifted.map((g) => `${g.body} (${inp.western.positions.find((p) => p.body === g.body)!.sign} → ${g.sign})`).join(", ") : "none"} — the direct, visible consequence of the ${inp.vedic.ayanamsa.toFixed(2)}° ayanamsa. The two systems are not contradicting each other; they are measuring from two stated zero points.`,
    ...convTexts.filter((t) =>
      pc.convergences.some(
        (c) =>
          c.text === t &&
          (c.planet === ruler.ruler || c.planet === "Sun" || c.planet === "Moon"),
      ),
    ),
  ];

  /* Vedic — convergences touching the nakshatra lord or the running period lords. */
  const nak = inp.vedic.moonNakshatra;
  const current = dashaAt(inp.vedic.dashas, new Date(`${inp.onDateISO}T12:00:00`));
  const vedicPlanets = new Set<string>([nak.lord, ...(current ? [current.lord] : [])]);
  const vedicConv = pc.convergences.filter((c) => vedicPlanets.has(c.planet));
  vedic.connections =
    vedicConv.length > 0
      ? vedicConv.map((c) => c.text)
      : [
          `No computed convergence links your nakshatra lord (${nak.lord}) or your running dasha lord${current ? ` (${current.lord})` : ""} to your core numbers on this date — checked against the Mulank table and reported as it stands.`,
        ];

  /* Chinese — computed relations inside its own wheel, stated exactly. */
  const onYear = parseISODate(inp.onDateISO).year;
  const rels = fiveYearRelations(inp.chinese, onYear, 5);
  const allies = rels.filter((r) => r.relation === "secret-friend" || r.relation === "trine");
  const clashes = rels.filter((r) => r.relation === "clash");
  chinese.connections = [
    `Inside the five-year window ${onYear}–${onYear + 4}, the computed ally years for a ${inp.chinese.animal} are ${allies.length ? allies.map((r) => `${r.year} (${r.element} ${r.animal})`).join(", ") : "none"}, and the clash years are ${clashes.length ? clashes.map((r) => `${r.year} (${r.element} ${r.animal})`).join(", ") : "none"} — geometry from the wheel, listed with each year's own entry in this section's periods.`,
    `Your birth element ${inp.chinese.element} also reads against the running year: in ${onYear} (${rels[0].element} ${rels[0].animal}), ${ELEMENT_RELATION_PHRASES[rels[0].elementRelation]} — ${yearOutlook(inp.chinese, onYear).notes[0] ?? ""}`,
  ];

  const sections = [glance, numerology, chinese, western, vedic];
  return {
    glance,
    numerology,
    chinese,
    western,
    vedic,
    sections,
    allPeriods: sections.flatMap((s) => s.periods),
  };
}
