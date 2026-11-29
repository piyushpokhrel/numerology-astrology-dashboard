"use client";

/**
 * "Your correspondences" (milestone 14) — the general metaphysics
 * table from the Science page, applied to the signed-in or guest
 * visitor's OWN saved profile.
 *
 * Everything rendered here comes from personalCorrespondences()
 * (src/lib/personal-correspondences.ts), which joins the profile's
 * computed Western/Vedic charts and core numbers to the classical /
 * modern correspondence table. No sample person is ever shown: the
 * parent page renders this only when a profile exists, and shows a
 * create-your-profile prompt instead when none does.
 *
 * Tone playback is a real WebAudio oscillator at the exact Cousto
 * Cosmic Octave frequency for the planet — labelled everywhere as
 * hearing the MODERN Cousto tone, never as a planet's actual sound
 * (planets make no audible sound in space; the tone is the audible
 * octave of an orbital period, a modern convention).
 */

import { useMemo, useRef, useState } from "react";
import { Badge, Card } from "./ui";
import {
  personalCorrespondences,
  type KeyPlanet,
  type PersonalPlacement,
} from "@/lib/personal-correspondences";
import type { Correspondence } from "@/lib/metaphysics";
import { formatInSign, type ChartInput } from "@/lib/western";
import type { Profile } from "@/lib/profile";

/* ------------------------------------------------------------------ */
/* Tone playback — one tone at a time across every button on the page  */
/* ------------------------------------------------------------------ */

let activeTone: { ctx: AudioContext; osc: OscillatorNode } | null = null;

function stopActiveTone() {
  if (!activeTone) return;
  try {
    activeTone.osc.stop();
  } catch {
    /* already stopped */
  }
  activeTone = null;
}

export function ToneButton({ hz, note, planet }: { hz: number; note: string; planet: string }) {
  const [state, setState] = useState<"idle" | "playing" | "unsupported">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function play() {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      setState("unsupported");
      return;
    }
    stopActiveTone();
    const ctx = new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(hz, t);
    // Gentle envelope: fade in, hold, fade out over ~2 seconds total.
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.15, t + 0.1);
    gain.gain.setValueAtTime(0.15, t + 1.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 2.05);
    activeTone = { ctx, osc };
    setState("playing");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2100);
    osc.onended = () => {
      if (activeTone?.osc === osc) activeTone = null;
      void ctx.close().catch(() => undefined);
    };
  }

  if (state === "unsupported") {
    return <span className="text-xs text-fog">Audio not supported in this browser</span>;
  }
  return (
    <button
      type="button"
      onClick={play}
      aria-label={`Hear the modern Cousto tone for ${planet}: ${hz} hertz, approximately ${note}, for two seconds`}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-night px-2.5 py-1 text-xs text-mist transition-colors hover:border-gold/60 hover:text-gold-2"
    >
      {state === "playing" ? "♪ Playing…" : `▶ Hear ${hz} Hz`}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Small render helpers                                                */
/* ------------------------------------------------------------------ */

const ROLE_LABELS: Record<KeyPlanet["roles"][number], string> = {
  sun: "Your Sun",
  moon: "Your Moon",
  "chart-ruler": "Chart ruler",
  "nakshatra-lord": "Nakshatra lord",
  "mahadasha-lord": "Mahadasha lord now",
  "antardasha-lord": "Antardasha lord now",
};

function CorrFacts({ c }: { c: Correspondence }) {
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-4">
      <div>
        <dt className="uppercase tracking-wider text-fog">Number · MODERN</dt>
        <dd className="mt-0.5 text-sm text-moon">{c.number ?? "— (none)"}</dd>
      </div>
      <div>
        <dt className="uppercase tracking-wider text-fog">Metal · TRADITIONAL</dt>
        <dd className="mt-0.5 text-sm text-moon">{c.metal ?? "— (none in the classical table)"}</dd>
      </div>
      <div>
        <dt className="uppercase tracking-wider text-fog">Weekday · TRADITIONAL</dt>
        <dd className="mt-0.5 text-sm text-moon">{c.weekday ?? "— (none)"}</dd>
      </div>
      <div>
        <dt className="uppercase tracking-wider text-fog">Cousto tone · MODERN</dt>
        <dd className="mt-0.5 text-sm text-moon">
          {c.toneHz > 0 ? `${c.toneHz} Hz ≈ ${c.toneNote}` : "— (no tone)"}
        </dd>
      </div>
    </dl>
  );
}

function placementLine(p: PersonalPlacement): string {
  return `${formatInSign(p.longitude)} · house ${p.house}`;
}

function KeyPlanetCard({ kp }: { kp: KeyPlanet }) {
  return (
    <div className="rounded-xl border border-line bg-panel-2/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-moon">{kp.planet}</h3>
        <div className="flex flex-wrap gap-1.5">
          {kp.roles.map((r) => (
            <Badge key={r} tone="gold">{ROLE_LABELS[r]}</Badge>
          ))}
        </div>
      </div>
      <div className="mt-2 space-y-1.5">
        {kp.reasons.map((reason) => (
          <p key={reason.slice(0, 32)} className="text-sm leading-relaxed text-mist">{reason}</p>
        ))}
      </div>
      <p className="mt-2 text-sm text-moon">
        {kp.placement
          ? <>Your placement: <span className="text-gold-2">{placementLine(kp.placement)}</span> (Western, tropical)</>
          : kp.nodePlacement
            ? <>Mean node placement (Vedic, sidereal): <span className="text-gold-2">{kp.nodePlacement.sign}, house {kp.nodePlacement.house}</span> from your Lagna — {kp.planet} is a lunar node, so it has no body placement in the Western table.</>
            : null}
      </p>
      <div className="mt-3 border-t border-line pt-3">
        <CorrFacts c={kp.correspondence} />
      </div>
      {kp.correspondence.toneHz > 0 && (
        <div className="mt-3">
          <ToneButton hz={kp.correspondence.toneHz} note={kp.correspondence.toneNote} planet={kp.planet} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The section                                                         */
/* ------------------------------------------------------------------ */

export function PersonalCorrespondencesSection({
  profile,
  today,
  input,
}: {
  profile: Profile;
  today: string;
  input: ChartInput;
}) {
  const result = useMemo(
    () => personalCorrespondences(profile, today, input),
    [profile, today, input],
  );

  return (
    <Card
      title="Your correspondences — the general table, applied to your chart"
      subtitle={`PERSONAL · computed from ${profile.fullName}'s saved profile for ${today} · Ascendant ${result.ascendantSign} (Western) · Lagna ${result.lagnaSign} (Vedic) · no account needed — guest and signed-in profiles alike`}
    >
      <div className="space-y-6">
        <p className="text-sm leading-relaxed text-mist">
          The table above is general — the same for everyone. This section is not: every line below
          joins that table to <span className="text-moon">your</span> chart, <span className="text-moon">your</span> numbers
          and <span className="text-moon">your</span> current periods. Metals and weekdays are labelled
          TRADITIONAL, numbers and tones MODERN — correspondences from classical and modern tables,
          never physics. The tone buttons play the modern Cousto tone (the audible octave of the
          planet&apos;s orbital period) on a WebAudio oscillator — that is hearing Cousto&apos;s
          convention, not a sound any planet actually makes.
        </p>

        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-moon">
            Your key planets — and why each one is key for you
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {result.keyPlanets.map((kp) => (
              <KeyPlanetCard key={kp.planet} kp={kp} />
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-moon">
            Your full planet table — your placement, its correspondence
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-fog">
                  <th className="py-2 pr-3 font-medium">Planet</th>
                  <th className="py-2 pr-3 font-medium">Your placement (Western)</th>
                  <th className="py-2 pr-3 font-medium">House</th>
                  <th className="py-2 pr-3 font-medium">Number</th>
                  <th className="py-2 pr-3 font-medium">Metal</th>
                  <th className="py-2 pr-3 font-medium">Weekday</th>
                  <th className="py-2 font-medium">Cousto tone (MODERN)</th>
                </tr>
              </thead>
              <tbody>
                {result.placements.map((p) => (
                  <tr key={p.planet} className="border-t border-line">
                    <td className="py-2 pr-3 font-medium text-moon">{p.planet}</td>
                    <td className="py-2 pr-3 text-mist">{formatInSign(p.longitude)}</td>
                    <td className="py-2 pr-3 text-mist">{p.house}</td>
                    <td className="py-2 pr-3 text-mist">
                      {p.correspondence.number ?? "— (no classical number)"}
                    </td>
                    <td className="py-2 pr-3 text-mist">
                      {p.correspondence.metal ?? "— (outer planet; the classical table predates its discovery)"}
                    </td>
                    <td className="py-2 pr-3 text-mist">{p.correspondence.weekday ?? "—"}</td>
                    <td className="py-2 text-mist">
                      <span className="mr-2">{p.correspondence.toneHz} Hz ≈ {p.correspondence.toneNote}</span>
                      <ToneButton hz={p.correspondence.toneHz} note={p.correspondence.toneNote} planet={p.planet} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-moon">
            Your numbers, linked to planets — only where the Mulank table actually links them
          </h3>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {result.numberLinks.map((l) => (
              <li key={l.label} className="px-4 py-3">
                <p className="text-sm text-mist">
                  <span className="font-medium text-moon">{l.label}: {l.value}</span>
                  {l.root !== l.value && <span className="text-fog"> (root {l.root})</span>}
                  {" → "}
                  {l.planet ? (
                    <span className="text-gold-2">{l.planet}</span>
                  ) : (
                    <span className="text-fog">no planet link</span>
                  )}
                  {l.correspondence && l.correspondence.number !== null && (
                    <span className="text-fog">
                      {" "}· number {l.correspondence.number}
                      {l.correspondence.metal ? ` · ${l.correspondence.metal}` : " · no classical metal"}
                      {l.correspondence.weekday ? ` · ${l.correspondence.weekday}` : " · no classical weekday"}
                    </span>
                  )}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-fog">{l.note}</p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold tracking-wide text-moon">
            Where your chart and your numbers converge
          </h3>
          {result.convergences.length === 0 ? (
            <p className="text-sm leading-relaxed text-mist">
              No convergences on {today}: none of your key planets carries the same Mulank number as
              one of your core numbers. That is reported as-is — a convergence is only shown when the
              computed numbers actually match.
            </p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {result.convergences.map((c) => (
                <div key={c.planet} className="rounded-xl border border-gold/30 bg-gold/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-moon">{c.planet} · number {c.number}</h4>
                    <Badge tone="gold">{c.routes.length} routes</Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.routes.map((r) => (
                      <Badge key={r} tone="mist">{r}</Badge>
                    ))}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{c.text}</p>
                  <div className="mt-3 border-t border-line pt-3">
                    <CorrFacts c={c.correspondence} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-fog">{result.source}</p>
      </div>
    </Card>
  );
}
