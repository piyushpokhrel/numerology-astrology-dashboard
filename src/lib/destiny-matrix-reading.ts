/**
 * MATRIX OF DESTINY — the FREE reading.
 *
 * Original wording written for this site from the traditional
 * position meanings (spec §11) and the traditional themes of the 22
 * Major Arcana. No text is copied from any vendor: the method's
 * interpretation texts are each school's own wording, so ours is
 * written here, in the site's register — traditional indications,
 * stated as associations, never predictions, never advice.
 *
 * This module builds the sections every profile sees free: Personal
 * Qualities, Previous Life (the karmic tail), Talents, and the
 * Destiny purposes overview. The deep sections (Money, Relationship,
 * Parents & Family Lines, Health readings, Year's Forecast detail,
 * Life Guidance) are built ONLY by destiny-matrix-paid.ts, which is
 * imported exclusively by the server-side gate — never by client code.
 */

import {
  arcanaName,
  periodEnergyAtAge,
  fractionalAgeOn,
  type DestinyMatrix,
} from "./destiny-matrix.ts";

export interface MatrixSection {
  heading: string;
  lines: string[];
}

export interface ArcanaMeaning {
  /** Short traditional theme line. */
  theme: string;
  /** The energy in its positive manifestation (traditional reading). */
  positive: string;
  /** The energy in its negative manifestation (traditional reading). */
  negative: string;
}

/**
 * The 22 energies read traditionally — original summaries of the
 * long-published arcana themes (Marseille order), in the tradition's
 * positive/negative manifestation frame.
 */
export const ARCANA_MEANINGS: Readonly<Record<number, ArcanaMeaning>> = {
  1: {
    theme: "initiative, skill and the power of beginnings",
    positive: "Resourceful and quick to start; learns by doing, trusts their own hands and mind, and turns an idea into a first step without waiting for permission.",
    negative: "Scattered starts and clever shortcuts; the shadow side is trickery, impatience with slow work, and projects begun loudly and left unfinished.",
  },
  2: {
    theme: "intuition, hidden knowledge and patient knowing",
    positive: "Deep intuition and a calm inner ear; keeps confidences, studies quietly, and understands what is not being said.",
    negative: "Withdrawal and secrecy; knowledge hoarded instead of shared, passivity dressed up as patience, and moods that go unexplained.",
  },
  3: {
    theme: "creativity, abundance and nurture",
    positive: "Fertile creativity and warmth; makes things grow — projects, homes, people — and takes pleasure in material beauty made by hand.",
    negative: "Blocked or scattered creativity; care that smothers, spending that soothes, and comfort placed ahead of growth.",
  },
  4: {
    theme: "structure, authority and the built order",
    positive: "A disciplined builder; reliable, systematic, and at home with responsibility — what this energy founds tends to stand.",
    negative: "Rigidity and control; rules valued over people, work without rest, and a coldness that calls itself standards.",
  },
  5: {
    theme: "tradition, teaching and shared belief",
    positive: "Wisdom gathered and handed on; a teacher's or mentor's energy that gives experience a shape others can learn from.",
    negative: "Dogma and conformity; repeating rules whose reasons are forgotten, or preaching what is not practised.",
  },
  6: {
    theme: "choice, union and the values of the heart",
    positive: "Heartfelt choice and harmony between people; partnerships formed by genuine affinity rather than convenience.",
    negative: "Indecision and divided loyalties; staying between two paths until the choice is made by circumstance instead.",
  },
  7: {
    theme: "will, direction and victory through effort",
    positive: "Drive and mastery of direction; sets a course, holds the reins, and moves — the energy of earned victories and journeys with a purpose.",
    negative: "Haste and aggression; winning the argument and losing the road, or force applied where steering was needed.",
  },
  8: {
    theme: "balance, truth and consequence",
    positive: "Fairness and clear sight; weighs evidence, honours agreements, and accepts consequences without flinching — the chart's sense of justice.",
    negative: "Harsh judgement and imbalance; keeping score, legalistic coldness, or a grievance carried past its term.",
  },
  9: {
    theme: "reflection, the inner light and earned wisdom",
    positive: "Insight ripened in quiet; patient, self-sufficient, and able to guide others because the road has been walked personally.",
    negative: "Isolation and refusal of help; wisdom curdling into distance, and light kept under a door instead of carried into the room.",
  },
  10: {
    theme: "cycles, turning points and fortune's wheel",
    positive: "Adaptability at the turning points; reads the season correctly, moves with the cycle instead of against it, and meets luck halfway with readiness.",
    negative: "Instability and gambling on the turn; resisting a change the cycle has already made, or crediting fortune for what effort did.",
  },
  11: {
    theme: "gentle power, endurance and quiet courage",
    positive: "Strength held with an open hand; endures pressure without hardening, and masters strong feelings by patience rather than suppression.",
    negative: "Self-doubt and swallowed anger; force turned inward, or gentleness that is really fear of one's own power.",
  },
  12: {
    theme: "the pause, the sacrifice and the changed viewpoint",
    positive: "Surrender that frees; sees the situation from the other side, gives something up willingly, and finds in stillness what hurry could not.",
    negative: "Stagnation and martyrdom; waiting that has stopped meaning anything, and sacrifices made to be noticed rather than to serve.",
  },
  13: {
    theme: "endings, transformation and release",
    positive: "Renewal through letting go; closes finished chapters cleanly so the ground is clear — the tradition reads this energy as regeneration, not loss.",
    negative: "Clinging to what has ended; fear of change that keeps the old shape standing long after its life has left it.",
  },
  14: {
    theme: "moderation, blending and the healing pace",
    positive: "Balance restored by measure; blends unlike things into a working whole, paces long efforts, and heals by steadiness rather than drama.",
    negative: "Excess and discord; swinging between too much and too little, and impatience with the slow middle way.",
  },
  15: {
    theme: "attachment, desire and the material bonds",
    positive: "Raw vitality and honesty about desire; earthly skill, appetite for life, and the ability to name what is wanted without shame.",
    negative: "Attachment that narrows choices; appetite, comfort or a grievance running the schedule, and bargains whose price is paid in freedom.",
  },
  16: {
    theme: "sudden change and the truth breaking open",
    positive: "Liberation from a false structure; a disruption that clears what honesty had already condemned, and room to rebuild on true ground.",
    negative: "Disruption resisted until it arrives uninvited; pride in a structure whose foundations were never checked.",
  },
  17: {
    theme: "hope, inspiration and open-heartedness",
    positive: "Renewal and clear direction after difficulty; generosity, inspiration shared openly, and trust that the path is visible again.",
    negative: "Discouragement and feeling unseen; hope postponed until conditions are perfect, or inspiration kept private past its season.",
  },
  18: {
    theme: "intuition, dreams and the unseen currents",
    positive: "Imagination and sensitivity to cycles; dreams, symbols and the mother's line speak clearly to this energy, and it works well in the private hours.",
    negative: "Confusion and illusion; mistaking a fear for an intuition, or a beautiful story for the facts of the matter.",
  },
  19: {
    theme: "vitality, clarity and joy in the open",
    positive: "Confidence and warmth; success in the open, generosity of spirit, and the energy of things flourishing in daylight.",
    negative: "Overexposure and pride; burning at full brightness without shade, or needing the audience more than the work.",
  },
  20: {
    theme: "awakening, the calling and the reckoning",
    positive: "A calling answered; renewal, forgiveness, and the reckoning that frees — the energy of hearing one's name and standing up.",
    negative: "The call ignored; self-doubt at the threshold, or old accounts reopened without the will to settle them.",
  },
  21: {
    theme: "completion, integration and wholeness",
    positive: "A cycle fulfilled and integrated; belonging, mastery gathered from many places, and the wide view of one who has seen the whole map.",
    negative: "Unfinished business at the threshold of completion; resisting the last step that would make the work whole.",
  },
  22: {
    theme: "freedom, the leap and the open road",
    positive: "Trust and spontaneity; enters the new field as a beginner without shame, travels light, and learns what planning could not have taught.",
    negative: "Recklessness and refusal of consequence; leaps taken to avoid looking, and freedom confused with never arriving.",
  },
};

export function arcanaMeaning(n: number): ArcanaMeaning {
  return ARCANA_MEANINGS[n] ?? { theme: "", positive: "", negative: "" };
}

/** "8 — Justice" style label. */
export function arcanaLabel(n: number): string {
  return `${n} — ${arcanaName(n)}`;
}

/* ------------------------------------------------------------------ */
/* Events & occasions per arcanum (M16 framing)                        */
/* ------------------------------------------------------------------ */

const OCCASION_FRAME = "Traditionally associated with occasions such as";

/** Occasion categories the tradition links to each arcanum. */
export const ARCANA_OCCASIONS: Readonly<Record<number, string>> = {
  1: "beginnings and first steps — a course or venture started, a first agreement signed, tools and skills put to first use",
  2: "quiet and study occasions — examinations prepared for in private, research milestones, retreats, counsel sought and given discreetly",
  3: "creative and family occasions — births and naming ceremonies in the family circle, creative work launched, home improvements begun, gatherings centred on mothers and children",
  4: "structure and authority occasions — registrations and official paperwork, property and building milestones, promotions and formal appointments, long-term plans fixed in writing",
  5: "ceremonial and learning occasions — weddings conducted in the traditional form, graduations, teaching engagements, mentorship formally begun",
  6: "partnership occasions — engagements and weddings, contracts between partners signed, collaborations begun, a choice between two paths formally made",
  7: "movement and contest occasions — journeys and relocations, competitions and examinations sat, vehicles acquired, applications driven through to a decision",
  8: "legal and settlement occasions — contracts finalised, negotiations and settlements concluded, official decisions received, accounts balanced and closed",
  9: "study and reflection occasions — research brought to a point, writing completed, retreats and periods of solitary study, assessments taken quietly",
  10: "turning-point occasions — results announced, travel taken on a sudden opportunity, role changes arising from chance meetings, applications decided by timing",
  11: "endurance occasions — long projects carried through a demanding stretch, daily disciplines sustained, difficult conversations held calmly, contests of patience",
  12: "pause and re-evaluation occasions — sabbaticals and study breaks, plans formally revised, waiting periods for decisions, volunteer commitments undertaken",
  13: "completion and release occasions — final settlements and handovers, farewells, contracts ended cleanly, chapters formally closed",
  14: "balance and blending occasions — reconciliations, joint ventures between different parties, courses paced over a long term, family arrangements renegotiated gently",
  15: "material occasions — major purchases and sales concluded, business deals negotiated in earnest, celebrations and entertainment, long-avoided paperwork faced squarely",
  16: "sudden-change occasions — plans revised at short notice, structures repaired or rebuilt, unexpected announcements answered, relocations decided quickly",
  17: "visibility occasions — work shown publicly, launches before an audience, recognition received, long-held plans presented openly",
  18: "home and intuition occasions — occasions centred on the mother and the home, creative work done in private hours, family matters handled gently, studies of dreams and symbols",
  19: "celebration and recognition occasions — awards and honours ceremonies, public presentations, festivals, successes announced openly, gatherings of joy",
  20: "awakening and reckoning occasions — reunions, results and formal decisions received, a calling answered with a concrete step, family-history occasions, renewals and recommitments",
  21: "completion and travel occasions — long projects finished and presented, travel and work across borders, the graduation of a whole cycle, integrations celebrated",
  22: "leap and openness occasions — a first step taken without a full map, spontaneous journeys, a new field entered as a beginner, experiments launched",
};

/** The framed events & occasions text for an arcanum-ruled period. */
export function arcanaOccasionsText(n: number): string {
  const occ = ARCANA_OCCASIONS[n];
  if (!occ) return "";
  return `${OCCASION_FRAME} ${occ}. (Traditional association, not a prediction.)`;
}

/* ------------------------------------------------------------------ */
/* The free sections                                                   */
/* ------------------------------------------------------------------ */

function fmt(n: number): string {
  return arcanaLabel(n);
}

export function buildMatrixFreeSections(
  chart: DestinyMatrix,
  onDateISO: string,
): MatrixSection[] {
  const p = chart.points;
  const sections: MatrixSection[] = [];

  /* --- Personal Qualities ------------------------------------------ */
  sections.push({
    heading: "Personal Qualities — your centre and your portrait",
    lines: [
      `Your centre is ${fmt(p.E)} — ${arcanaMeaning(p.E).theme}. The centre is the chart's most-read point: the tradition calls it the comfort zone, the state you return to and the ground your character stands on. In its positive manifestation: ${arcanaMeaning(p.E).positive}`,
      `The same centre in its negative manifestation: ${arcanaMeaning(p.E).negative} The tradition's point is practical, not moral: a chart is read by which side of its centre is being lived, and the centre itself does not change.`,
      `Your portrait point (A, the birth day) is ${fmt(p.A)} — ${arcanaMeaning(p.A).theme}. This is character as given at birth and the face the world meets first. Positive: ${arcanaMeaning(p.A).positive}`,
      `Portrait in its negative manifestation: ${arcanaMeaning(p.A).negative}`,
      `Your social point (the ancestral square's sum at the centre of the family lines, read on the points table) is carried by the generational lines below in the Destiny section: father's line ${fmt(chart.fatherLine)}, mother's line ${fmt(chart.motherLine)}.`,
    ],
  });

  /* --- Previous Life — the karmic tail ------------------------------ */
  const [tailPast, tailPresent, tailFuture] = chart.karmicTail;
  sections.push({
    heading: `Previous Life — the karmic tail ${chart.karmicTail.join(" – ")}`,
    lines: [
      `The karmic tail is the three points of the lower axis read from the centre outward — ${fmt(tailPast)}, ${fmt(tailPresent)}, ${fmt(tailFuture)}. The tradition reads it as an unfinished pattern carried into this life: a task to notice, not a sentence. Every arcanum in the tail has a resource side and a shadow side, and both are given.`,
      `Past position — ${fmt(tailPast)} (${arcanaMeaning(tailPast).theme}): the pattern's root. Its resource: ${arcanaMeaning(tailPast).positive} Its shadow: ${arcanaMeaning(tailPast).negative}`,
      `Present position — ${fmt(tailPresent)} (${arcanaMeaning(tailPresent).theme}): how the pattern shows itself now. Its resource: ${arcanaMeaning(tailPresent).positive} Its shadow: ${arcanaMeaning(tailPresent).negative}`,
      `Future position — ${fmt(tailFuture)} (${arcanaMeaning(tailFuture).theme}): where the pattern leads if it runs unnoticed, and what working with it consciously builds toward. Its resource: ${arcanaMeaning(tailFuture).positive} Its shadow: ${arcanaMeaning(tailFuture).negative}`,
      `The tail's outer end is your D point, ${fmt(p.D)} — the karmic task of this incarnation, the main lesson the chart keeps returning to. The full derivation is on the points table above: the tail is simply the bottom axis, M – N – D, computed from your birth date.`,
    ],
  });

  /* --- Talents ------------------------------------------------------- */
  sections.push({
    heading: "Talents — the gift from above and the family lines",
    lines: [
      `Your month point (B) is ${fmt(p.B)} — ${arcanaMeaning(p.B).theme}. The tradition calls the month point the gift from above: the spiritual talent and the zone of soul-searching. ${arcanaMeaning(p.B).positive}`,
      `Personal talent (K, the book convention) is ${fmt(chart.talents.personal)} — ${arcanaMeaning(chart.talents.personal).theme}: the talent that is yours to develop in your own name. ${arcanaMeaning(chart.talents.personal).positive}`,
      `Talent from the mother's line is ${fmt(chart.talents.motherLine)} — ${arcanaMeaning(chart.talents.motherLine).theme}. Talent from the father's line is ${fmt(chart.talents.fatherLine)} — ${arcanaMeaning(chart.talents.fatherLine).theme}. These two are read from the generational (lineage) points of the ancestral square — the tradition's way of saying some gifts arrive through the family, not the birth date alone.`,
    ],
  });

  /* --- Destiny — purposes overview ----------------------------------- */
  const age = fractionalAgeOn(chart.dob, onDateISO);
  const cell = periodEnergyAtAge(chart, age);
  const purp = chart.purposes;
  sections.push({
    heading: "Destiny — the four purposes and their seasons",
    lines: [
      `The chart's two axes sum to the Sky line ${fmt(chart.sky)} (the vertical, spiritual principle) and the Earth line ${fmt(chart.earth)} (the horizontal, material principle). Everything in this section is built from those two sums and the two generational lines — the arithmetic is on the points table.`,
      `Personal purpose — ${fmt(purp.personal)}, the season from birth to about age 40 ("soul searching": building relationships, skills, one's own ground). Theme: ${arcanaMeaning(purp.personal).theme}. Events & occasions of this season: ${arcanaOccasionsText(purp.personal)}`,
      `Social purpose — ${fmt(purp.social)}, the season from about 40 to about 60 ("socialisation": one's place in social and family systems, results and public acceptance). It is the sum of the father's line ${fmt(chart.fatherLine)} and the mother's line ${fmt(chart.motherLine)}. Theme: ${arcanaMeaning(purp.social).theme}. Events & occasions of this season: ${arcanaOccasionsText(purp.social)}`,
      `Spiritual purpose — ${fmt(purp.spiritual)}, the season from about age 60 onward (the "spiritual exam": who am I, and what was it for). Theme: ${arcanaMeaning(purp.spiritual).theme}. Events & occasions of this season: ${arcanaOccasionsText(purp.spiritual)}`,
      `Planetary purpose — ${fmt(purp.planetary)}, also from about age 60: the widest reading of the chart's task, the global or spiritual purpose. Theme: ${arcanaMeaning(purp.planetary).theme}. Events & occasions of this season: ${arcanaOccasionsText(purp.planetary)}`,
      `Where you stand now: the age ring places you in the period of ${fmt(cell.value)} (ages ${cell.startAge}–${cell.endAge}), whose traditional theme is ${arcanaMeaning(cell.value).theme}. Events & occasions of the current period: ${arcanaOccasionsText(cell.value)} The full year-by-year forecast — every period of the ring with its occasions — is in the deep reading.`,
    ],
  });

  return sections;
}

/** Headings of the free sections, in render order. */
export const MATRIX_FREE_HEADINGS: readonly string[] = [
  "Personal Qualities — your centre and your portrait",
  "Previous Life — the karmic tail",
  "Talents — the gift from above and the family lines",
  "Destiny — the four purposes and their seasons",
];
