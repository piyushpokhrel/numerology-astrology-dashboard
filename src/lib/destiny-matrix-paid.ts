/**
 * MATRIX OF DESTINY — the PAID deep reading. SERVER-SIDE ONLY.
 *
 * This module is imported exclusively by src/lib/destiny-matrix-gate.ts
 * (used by the /api/destiny-matrix/paid route). It must NEVER be
 * imported by a client component: the sections it builds are the paid
 * half of the Matrix analysis, unlocked by the same one-time Red Book
 * purchase (or automatically for the owner sign-in), and the text is
 * served only after the gate's server-side ownership check passes.
 *
 * Content: original wording written for this site from the
 * traditional position meanings (spec §11) and arcana themes.
 * Traditional indications stated as associations — never predictions,
 * never medical or financial advice. Health rows are read as
 * symbolism, as the tradition itself frames them, and are labelled so.
 */

import {
  arcanaName,
  periodEnergyAtAge,
  fractionalAgeOn,
  ageInYearsOn,
  type DestinyMatrix,
} from "./destiny-matrix.ts";
import {
  arcanaLabel,
  arcanaMeaning,
  arcanaOccasionsText,
  type MatrixSection,
} from "./destiny-matrix-reading.ts";

interface DeepFragments {
  /** The arcanum read on the money channel. */
  money: string;
  /** The arcanum read on the love channel. */
  love: string;
  /** The arcanum read symbolically on the health card. */
  health: string;
  /** The arcanum as closing guidance. */
  guidance: string;
}

/**
 * Deep per-position fragments for the 22 arcana — written for this
 * site, traditional in content, original in wording.
 */
const DEEP: Readonly<Record<number, DeepFragments>> = {
  1: {
    money: "Money enters through initiative — first offers, new clients, skills sold directly. The channel rewards the self-starter and dries up when initiative is outsourced.",
    love: "Partners meet through action and shared beginnings. The friction point is haste: beginning together faster than the acquaintance has actually formed.",
    health: "Symbolically the spark and the head: beginnings, alertness, and the cost of always being first to move.",
    guidance: "Begin it yourself, and finish what you begin — the chart's Magician is read at full strength only when the started thing is carried past its first week.",
  },
  2: {
    money: "Money enters through knowledge held quietly — research, counsel, and work done behind the scenes. The channel favours the prepared mind over the loud offer.",
    love: "Partners meet through quiet recognition rather than display. The friction point is the unsaid: feelings kept so private the partner is left guessing.",
    health: "Symbolically the inner waters: intuition, cycles, and what the body signals before it speaks plainly.",
    guidance: "Let knowledge ripen before it is announced. The Priestess in this chart is read as depth first, disclosure second — in that order.",
  },
  3: {
    money: "Money enters through what is made and grown — creative work, craft, and things that feed or beautify. The channel is generous when the work is tangible.",
    love: "Partners meet through warmth, hospitality and creative circles. The friction point is care that manages the partner instead of meeting them.",
    health: "Symbolically fertility and nourishment: what is fed, grown and rested, in the body as in the household.",
    guidance: "Make the thing. This Empress is read through finished, touchable work — the idea kept in the head earns nothing in this position.",
  },
  4: {
    money: "Money enters through structure — employment, contracts, building, and systems that outlast a mood. The channel rewards order and punishes improvisation.",
    love: "Partners meet through work, duty and shared projects. The friction point is order becoming command: a household run like an office cools the bond.",
    health: "Symbolically the frame: bones, posture, and the structures that hold everything else up.",
    guidance: "Build the structure once, properly. The Emperor here is read as the founder whose systems quietly protect everyone inside them.",
  },
  5: {
    money: "Money enters through teaching, qualification and trusted advice — what you know, certified and handed on. The channel respects credentials and tradition.",
    love: "Partners meet through shared belief, study or community. The friction point is the lesson given when listening was asked for.",
    health: "Symbolically the throat and the rite: voice, breath, and the routines a life is organised around.",
    guidance: "Teach what you have actually lived. The Hierophant's authority in this chart comes from practice, not from the title.",
  },
  6: {
    money: "Money enters through partnership — joint ventures, paired skills, and agreements between equals. The channel doubles when two contribute honestly.",
    love: "This is the channel's own arcanum: partners meet by genuine affinity. The friction point is the unmade choice — a bond cannot deepen while a door is held open.",
    health: "Symbolically the heart's balance: giving and receiving kept in honest proportion.",
    guidance: "Choose, and let the choice be whole. The Lovers in this chart are read as the discipline of a decision made with the heart and then kept.",
  },
  7: {
    money: "Money enters through motion — travel, transport, competition won, and applications pushed through. The channel rewards the one who goes to fetch it.",
    love: "Partners meet on the move — journeys, contests, shared striving. The friction point is speed: a bond treated as another finish line.",
    health: "Symbolically drive and direction: legs, momentum, and the wear of a life always accelerating.",
    guidance: "Hold the reins and the direction both. The Chariot's victories in this chart belong to aimed effort, not to force alone.",
  },
  8: {
    money: "Money enters through fairness made formal — contracts honoured, accounts settled, professional standards kept. The channel is exact: what is owed flows, what is fudged stalls.",
    love: "Partners meet through mutual respect and clear terms. The friction point is the ledger: a relationship scored like an account stops feeling like one.",
    health: "Symbolically balance itself: the scales between effort and rest, intake and output.",
    guidance: "Keep the accounts — all of them — clean and current. Justice in this chart is read as freedom earned by nothing left quietly owing.",
  },
  9: {
    money: "Money enters through depth — expertise ripened over years, research, and counsel bought precisely because it is considered. The channel is slow and real.",
    love: "Partners meet through shared inquiry or quiet introduction. The friction point is solitude defended past its usefulness — the door must be opened from inside.",
    health: "Symbolically the inner lamp: rest, reflection, and the back that carries a life of thought.",
    guidance: "Protect the quiet that produces the insight. The Hermit's gift in this chart is wasted when its solitude is spent on mere hiding.",
  },
  10: {
    money: "Money enters in turns — seasonal work, fortunate timing, and readiness when the wheel offers. The channel cannot be forced, only met prepared.",
    love: "Partners meet by chance that feels arranged — travel, timing, the repeated crossing of paths. The friction point is treating the bond as luck rather than work.",
    health: "Symbolically the wheel: rhythms, seasons, and the body's own turning cycles.",
    guidance: "Be ready before the turn comes. Fortune in this chart is read as the meeting of a cycle and a prepared hand.",
  },
  11: {
    money: "Money enters through endurance — the long contract, the difficult client handled gently, strength applied without drama. The channel pays late and in full.",
    love: "Partners meet through shared difficulty weathered well. The friction point is strength swallowed: patience that never says what it costs.",
    health: "Symbolically gentle power: muscle, patience, and force kept kind under pressure.",
    guidance: "Use the open hand, not the fist. Strength in this chart accomplishes most exactly where it refuses to harden.",
  },
  12: {
    money: "Money enters through the unconventional angle — the paused project seen freshly, the service nobody else thought to offer. The channel opens when the viewpoint changes.",
    love: "Partners meet through surrender of the usual defences — often after a pause or a changed plan. The friction point is sacrifice performed for credit.",
    health: "Symbolically inversion: rest, suspension, and what recovers when striving stops.",
    guidance: "Let one thing wait on purpose. The Hanged Man in this chart is read as the pause that returns more than it cost.",
  },
  13: {
    money: "Money enters through endings handled well — closing, clearing, transforming the old into the next. The channel blocks when the finished thing is kept on life support.",
    love: "Partners meet at a threshold — after an ending, inside a transformation. The friction point is importing the previous chapter's rules into this one.",
    health: "Symbolically release: what the system must let go of to renew itself.",
    guidance: "Close finished chapters cleanly and completely. Death in this chart is the gardener's arcanum: what is pruned, grows.",
  },
  14: {
    money: "Money enters through blending — mixed income, partnerships of unlike skills, and pacing that avoids the feast-and-famine swing. The channel flows at a measured rate.",
    love: "Partners meet through reconciliation of differences — different worlds, patiently mixed. The friction point is impatience with the partner's pace.",
    health: "Symbolically measure: mixture, temperature, and the middle way between excesses.",
    guidance: "Take the middle measure deliberately. Temperance in this chart is not timidity — it is the craft of lasting.",
  },
  15: {
    money: "Money enters through appetite understood — sales, desire, the material world read without flinching. The channel is strong and must be watched: it binds as easily as it feeds.",
    love: "Partners meet through powerful attraction. The friction point is the bond becoming a bargain — affection with terms attached, or appetite mistaken for intimacy.",
    health: "Symbolically appetite: desire, indulgence, and the honest naming of what the body craves.",
    guidance: "Name the appetite before it names the schedule. The Devil in this chart loses power precisely when looked at directly.",
  },
  16: {
    money: "Money enters after the false structure falls — the honest rebuild, the corrected plan. The channel is interrupted by pride and restored by starting from the true foundation.",
    love: "Partners meet through a disruption that tells the truth — the cancelled plan, the sudden honesty. The friction point is rebuilding the same tower on the same claim.",
    health: "Symbolically the sudden break: shock, release, and the structure that must be re-founded.",
    guidance: "Check the foundations before the storm does. The Tower in this chart is read as merciful when its lesson is taken early.",
  },
  17: {
    money: "Money enters through openness — work shown, hope made visible, audiences who find you because the work is in the light. The channel rewards generosity with one's gifts.",
    love: "Partners meet under open skies — communities of hope, causes, shared ideals. The friction point is discouragement: withdrawing the light the partner fell for.",
    health: "Symbolically renewal: clear water, open air, and hope as a physical climate.",
    guidance: "Show the work and keep the hope practical. The Star in this chart guides only those willing to walk by it.",
  },
  18: {
    money: "Money enters through the unseen — night work, intuition-led timing, and what is prepared in private before it is priced in public. The channel mistrusts haste and daylight pressure.",
    love: "Partners meet through dreams, family circles and the mother's line. The friction point is illusion: loving an imagined person more attentively than the real one.",
    health: "Symbolically the tides: sleep, dreams, and the cycles that move beneath awareness.",
    guidance: "Verify the intuition before you fund it. The Moon in this chart is a true instrument that still requires a morning check.",
  },
  19: {
    money: "Money enters in daylight — reputation, visibility, and work whose quality is seen by many. The channel is the most generous on the chart when the work is genuinely good.",
    love: "Partners meet in joy and in public — celebrations, shared success, warm company. The friction point is pride: needing to shine inside the bond as well as outside it.",
    health: "Symbolically the sun: vitality, warmth, and the plain benefits of light and openness.",
    guidance: "Let success be simple and shared. The Sun in this chart is read as joy without apology — and without an audience requirement.",
  },
  20: {
    money: "Money enters through the calling answered — vocation made formal, the family's accumulated work claimed, results finally delivered. The channel opens at the reckoning, not before it.",
    love: "Partners meet through awakening — reunions, recognitions, a bond that feels summoned. The friction point is postponing the honest conversation the bond is waiting for.",
    health: "Symbolically the summons: renewal, forgiveness, and energy returning when an old account is settled.",
    guidance: "Answer the call with a concrete step. Judgement in this chart is read as the difference between hearing one's name and standing up.",
  },
  21: {
    money: "Money enters through completion and reach — finished work sold whole, international scope, the integrated offer. The channel is widest at the end of a cycle properly closed.",
    love: "Partners meet through the wide world — travel, mixed circles, a life already whole. The friction point is the unfinished previous chapter travelling with you.",
    health: "Symbolically wholeness: all the systems read together, the completed circuit.",
    guidance: "Finish the cycle and let it be seen finished. The World in this chart rewards integration — everything learned, carried at once.",
  },
  22: {
    money: "Money enters through the leap — the untried field, the beginner's offer, work taken up before the map exists. The channel is erratic and alive; it hates being fenced.",
    love: "Partners meet by spontaneity — the unplanned journey, the unlikely introduction. The friction point is freedom used as an exit: leaving instead of discussing.",
    health: "Symbolically the open road: lightness, play, and a body trusted rather than managed.",
    guidance: "Take the first step without demanding the whole map. The Fool in this chart is read as trust with its eyes open.",
  },
};

function deep(n: number): DeepFragments {
  return DEEP[n] ?? { money: "", love: "", health: "", guidance: "" };
}

function fmt(n: number): string {
  return arcanaLabel(n);
}

/**
 * Build the six paid sections for a chart. Deterministic: the same
 * chart + date always produce the identical deep reading.
 */
export function buildMatrixPaidSections(
  chart: DestinyMatrix,
  onDateISO: string,
): MatrixSection[] {
  const p = chart.points;
  const ml = chart.moneyLine;
  const ll = chart.loveLine;
  const sections: MatrixSection[] = [];

  /* --- Money, deep --------------------------------------------------- */
  sections.push({
    heading: "Money — the channel read in full",
    lines: [
      `Your money channel opens at ${fmt(ml.entry)} (L, the point where the material line meets the centre): ${deep(ml.entry).money}`,
      `Profession and the area of success are read at ${fmt(ml.profession)} (R2, the channel's middle): ${arcanaMeaning(ml.profession).positive}`,
      `The flow itself — how money circulates and where it tends to leak — is read at the hub ${fmt(ml.flow)} (R): ${deep(ml.flow).money}`,
      `Behind the channel stands your C point, ${fmt(p.C)} — material karma, the material task the tradition says is worked on until about age 40: ${arcanaMeaning(p.C).theme}. Read together, the channel describes a route, not a result: the tradition names how money characteristically moves for this chart, and leaves amounts, timing and decisions to the person living it. Nothing in this section is financial advice.`,
    ],
  });

  /* --- Relationship, deep --------------------------------------------- */
  sections.push({
    heading: "Relationship — the love line read in full",
    lines: [
      `Readiness for relationships is read at ${fmt(ll.readiness)} (M, where the lower axis meets the centre): ${deep(ll.readiness).love}`,
      `The general nature of the bond is read at ${fmt(ll.nature)} (R1, the channel's love middle) — ${arcanaMeaning(ll.nature).theme}: ${arcanaMeaning(ll.nature).positive}`,
      `The friction point — where difficulty with a partner characteristically appears — is read at the shared hub ${fmt(ll.friction)} (R): ${deep(ll.friction).love}`,
      `The tradition's summary for this line: the meeting is carried by ${arcanaName(ll.readiness)}, the bond's character by ${arcanaName(ll.nature)}, and its recurring test by ${arcanaName(ll.friction)}. These are indications of pattern, offered for reflection — relationships are lived by two people, and no chart reads the other person.`,
    ],
  });

  /* --- Parents & Family Lines, deep ------------------------------------ */
  const lin = chart.lineage;
  sections.push({
    heading: "Parents & Family Lines — the ancestral square read in full",
    lines: [
      `The father's (male) generational line runs along the diagonal ${fmt(p.F)} – ${fmt(p.H)} and sums to ${fmt(chart.fatherLine)}. Its corners read: ${fmt(p.F)} at the line's start — ${arcanaMeaning(p.F).theme}; ${fmt(p.H)} at its end — ${arcanaMeaning(p.H).theme}. The line's sum, ${fmt(chart.fatherLine)}: ${arcanaMeaning(chart.fatherLine).positive}`,
      `The mother's (female) generational line runs along the diagonal ${fmt(p.G)} – ${fmt(p.I)} and sums to ${fmt(chart.motherLine)}. Its corners read: ${fmt(p.G)} — ${arcanaMeaning(p.G).theme}; ${fmt(p.I)} — ${arcanaMeaning(p.I).theme}. The line's sum, ${fmt(chart.motherLine)}: ${arcanaMeaning(chart.motherLine).positive}`,
      `The ancestral sum at the square's heart (the book's lineage point) is ${fmt(lin.ancSum)}, and the centre read through the ancestors is ${fmt(lin.centreAnc)} — the tradition's way of locating your centre ${fmt(p.E)} inside the family's accumulated pattern rather than outside it.`,
      `Parent–child karma is read on the points ${chart.parentChildren.karma.map(fmt).join(", ")} (A – O – J along the personality axis): the tradition reads this as what passes between the generations in both directions — received, and in time handed on. The child's character points in this chart are ${chart.parentChildren.character.map(fmt).join(", ")}, and the self-realisation points are ${chart.parentChildren.selfRealisation.map(fmt).join(", ")}.`,
      `Read as the tradition intends, the family lines are not blame and not excuse: they name the material you were handed — ${arcanaName(chart.fatherLine)} from the father's side, ${arcanaName(chart.motherLine)} from the mother's — and the social purpose built from their sum (${fmt(chart.purposes.social)}) is the chart's statement of what you make of it in the world.`,
    ],
  });

  /* --- Health readings (symbolism) -------------------------------------- */
  sections.push({
    heading: "Health — the card read row by row (symbolism, not diagnosis)",
    lines: [
      "The health card is a symbolic map in the tradition's own frame: each row pairs a chakra theme with three arcana — Physics (the earth axis), Energy (the sky axis) and Emotions (their sum). It is symbolism about patterns of attention and balance, NOT a medical reading: it names no condition, predicts no illness, and replaces no clinician. Read it as the tradition offers it — a mirror for reflection.",
      ...chart.healthCard.rows.map(
        (row) =>
          `${row.chakra} — ${row.theme}: Physics ${fmt(row.physics)} (${deep(row.physics).health}) Energy ${fmt(row.energy)} (${deep(row.energy).health}) Emotions ${fmt(row.emotions)} (${deep(row.emotions).health})`,
      ),
      `The Result row — the common energy-zone — reads Physics ${fmt(chart.healthCard.result.physics)}, Energy ${fmt(chart.healthCard.result.energy)}, Emotions ${fmt(chart.healthCard.result.emotions)}: the tradition's single-line summary of the whole card, the zone where the three columns settle together.`,
    ],
  });

  /* --- Year's Forecast, detail ------------------------------------------ */
  const age = fractionalAgeOn(chart.dob, onDateISO);
  const wholeAge = ageInYearsOn(chart.dob, onDateISO);
  const cell = periodEnergyAtAge(chart, age);
  const anchors: Array<{ label: string; ageStart: number; value: number }> = [
    { label: "Ages 0–10", ageStart: 0, value: p.A },
    { label: "Ages 10–20", ageStart: 10, value: p.F },
    { label: "Ages 20–30", ageStart: 20, value: p.B },
    { label: "Ages 30–40", ageStart: 30, value: p.G },
    { label: "Ages 40–50", ageStart: 40, value: p.C },
    { label: "Ages 50–60", ageStart: 50, value: p.H },
    { label: "Ages 60–70", ageStart: 60, value: p.D },
    { label: "Ages 70–80", ageStart: 70, value: p.I },
  ];
  const forecastLines: string[] = [
    `The rim of your chart is a timeline: eight anchor points carry the decades from birth to age 80, and between each pair of anchors seven intermediate points divide the decade into 1.25-year periods — 64 periods in all, each computed by the same midpoint arithmetic, each carrying one arcanum as its traditional "energy of the period". The chart never changes; only your position on the ring moves.`,
    ...anchors.map(
      (a) =>
        `${a.label} — anchored by ${fmt(a.value)} (${arcanaMeaning(a.value).theme}). Events & occasions of the decade: ${arcanaOccasionsText(a.value)}`,
    ),
    `Where you stand: at age ${wholeAge} you are inside the period of ${fmt(cell.value)} (ages ${cell.startAge}–${cell.endAge}) — ${arcanaMeaning(cell.value).theme}. Events & occasions of the current period: ${arcanaOccasionsText(cell.value)}`,
  ];
  // The next five periods after the current one.
  const idx = chart.ageRing.findIndex(
    (c) => c.startAge === cell.startAge && c.value === cell.value,
  );
  const upcoming: string[] = [];
  for (let i = 1; i <= 5 && idx >= 0; i++) {
    const c = chart.ageRing[(idx + i) % chart.ageRing.length];
    upcoming.push(
      `Ages ${c.startAge}–${c.endAge} — ${fmt(c.value)}: ${arcanaOccasionsText(c.value)}`,
    );
  }
  if (upcoming.length) {
    forecastLines.push("The next five periods on your ring, in order:", ...upcoming);
  }
  forecastLines.push(
    "Every occasion listed is a traditional association of the period's arcanum — the categories of events the tradition links to that energy. They are not predictions, and no date in this forecast promises an event.",
  );
  sections.push({ heading: "Year's Forecast — the age ring read in full", lines: forecastLines });

  /* --- Life Guidance ------------------------------------------------------ */
  sections.push({
    heading: "Life Guidance — the chart gathered into one reading",
    lines: [
      `Stand at the centre first: your ${fmt(p.E)} — ${arcanaMeaning(p.E).theme} — is the ground everything else is measured from. ${deep(p.E).guidance}`,
      `Your portrait ${fmt(p.A)} meets the world; your gift ${fmt(p.B)} equips it; your material task ${fmt(p.C)} grounds it; and your karmic task ${fmt(p.D)} keeps returning until its lesson — ${arcanaMeaning(p.D).theme} — is worked through rather than repeated. The karmic tail (${chart.karmicTail.map((n) => arcanaName(n)).join(" – ")}) is that lesson's itinerary: past pattern, present showing, future direction.`,
      `The purposes give the itinerary its seasons: ${arcanaName(chart.purposes.personal)} to about 40, ${arcanaName(chart.purposes.social)} through the middle decades, ${arcanaName(chart.purposes.spiritual)} and ${arcanaName(chart.purposes.planetary)} in the later years. The tradition's counsel is sequencing, not striving: each season's work done in its season.`,
      `For the current period — ${fmt(cell.value)}, ages ${cell.startAge}–${cell.endAge} — the guidance of its arcanum: ${deep(cell.value).guidance}`,
      `A closing word in the tradition's own spirit: this chart is a map of patterns, computed exactly from your birth date and reproducible by anyone from the same date. What it cannot do is live the life. The readings above are offered for reflection — the decisions, as always, are the reader's.`,
    ],
  });

  return sections;
}

/** Headings of the paid sections, in render order (shown in the locked state). */
export const MATRIX_PAID_HEADINGS: readonly string[] = [
  "Money — the channel read in full",
  "Relationship — the love line read in full",
  "Parents & Family Lines — the ancestral square read in full",
  "Health — the card read row by row (symbolism, not diagnosis)",
  "Year's Forecast — the age ring read in full",
  "Life Guidance — the chart gathered into one reading",
];
