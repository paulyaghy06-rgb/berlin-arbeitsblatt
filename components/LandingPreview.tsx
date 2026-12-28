"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Check } from "lucide-react";

type DemoLevel = "basis" | "standard" | "experte";

const DEMO_DATA: Record<
  DemoLevel,
  {
    badge: string;
    titel: string;
    text: string;
    aufgaben: { nr: number; afb: string; text: string; lines: number; solution: string }[];
  }
> = {
  basis: {
    badge: "Basis",
    titel: "Der Mauerbau in Berlin (13. August 1961)",
    text: "Nach dem Zweiten Weltkrieg war Deutschland in zwei Staaten geteilt: die Bundesrepublik Deutschland (BRD) im Westen und die Deutsche Demokratische Republik (DDR) im Osten. Viele Menschen verließen die DDR über Berlin in den Westen. Am 13. August 1961 ließ die Regierung der DDR die Grenze durch Berlin abriegeln und eine Mauer bauen.",
    aufgaben: [
      {
        nr: 1,
        afb: "AFB I",
        text: "Nenne das Datum des Mauerbaus und die beiden deutschen Staaten.",
        lines: 2,
        solution:
          "Datum: 13. August 1961. Staaten: Bundesrepublik Deutschland (BRD) und Deutsche Demokratische Republik (DDR).",
      },
      {
        nr: 2,
        afb: "AFB II",
        text: "Erkläre in zwei Sätzen, warum die Regierung der DDR die Mauer bauen ließ.",
        lines: 2,
        solution:
          "Immer mehr Bürgerinnen und Bürger verließen die DDR über West-Berlin. Die DDR wollte diese Abwanderung stoppen.",
      },
    ],
  },
  standard: {
    badge: "Standard",
    titel: "Die Teilung Berlins und der Mauerbau 1961",
    text: "Bis zum Sommer 1961 flohen über 2,6 Millionen Menschen aus der DDR in die Bundesrepublik, häufig über die noch offene Sektorengrenze in Berlin. Neben politischen Gründen spielten bessere wirtschaftliche Perspektiven im Westen eine zentrale Rolle. Mit der Abriegelung West-Berlins am 13. August 1961 zementierte die SED-Führung die Teilung Deutschlands für fast drei Jahrzehnte.",
    aufgaben: [
      {
        nr: 1,
        afb: "AFB I",
        text: "Beschreibe die Fluchtbewegung aus der DDR bis zum Sommer 1961.",
        lines: 2,
        solution:
          "Über 2,6 Millionen Menschen verließen die DDR in Richtung Bundesrepublik, meist über die offene Sektorengrenze in Berlin.",
      },
      {
        nr: 2,
        afb: "AFB III",
        text: "Beurteile die Folgen des Mauerbaus für den Alltag der Berliner Bevölkerung.",
        lines: 3,
        solution:
          "Familien und Freundeskreise wurden abrupt getrennt; Arbeitswege zwischen Ost- und West-Berlin wurden unmöglich.",
      },
    ],
  },
  experte: {
    badge: "Experte",
    titel: "Systemkonkurrenz im Kalten Krieg: Der 13. August 1961",
    text: "Die Massenabwanderung gut ausgebildeter Fachkräfte („Abstimmung mit den Füßen“) bedrohte die wirtschaftliche und politische Stabilität der DDR existenziell. Mit Rückendeckung der Sowjetunion schloss die SED-Führung am 13. August 1961 das letzte Schlupfloch im Eisernen Vorhang: ein Eingeständnis systemischer Schwäche, das den Status quo in Europa jedoch vorübergehend stabilisierte.",
    aufgaben: [
      {
        nr: 1,
        afb: "AFB II",
        text: "Analysiere den Begriff „Abstimmung mit den Füßen“ im historischen Kontext der DDR.",
        lines: 2,
        solution:
          "Die massenhafte Ausreise von Fachkräften drückte ohne freie Wahlen die Ablehnung des SED-Systems aus.",
      },
      {
        nr: 2,
        afb: "AFB III",
        text: "Diskutiere, inwiefern der Mauerbau sowohl ein Zeichen der Schwäche als auch der Stabilisierung war.",
        lines: 3,
        solution:
          "Schwäche, da die DDR ihre Bürger nur mit Gewalt halten konnte; Stabilisierung, da die Abwanderung gestoppt wurde.",
      },
    ],
  },
};

export default function LandingPreview() {
  const [level, setLevel] = useState<DemoLevel>("standard");
  const [showSolution, setShowSolution] = useState(false);

  const current = DEMO_DATA[level];

  return (
    <div id="beispiel" className="scroll-mt-24 max-w-4xl mx-auto text-left">
      {/* SKANDINAVISCHE STUDIO-BÜHNE */}
      <div className="rounded-3xl bg-[#EFECE4] border border-[#E5E0D5] p-3 sm:p-5 shadow-[0_24px_60px_-28px_rgba(20,26,29,0.16)]">
        {/* LEISTE ÜBER DEM BLATT */}
        <div className="mb-3.5 px-1 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#556066]">
            <span className="w-2 h-2 rounded-full bg-[#C68B2C]" />
            <span>Interaktive DIN-A4-Vorschau · Niveau direkt umschalten</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl bg-white/80 border border-[#E5E0D5] p-0.5">
              {(["basis", "standard", "experte"] as DemoLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
                    level === lvl
                      ? "bg-[#0F4C5C] text-white shadow-2xs"
                      : "text-[#556066] hover:text-[#141A1D]"
                  }`}
                >
                  {lvl === "basis" ? "Basis" : lvl === "standard" ? "Standard" : "Experte"}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowSolution(!showSolution)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                showSolution
                  ? "bg-[#E8F2F4] text-[#0F4C5C] border-[#C3DCE2]"
                  : "bg-white text-[#141A1D] border-[#E5E0D5] hover:border-[#0F4C5C]/40"
              }`}
            >
              {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSolution ? "Lösung ausblenden" : "Musterlösung"}</span>
            </button>
          </div>
        </div>

        {/* DIN-A4-BLATT */}
        <div className="bg-white rounded-2xl border border-[#E5E0D5] p-6 sm:p-10 shadow-sm">
          <div className="border-b-2 border-[#0F4C5C] pb-3.5 mb-6 flex flex-wrap justify-between items-center gap-2 text-xs text-[#556066]">
            <div className="flex items-center gap-2">
              <span className="bg-[#E8F2F4] text-[#0F4C5C] font-semibold px-2.5 py-0.5 rounded-md">
                Geschichte · Klasse 10
              </span>
              <span className="bg-[#F7F5F0] text-[#141A1D] border border-[#E5E0D5] font-medium px-2.5 py-0.5 rounded-md">
                Niveau: {current.badge}
              </span>
            </div>
            <span className="text-[11px] text-[#788388]">
              Name: ______________________ · Datum: ____________
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141A1D] mb-4">
            {current.titel}
          </h3>

          <div className="bg-[#F7F5F0] border-l-[3px] border-[#0F4C5C] px-4 py-3.5 rounded-r-xl text-sm text-[#2C3539] leading-relaxed mb-6">
            {current.text}
          </div>

          <div className="space-y-5">
            {current.aufgaben.map((a) => (
              <div key={a.nr}>
                <div className="flex items-start justify-between gap-3 text-sm text-[#141A1D]">
                  <p className="leading-relaxed">
                    <strong className="mr-1.5 font-semibold">{a.nr}.</strong>
                    {a.text}
                  </p>
                  <span className="text-[11px] font-mono text-[#788388] shrink-0 pt-0.5">
                    [{a.afb}]
                  </span>
                </div>

                <div className="mt-2.5 space-y-4">
                  {Array.from({ length: a.lines }).map((_, idx) => (
                    <div key={idx} className="border-b border-[#D8D3C8] h-3.5" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {showSolution && (
            <div className="mt-8 pt-5 border-t border-dashed border-[#C3DCE2]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] mb-3">
                <Check className="w-4 h-4" />
                Erwartungshorizont & Musterlösung (Lehrerkopie)
              </div>
              <div className="space-y-2 text-xs text-[#2C3539]">
                {current.aufgaben.map((a) => (
                  <div
                    key={a.nr}
                    className="bg-[#F7F5F0] border border-[#E5E0D5] p-3 rounded-xl leading-relaxed"
                  >
                    <strong className="text-[#141A1D]">Aufgabe {a.nr}: </strong>
                    {a.solution}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
