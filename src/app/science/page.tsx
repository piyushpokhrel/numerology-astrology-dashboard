"use client";

import { useMemo } from "react";
import { useProfile } from "@/components/ProfileProvider";
import { ChartWorkbench } from "@/components/ChartWorkbench";
import { PersonalCorrespondencesSection } from "@/components/PersonalCorrespondences";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/ui";
import {
  formatLightTime,
  planetChanges,
  SCIENCE_HONESTY_PANEL,
} from "@/lib/science";
import {
  allCorrespondences,
  CORRESPONDENCE_SOURCE,
  type Correspondence,
} from "@/lib/metaphysics";
import { coreProfile, personalYear } from "@/lib/numerology";
import { chineseProfile, yearOutlook, zodiacYearForDate } from "@/lib/chinese";
import { dashaAt, vedicChart } from "@/lib/vedic";
import type { ChartInput } from "@/lib/western";
import { formatLongDate, type Profile } from "@/lib/profile";

export default function SciencePage() {
  const { profile, loaded, today } = useProfile();

  if (!loaded) return <p className="text-sm text-mist">Loading…</p>;

  if (!profile) {
    // No profile yet: the GENERAL tables are the same for everyone, so
    // they are shown as-is — and the personal section below them is an
    // honest prompt, never a sample person dressed up as the visitor.
    return (
      <div>
        <PageHeader
          title="Science — measured positions, distances, motion"
          blurb="What astronomy actually measures — and, separately and clearly labelled, what tradition makes of it. The general correspondence table below is the same for everyone; create a profile and it is applied to your own chart."
          action={<Badge tone="gold">SCIENCE · measured</Badge>}
        />
        <div className="grid gap-4">
          <MetaphysicsTableCard correspondences={allCorrespondences()} />
          <AccuracyMethodCard />
          <Card
            title="Your correspondences — the general table, applied to your chart"
            subtitle="PERSONAL · computed from your saved profile — guest profiles work, no account needed"
          >
            <div className="py-4 text-center">
              <div className="mb-3 text-4xl text-gold">✦</div>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-mist">
                Create your profile to see this applied to your chart — your key planets
                (your Sun, Moon, chart ruler, nakshatra lord and current dasha lords) with
                their numbers, metals, weekdays and Cousto tones, your numbers linked to
                planets, and the places where your chart and your numbers converge.
              </p>
              <div className="mt-5">
                <ButtonLink href="/profile">Create your profile</ButtonLink>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Science — measured positions, distances, motion"
        blurb={`${profile.fullName} · what astronomy actually measures at your birth instant and today — and, separately and clearly labelled, what tradition makes of it.`}
        action={<Badge tone="gold">SCIENCE · measured</Badge>}
      />
      <ChartWorkbench>
        {(input) => (
          <ScienceResults key={input.utc.toISOString()} input={input} today={today} profile={profile} />
        )}
      </ChartWorkbench>
    </div>
  );
}

/**
 * How accuracy is checked here (milestone 15) — the published method.
 * Every line is a verifiable fact about the code and its test suite;
 * no comparative or superlative claims. The test count is the real
 * suite total (132 at milestone 15) — update it when the suite grows.
 */
function AccuracyMethodCard() {
  return (
    <Card
      title="How accuracy is checked here"
      subtitle="The method, published — every statement below can be checked"
    >
      <div className="space-y-2 text-sm leading-relaxed text-mist">
        <p>
          <span className="text-moon">Positions:</span> planetary positions are computed with
          astronomy-engine, an open-source astronomy library — geocentric apparent longitudes on
          the true ecliptic of date, the convention published ephemerides use.
        </p>
        <p>
          <span className="text-moon">Vedic:</span> sidereal positions subtract the Lahiri
          (Chitrapaksha) ayanamsa from those same longitudes — 23.857° at 2000-01-01, increasing
          50.28 arc-seconds per year. The exact ayanamsa used for a chart is printed on its report.
        </p>
        <p>
          <span className="text-moon">Numerology &amp; Chinese:</span> pure arithmetic on the name
          and birth date — no ephemeris is involved, and the working is shown in full on their pages.
        </p>
        <p>
          <span className="text-moon">Golden tests:</span> the engines are locked by an automated
          test suite of 132 tests. Its golden cases compare the engines against published sources —
          astro-seek&apos;s ephemeris tables, Astro-Databank reference charts published by
          astrotheme, and a published Lahiri sidereal ephemeris (Rajvidya). Sun, Moon, planets and
          angles must agree within 0.05° of the published values or the test fails.
        </p>
        <p>
          <span className="text-moon">Consistency:</span> the engines are deterministic functions
          of the birth details — the same details always produce the same chart and the same
          numbers, on every page and in the chat. Chat answers are computed by these same engines
          through fixed calculator tools, so asking the same question twice returns the same
          calculated facts.
        </p>
      </div>
    </Card>
  );
}

/** The GENERAL metaphysics table — identical for every visitor. */
function MetaphysicsTableCard({ correspondences }: { correspondences: Correspondence[] }) {
  return (
    <Card
      title="Metaphysics — traditional correspondences"
      subtitle="Labelled METAPHYSICS/TRADITIONAL — correspondences from classical and modern tables, never physics"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-fog">
              <th className="py-2 pr-3 font-medium">Planet</th>
              <th className="py-2 pr-3 font-medium">Number</th>
              <th className="py-2 pr-3 font-medium">Metal</th>
              <th className="py-2 pr-3 font-medium">Weekday</th>
              <th className="py-2 font-medium">Cosmic Octave tone (Cousto, MODERN)</th>
            </tr>
          </thead>
          <tbody>
            {correspondences.map((c) => (
              <tr key={c.planet} className="border-t border-line">
                <td className="py-2 pr-3 font-medium text-moon">{c.planet}</td>
                <td className="py-2 pr-3 text-mist">{c.number ?? "— (no classical number)"}</td>
                <td className="py-2 pr-3 text-mist">{c.metal ?? "— (outer planet; the classical table predates its discovery)"}</td>
                <td className="py-2 pr-3 text-mist">{c.weekday ?? "—"}</td>
                <td className="py-2 text-mist">{c.toneHz} Hz ≈ {c.toneNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-fog">{CORRESPONDENCE_SOURCE}</p>
    </Card>
  );
}

function fmtKm(km: number): string {
  return `${Math.round(km).toLocaleString("en-US")} km`;
}

function ScienceResults({ input, today, profile }: { input: ChartInput; today: string; profile: Profile }) {
  const dob = profile.dob;
  const now = useMemo(() => new Date(), []);
  const changes = useMemo(() => planetChanges(input.utc, now), [input, now]);
  const correspondences = useMemo(() => allCorrespondences(), []);
  const tradition = useMemo(() => {
    if (!today) return null;
    const core = coreProfile("—", dob, today); // name unused for cycles
    const birthYear = Number(dob.slice(0, 4));
    const pyAtBirth = personalYear(dob, `${birthYear}-06-01`);
    const vedic = vedicChart(input);
    const dashaBirth = dashaAt(vedic.dashas, input.utc);
    const dashaNow = dashaAt(vedic.dashas, new Date(`${today}T12:00:00`));
    const cp = chineseProfile(dob);
    const relationNow = yearOutlook(cp, zodiacYearForDate(today)).relation;
    return { core, pyAtBirth, dashaBirth, dashaNow, relationNow, cp };
  }, [input, today, dob]);

  return (
    <div className="grid gap-4">
      <Card title="The honesty panel — this product's trust signature" subtitle="Read this first. It never changes.">
        <div className="space-y-2">
          {SCIENCE_HONESTY_PANEL.map((line) => (
            <p key={line.slice(0, 24)} className="text-sm leading-relaxed text-mist">{line}</p>
          ))}
        </div>
      </Card>

      <Card
        title="Measured: birth instant vs today"
        subtitle={`Birth instant (UTC): ${input.utc.toISOString()} · Today: ${now.toISOString().slice(0, 10)} · distances from geocentric vectors (astronomy-engine), light time = distance ÷ c`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-fog">
                <th className="py-2 pr-3 font-medium">Body</th>
                <th className="py-2 pr-3 font-medium">Distance at birth</th>
                <th className="py-2 pr-3 font-medium">Distance today</th>
                <th className="py-2 pr-3 font-medium">Change</th>
                <th className="py-2 pr-3 font-medium">Light time at birth</th>
                <th className="py-2 pr-3 font-medium">Speed today</th>
                <th className="py-2 font-medium">Orbits since birth</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c) => (
                <tr key={c.name} className="border-t border-line">
                  <td className="py-2 pr-3 font-medium text-moon">{c.name}</td>
                  <td className="py-2 pr-3 text-mist">{c.atBirth.distanceAU.toFixed(4)} AU<br /><span className="text-xs text-fog">{fmtKm(c.atBirth.distanceKm)}</span></td>
                  <td className="py-2 pr-3 text-mist">{c.today.distanceAU.toFixed(4)} AU<br /><span className="text-xs text-fog">{fmtKm(c.today.distanceKm)}</span></td>
                  <td className="py-2 pr-3 text-mist">{c.distanceDeltaKm >= 0 ? "+" : "−"}{fmtKm(Math.abs(c.distanceDeltaKm))}</td>
                  <td className="py-2 pr-3 text-mist">{formatLightTime(c.atBirth.lightSeconds)}</td>
                  <td className="py-2 pr-3 text-mist">{c.today.speedDegPerDay.toFixed(3)}°/day{c.today.retrograde ? " (retrograde)" : ""}</td>
                  <td className="py-2 text-mist">{c.orbitsCompleted} full · {c.degreesTravelled.toFixed(0)}° travelled</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-fog">
          Longitude at birth vs today is in each body&apos;s full state on the report; speeds are finite differences
          of geocentric longitude over one day — apparent motion as seen from Earth, which is why inner planets
          periodically run retrograde. Orbital periods: published sidereal values (NASA/JPL fact sheets).
        </p>
      </Card>

      <MetaphysicsTableCard correspondences={correspondences} />

      <AccuracyMethodCard />

      {today && (
        <PersonalCorrespondencesSection profile={profile} today={today} input={input} />
      )}

      {tradition && (
        <Card
          title="“Change in energy” — expressed only as the traditions express it"
          subtitle="Computed cycle-phase changes since your birth. TRADITION labels on every line — these are the traditions' own clocks, not physical energies"
        >
          <div className="space-y-2 text-sm leading-relaxed text-mist">
            <p>
              <span className="text-moon">Numerology clock:</span> your Personal Year in your birth year was{" "}
              {tradition.pyAtBirth}; today ({today ? formatLongDate(today) : ""}) it is {tradition.core.personalYear}.
              The 9-year cycle has turned {Math.max(0, Number(today.slice(0, 4)) - Number(dob.slice(0, 4)))} times since birth —
              the phase changed; that is the whole claim, and it is arithmetic.
            </p>
            <p>
              <span className="text-moon">Vedic clock:</span> you were born inside the{" "}
              {tradition.dashaBirth ? `${tradition.dashaBirth.lord} Mahadasha` : "—"}; today you are in the{" "}
              {tradition.dashaNow ? `${tradition.dashaNow.lord} Mahadasha` : "—"}
              {tradition.dashaBirth && tradition.dashaNow && tradition.dashaBirth.lord !== tradition.dashaNow.lord
                ? ` — the period lord changed on ${tradition.dashaNow.startISO.slice(0, 10)}, a real date in your computed timeline.`
                : "."}
            </p>
            <p>
              <span className="text-moon">Chinese clock:</span> your sign is {tradition.cp.element} {tradition.cp.animal};
              the current year stands in {tradition.relationNow} relation to it. Year relations turn with each
              Lunar New Year — again, a calendar fact inside a traditional frame.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
