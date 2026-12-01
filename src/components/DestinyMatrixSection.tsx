"use client";

/**
 * MATRIX OF DESTINY — report section 5.
 *
 * The full chart analysis for the visitor's own birth date: the
 * octagram diagram, every computed point, the health card, and the
 * free reading (Personal Qualities, Previous Life, Talents, Destiny
 * purposes). The deep reading (Money, Relationship, Parents & Family
 * Lines, Health readings, Year's Forecast, Life Guidance) is the paid
 * half: it is NOT computed or shipped here — it is fetched from
 * /api/destiny-matrix/paid, which serves it only after a server-side
 * ownership check (owner sign-in, or the Red Book purchase re-verified
 * with Stripe). Locked state below shows the section headings and the
 * way in — the same honest pattern as the Red Book's contents page.
 *
 * The system is MODERN (Natalia Ladini, 2006) and is labelled so.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  arcanaName,
  destinyMatrix,
  POINT_ORDER,
  POINT_ROLES,
  type DestinyMatrix,
} from "@/lib/destiny-matrix";
import {
  buildMatrixFreeSections,
  type MatrixSection,
} from "@/lib/destiny-matrix-reading";
import {
  hasRedBookEntitlement,
  loadRedBookSession,
  RED_BOOK_PRICE_CAD,
} from "@/lib/redbook";
import { loadSession } from "@/lib/accounts-client";

/** Paid section headings — public, as a contents list (kept in sync
 *  with destiny-matrix-paid.ts; the paid TEXT never ships here). */
const PAID_HEADINGS: readonly string[] = [
  "Money — the channel read in full",
  "Relationship — the love line read in full",
  "Parents & Family Lines — the ancestral square read in full",
  "Health — the card read row by row (symbolism, not diagnosis)",
  "Year's Forecast — the age ring read in full",
  "Life Guidance — the chart gathered into one reading",
];

const h3 = "mt-5 text-sm font-bold uppercase tracking-wider text-neutral-600";
const td = "py-1 pr-4 align-top";
const src = "mt-2 text-[11px] italic text-neutral-500";

/* ------------------------------------------------------------------ */
/* Diagram geometry                                                    */
/* ------------------------------------------------------------------ */

const CX = 130;
const CY = 130;
const RIM = 96;

function pos(deg: number, r: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

/** Rim points: label, angle (screen coords, clockwise from east), age. */
const RIM_LAYOUT: ReadonlyArray<{ key: string; deg: number; age: string }> = [
  { key: "C", deg: 0, age: "40" },
  { key: "H", deg: 45, age: "50" },
  { key: "D", deg: 90, age: "60" },
  { key: "I", deg: 135, age: "70" },
  { key: "A", deg: 180, age: "0" },
  { key: "F", deg: 225, age: "10" },
  { key: "B", deg: 270, age: "20" },
  { key: "G", deg: 315, age: "30" },
];

/** Axis ray points: label, angle, radius (outer X2, inner X1, nearest). */
const AXIS_LAYOUT: ReadonlyArray<{ key: string; deg: number; r: number }> = [
  { key: "O", deg: 180, r: 68 }, { key: "J", deg: 180, r: 42 }, { key: "S", deg: 180, r: 19 },
  { key: "P", deg: 270, r: 68 }, { key: "K", deg: 270, r: 42 }, { key: "T", deg: 270, r: 19 },
  { key: "Q", deg: 0, r: 68 }, { key: "L", deg: 0, r: 42 },
  { key: "N", deg: 90, r: 68 }, { key: "M", deg: 90, r: 42 },
  { key: "F2", deg: 225, r: 68 }, { key: "F1", deg: 225, r: 42 },
  { key: "G2", deg: 315, r: 68 }, { key: "G1", deg: 315, r: 42 },
  { key: "H2", deg: 45, r: 68 }, { key: "H1", deg: 45, r: 42 },
  { key: "I2", deg: 135, r: 68 }, { key: "I1", deg: 135, r: 42 },
];

function PointCircle({
  x,
  y,
  r,
  value,
  label,
  centre = false,
}: {
  x: number;
  y: number;
  r: number;
  value: number;
  label: string;
  centre?: boolean;
}) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={centre ? "#c9a227" : "#fffdf6"}
        stroke="#44403c"
        strokeWidth={centre ? 1.6 : 1}
      />
      <text x={x} y={y - 1} textAnchor="middle" fontSize={6.5} fill={centre ? "#292524" : "#78716c"}>
        {label}
      </text>
      <text
        x={x}
        y={y + r - 3.5}
        textAnchor="middle"
        fontSize={r >= 12 ? 10.5 : 9}
        fontWeight={700}
        fill="#1c1917"
      >
        {value}
      </text>
    </g>
  );
}

function MatrixDiagram({ chart }: { chart: DestinyMatrix }) {
  const p = chart.points;
  const rim = RIM_LAYOUT.map((item) => ({ ...item, ...pos(item.deg, RIM) }));
  const byKey = Object.fromEntries(rim.map((pt) => [pt.key, pt]));
  const diamond = ["A", "B", "C", "D"].map((k) => `${byKey[k].x},${byKey[k].y}`).join(" ");
  const square = ["F", "G", "H", "I"].map((k) => `${byKey[k].x},${byKey[k].y}`).join(" ");
  // Channel: L (money entry) and M (love readiness) at r=42 on the
  // east and south axes; hub R sits between them toward the centre.
  const Lp = pos(0, 42);
  const Mp = pos(90, 42);
  const Rp = { x: CX + 24, y: CY + 24 };
  const R2p = { x: (Lp.x + Rp.x) / 2, y: (Lp.y + Rp.y) / 2 };
  const R1p = { x: (Mp.x + Rp.x) / 2, y: (Mp.y + Rp.y) / 2 };

  return (
    <figure className="mx-auto mt-4 max-w-md">
      <svg viewBox="0 0 260 260" role="img" aria-label="Matrix of Destiny octagram diagram" className="w-full">
        <circle cx={CX} cy={CY} r={RIM + 7} fill="none" stroke="#d6d0bf" strokeWidth={1} />
        <polygon points={diamond} fill="none" stroke="#44403c" strokeWidth={1.1} />
        <polygon points={square} fill="none" stroke="#44403c" strokeWidth={1.1} />
        {/* axes */}
        <line x1={byKey.A.x} y1={byKey.A.y} x2={byKey.C.x} y2={byKey.C.y} stroke="#a8a29e" strokeWidth={0.7} />
        <line x1={byKey.B.x} y1={byKey.B.y} x2={byKey.D.x} y2={byKey.D.y} stroke="#a8a29e" strokeWidth={0.7} />
        <line x1={byKey.F.x} y1={byKey.F.y} x2={byKey.H.x} y2={byKey.H.y} stroke="#d6d0bf" strokeWidth={0.7} />
        <line x1={byKey.G.x} y1={byKey.G.y} x2={byKey.I.x} y2={byKey.I.y} stroke="#d6d0bf" strokeWidth={0.7} />
        {/* money & love channel */}
        <polyline points={`${Lp.x},${Lp.y} ${R2p.x},${R2p.y} ${Rp.x},${Rp.y}`} fill="none" stroke="#8a6a2f" strokeWidth={1.6} />
        <polyline points={`${Mp.x},${Mp.y} ${R1p.x},${R1p.y} ${Rp.x},${Rp.y}`} fill="none" stroke="#9d2c4a" strokeWidth={1.6} />
        <text x={R2p.x + 9} y={R2p.y - 3} fontSize={10} fill="#8a6a2f" fontWeight={700}>$</text>
        <text x={R1p.x - 4} y={R1p.y + 13} fontSize={10} fill="#9d2c4a" fontWeight={700}>♥</text>

        {AXIS_LAYOUT.map((item) => {
          const { x, y } = pos(item.deg, item.r);
          return (
            <PointCircle
              key={item.key}
              x={x}
              y={y}
              r={item.r >= 60 ? 9.5 : 8.5}
              value={p[item.key as keyof typeof p]}
              label={item.key}
            />
          );
        })}
        {/* channel points */}
        <PointCircle x={R2p.x} y={R2p.y} r={8} value={p.R2} label="R2" />
        <PointCircle x={R1p.x} y={R1p.y} r={8} value={p.R1} label="R1" />
        <PointCircle x={Rp.x} y={Rp.y} r={9} value={p.R} label="R" />
        {/* rim + ages */}
        {rim.map((pt) => {
          const agePos = pos(pt.deg, RIM + 16);
          return (
            <g key={pt.key}>
              <PointCircle x={pt.x} y={pt.y} r={12.5} value={p[pt.key as keyof typeof p]} label={pt.key} />
              <text x={agePos.x} y={agePos.y + 3} textAnchor="middle" fontSize={8} fill="#78716c">
                {pt.age} yrs
              </text>
            </g>
          );
        })}
        <PointCircle x={CX} y={CY} r={14.5} value={p.E} label="E" centre />
      </svg>
      <figcaption className="mt-1 text-center text-[11px] leading-relaxed text-neutral-500">
        The octagram: the straight square (A–B–C–D) and the ancestral square (F–G–H–I) around
        your centre E (gold). Rim numbers carry the age ring — 0 at A, then 10 years per point.
        The gold line is the money channel ($), the red line the love channel (♥); both end at
        the shared hub R. Letters match the points table below.
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function DestinyMatrixSection({
  dob,
  today,
  fullName,
  profileKey,
}: {
  dob: string;
  today: string;
  fullName: string;
  profileKey: string;
}) {
  const chart = useMemo(() => destinyMatrix(dob), [dob]);
  const freeSections = useMemo(
    () => (today ? buildMatrixFreeSections(chart, today) : []),
    [chart, today],
  );
  const [paidSections, setPaidSections] = useState<MatrixSection[] | null>(null);
  const [paidState, setPaidState] = useState<"checking" | "locked" | "open">("checking");

  useEffect(() => {
    let cancelled = false;
    async function attempt() {
      const session = loadSession();
      const entitledLocally = hasRedBookEntitlement(profileKey);
      if (!session && !entitledLocally) {
        setPaidState("locked");
        return;
      }
      try {
        const res = await fetch("/api/destiny-matrix/paid", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(session ? { Authorization: "Bearer " + session.accessToken } : {}),
          },
          body: JSON.stringify({
            dob,
            fullName,
            sessionId: loadRedBookSession(profileKey),
          }),
        });
        const data = (await res.json()) as {
          unlocked?: boolean;
          sections?: MatrixSection[];
        };
        if (!cancelled && res.ok && data.unlocked && Array.isArray(data.sections)) {
          setPaidSections(data.sections);
          setPaidState("open");
        } else if (!cancelled) {
          setPaidState("locked");
        }
      } catch {
        if (!cancelled) setPaidState("locked");
      }
    }
    void attempt();
    return () => {
      cancelled = true;
    };
  }, [dob, fullName, profileKey]);

  const p = chart.points;

  return (
    <div>
      <p className="mt-3 text-sm leading-relaxed">
        The Matrix of Destiny reads your birth <em>date</em> alone — no time, no place, no
        name — as a chart of 22 energies, the Major Arcana. It is a <strong>modern</strong>{" "}
        system, created by Natalia Ladini in 2006; it is presented here as exactly that, not
        as an ancient one. Every point below is computed from your date by one rule: sums are
        reduced to 1–22 by repeated digit sum (22 itself is never reduced), and the arithmetic
        is locked by published worked examples of the method.
      </p>

      <MatrixDiagram chart={chart} />

      {/* Lines at a glance */}
      <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
        {[
          ["Centre (E)", `${p.E} — ${arcanaName(p.E)}`],
          ["Sky line", `${chart.sky} — ${arcanaName(chart.sky)}`],
          ["Earth line", `${chart.earth} — ${arcanaName(chart.earth)}`],
          ["Father's line", `${chart.fatherLine} — ${arcanaName(chart.fatherLine)}`],
          ["Mother's line", `${chart.motherLine} — ${arcanaName(chart.motherLine)}`],
          ["Karmic tail", chart.karmicTail.join(" – ")],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between border-b border-neutral-200 py-1">
            <span className="text-neutral-600">{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>

      {/* Full points table */}
      <h3 className={h3}>Every point — value, arcanum, traditional role</h3>
      <table className="mt-2 w-full text-sm">
        <tbody>
          {POINT_ORDER.map((key) => (
            <tr key={key} className="border-b border-neutral-200">
              <td className={`${td} font-mono font-semibold`}>{key}</td>
              <td className={`${td} font-bold`}>{p[key as keyof typeof p]}</td>
              <td className={`${td} font-medium`}>{arcanaName(p[key as keyof typeof p])}</td>
              <td className={td}>{POINT_ROLES[key]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Health card */}
      <h3 className={h3}>Health card — the chakra table</h3>
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr className="border-b-2 border-neutral-400 text-left">
            <th className="py-1 pr-4">Chakra — theme</th>
            <th className="py-1 pr-4">Physics</th>
            <th className="py-1 pr-4">Energy</th>
            <th className="py-1 pr-4">Emotions</th>
          </tr>
        </thead>
        <tbody>
          {chart.healthCard.rows.map((row) => (
            <tr key={row.chakra} className="border-b border-neutral-200">
              <td className={`${td} font-medium`}>
                {row.chakra} <span className="text-neutral-500">— {row.theme}</span>
              </td>
              <td className={td}>{row.physics} · {arcanaName(row.physics)}</td>
              <td className={td}>{row.energy} · {arcanaName(row.energy)}</td>
              <td className={td}>{row.emotions} · {arcanaName(row.emotions)}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td className={`${td}`}>Result — common energy-zone</td>
            <td className={td}>{chart.healthCard.result.physics}</td>
            <td className={td}>{chart.healthCard.result.energy}</td>
            <td className={td}>{chart.healthCard.result.emotions}</td>
          </tr>
        </tbody>
      </table>
      <p className={src}>
        The card is the tradition&apos;s symbolic map — Physics from the earth axis, Energy
        from the sky axis, Emotions their sums. Symbolism, not diagnosis; the row-by-row
        reading is in the deep reading below.
      </p>

      {/* Free reading */}
      {freeSections.map((s) => (
        <div key={s.heading}>
          <h3 className={h3}>{s.heading}</h3>
          {s.lines.map((line, i) => (
            <p key={i} className="mt-1.5 text-sm leading-relaxed">{line}</p>
          ))}
        </div>
      ))}

      {/* Paid deep reading */}
      <h3 className={h3}>The deep reading — Money, Relationship, Family, Health, Forecast, Guidance</h3>
      {paidState === "open" && paidSections ? (
        <>
          <p className="mt-1 text-sm font-semibold text-neutral-700">
            ✓ Unlocked — the full deep reading for this profile is open below.
          </p>
          {paidSections.map((s) => (
            <div key={s.heading}>
              <h3 className={h3}>{s.heading}</h3>
              {s.lines.map((line, i) => (
                <p key={i} className="mt-1.5 text-sm leading-relaxed">{line}</p>
              ))}
            </div>
          ))}
        </>
      ) : (
        <div className="mt-2 border border-neutral-300 bg-[#fffdf6] px-4 py-3">
          <ul className="space-y-1.5">
            {PAID_HEADINGS.map((heading) => (
              <li key={heading} className="text-sm text-neutral-600">— {heading}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-neutral-700">
            🔒 These six sections are the deep half of the Matrix analysis. They are part of{" "}
            <Link href="/red-book" className="font-semibold underline underline-offset-2">
              The Red Book
            </Link>{" "}
            — CAD ${RED_BOOK_PRICE_CAD}, one payment, the same single purchase that opens the
            book; the owner sign-in opens them automatically. Their contents are listed
            honestly here, and the full chart above — diagram, every point, health card and
            the four sections above — is yours free, now.
          </p>
          {paidState === "checking" && (
            <p className="mt-1 text-xs text-neutral-500">Checking your unlock…</p>
          )}
        </div>
      )}

      <p className={src}>
        Method: Matrix of Destiny, Natalia Ladini (2006) — MODERN system. Calculation:
        digit-sum reduction to 1–22, canonical Ladini-school formulas, verified against
        published worked examples and a live reference calculator&apos;s output for the
        golden profile. Interpretations are the tradition&apos;s, written for this site —
        associations for reflection, not predictions, and not medical or financial advice.
      </p>
    </div>
  );
}
