"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Check, Pencil } from "lucide-react";

type DemoMode = "geschichte" | "mathe" | "partner";
type DemoLevel = "basis" | "standard" | "experte";

const HISTORY_DATA: Record<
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

const PARTNER_DATA: Record<
  "A" | "B",
  {
    subtitle: string;
    titel: string;
    ablauf: string;
    text: string;
    aufgaben: { nr: number; text: string; lines: number; solution: string }[];
  }
> = {
  A: {
    subtitle: "Partner A · Teil 1: Paris",
    titel: "La vie à Paris et à Lyon",
    ablauf: "Deckt eure Blätter ab. Lies deinen Text zuerst allein und beantworte dann gemeinsam die Fragen mit Partner B.",
    text: "Paris ist die Hauptstadt von Frankreich und hat über zwei Millionen Einwohner. Durch die Stadt fließt die Seine. Besonders bekannt sind der Eiffelturm und das große Kunstmuseum Louvre. Viele Menschen fahren jeden Tag mit der Métro zur Arbeit.",
    aufgaben: [
      {
        nr: 1,
        text: "Notiere zwei wichtige Fakten aus deinem Text über Paris.",
        lines: 2,
        solution: "Hauptstadt Frankreichs (> 2 Mio. Einwohner), Seine, Eiffelturm, Louvre, Métro.",
      },
      {
        nr: 2,
        text: "Frage Partner B: Welche zwei Flüsse fließen durch Lyon und wofür ist die Stadt berühmt?",
        lines: 2,
        solution: "Rhône und Saône; Lyon ist bekannt für seine Küche (Gastronomie) und die Altstadt.",
      },
    ],
  },
  B: {
    subtitle: "Partner B · Teil 2: Lyon",
    titel: "La vie à Paris et à Lyon",
    ablauf: "Deckt eure Blätter ab. Lies deinen Text zuerst allein und tausche deine Informationen anschließend mit Partner A aus.",
    text: "Lyon liegt im Südosten Frankreichs und ist die drittgrößte Stadt des Landes. Durch Lyon fließen zwei große Flüsse: die Rhône und die Saône. Die Stadt ist besonders berühmt für ihre hervorragende Küche und ihre historische Altstadt.",
    aufgaben: [
      {
        nr: 1,
        text: "Notiere zwei wichtige Fakten aus deinem Text über Lyon.",
        lines: 2,
        solution: "Drittgrößte Stadt Frankreichs, Flüsse Rhône und Saône, berühmte Küche & Altstadt.",
      },
      {
        nr: 2,
        text: "Frage Partner A: Wie heißt der Fluss in Paris und welches Verkehrsmittel nutzen dort viele Menschen?",
        lines: 2,
        solution: "Der Fluss heißt Seine; viele Menschen fahren mit der Métro.",
      },
    ],
  },
};

export default function LandingPreview() {
  const [mode, setMode] = useState<DemoMode>("geschichte");
  const [level, setLevel] = useState<DemoLevel>("standard");
  const [partnerSide, setPartnerSide] = useState<"A" | "B">("A");
  const [showSolution, setShowSolution] = useState(false);

  const history = HISTORY_DATA[level];
  const partner = PARTNER_DATA[partnerSide];

  return (
    <div id="beispiel" className="scroll-mt-24 max-w-4xl mx-auto text-left">
      {/* SKANDINAVISCHE STUDIO-BÜHNE */}
      <div className="rounded-3xl bg-[#EFECE4] border border-[#E5E0D5] p-3 sm:p-5 shadow-[0_24px_60px_-28px_rgba(20,26,29,0.16)]">
        {/* FACH- / FORMAT-TABS + STEUERUNG */}
        <div className="mb-3.5 px-1 flex flex-wrap items-center justify-between gap-2.5">
          {/* Links: 3 echte Beispiele */}
          <div className="inline-flex items-center rounded-xl bg-white/80 border border-[#E5E0D5] p-0.5 flex-wrap">
            {(
              [
                { id: "geschichte", label: "Geschichte · Blatt" },
                { id: "mathe", label: "Mathe · Karo" },
                { id: "partner", label: "Partnerarbeit · A & B" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-preview-mode={tab.id}
                onClick={() => setMode(tab.id)}
                className={`px-3 py-1.5 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
                  mode === tab.id
                    ? "bg-[#0F4C5C] text-white shadow-2xs"
                    : "text-[#556066] hover:text-[#141A1D]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Rechts: Kontext-Umschalter + Musterlösung */}
          <div className="flex flex-wrap items-center gap-2">
            {mode === "geschichte" && (
              <div className="inline-flex items-center rounded-xl bg-white/80 border border-[#E5E0D5] p-0.5">
                {(["basis", "standard", "experte"] as DemoLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`px-2.5 py-1 rounded-[9px] text-[11px] font-semibold transition cursor-pointer ${
                      level === lvl
                        ? "bg-[#141A1D] text-white"
                        : "text-[#556066] hover:text-[#141A1D]"
                    }`}
                  >
                    {lvl === "basis" ? "Basis" : lvl === "standard" ? "Standard" : "Experte"}
                  </button>
                ))}
              </div>
            )}

            {mode === "partner" && (
              <div className="inline-flex items-center rounded-xl bg-white/80 border border-[#E5E0D5] p-0.5">
                {(["A", "B"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    data-preview-partner={side}
                    onClick={() => setPartnerSide(side)}
                    className={`px-3 py-1 rounded-[9px] text-[11px] font-semibold transition cursor-pointer ${
                      partnerSide === side
                        ? "bg-[#141A1D] text-white"
                        : "text-[#556066] hover:text-[#141A1D]"
                    }`}
                  >
                    Blatt {side}
                  </button>
                ))}
              </div>
            )}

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

        {/* DIN-A4-BLATT (LIVE EDITIERBAR) */}
        <div className="bg-white rounded-2xl border border-[#E5E0D5] p-6 sm:p-10 shadow-sm">
          {/* MODUS 1: GESCHICHTE ARBEITSBLATT */}
          {mode === "geschichte" && (
            <>
              <div className="border-b-2 border-[#0F4C5C] pb-3.5 mb-6 flex flex-wrap justify-between items-center gap-2 text-xs text-[#556066]">
                <div className="flex items-center gap-2">
                  <span className="bg-[#E8F2F4] text-[#0F4C5C] font-semibold px-2.5 py-0.5 rounded-md">
                    Geschichte · Klasse 10
                  </span>
                  <span className="bg-[#F7F5F0] text-[#141A1D] border border-[#E5E0D5] font-medium px-2.5 py-0.5 rounded-md">
                    Niveau: {history.badge}
                  </span>
                </div>
                <span className="text-[11px] text-[#788388]">
                  Name: ______________________ · Datum: ____________
                </span>
              </div>

              <h3
                key={`hist-title-${level}`}
                contentEditable
                suppressContentEditableWarning
                className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141A1D] mb-4 outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
              >
                {history.titel}
              </h3>

              <div
                key={`hist-text-${level}`}
                contentEditable
                suppressContentEditableWarning
                className="bg-[#F7F5F0] border-l-[3px] border-[#0F4C5C] px-4 py-3.5 rounded-r-xl text-sm text-[#2C3539] leading-relaxed mb-6 outline-none focus:ring-2 focus:ring-[#9EC6D0]"
              >
                {history.text}
              </div>

              <div className="space-y-5">
                {history.aufgaben.map((a) => (
                  <div key={`${level}-${a.nr}`}>
                    <div className="flex items-start justify-between gap-3 text-sm text-[#141A1D]">
                      <p
                        contentEditable
                        suppressContentEditableWarning
                        className="leading-relaxed outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
                      >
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
                    {history.aufgaben.map((a) => (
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
            </>
          )}

          {/* MODUS 2: MATHE KARO & RECHENMAUER */}
          {mode === "mathe" && (
            <>
              <div className="border-b-2 border-[#0F4C5C] pb-3.5 mb-6 flex flex-wrap justify-between items-center gap-2 text-xs text-[#556066]">
                <div className="flex items-center gap-2">
                  <span className="bg-[#E8F2F4] text-[#0F4C5C] font-semibold px-2.5 py-0.5 rounded-md">
                    Mathematik · Klasse 3
                  </span>
                  <span className="bg-[#FBF3E2] text-[#8A5B10] border border-[#EAD6A6] font-medium px-2.5 py-0.5 rounded-md">
                    Rechenmodus · Karo
                  </span>
                </div>
                <span className="text-[11px] text-[#788388]">
                  Name: ______________________ · Datum: ____________
                </span>
              </div>

              <h3
                contentEditable
                suppressContentEditableWarning
                className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141A1D] mb-5 outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
              >
                Halbschriftliches Addieren bis 1000
              </h3>

              <div className="space-y-6">
                <div>
                  <p
                    contentEditable
                    suppressContentEditableWarning
                    className="text-sm text-[#141A1D] mb-2.5 outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
                  >
                    <strong className="mr-1.5 font-semibold">1.</strong>
                    Rechne schrittweise im Karofeld aus: a) 340 + 250 = ____ · b) 485 + 214 = ____ · c) 628 + 147 = ____
                  </p>
                  <div
                    className="h-24 w-full rounded-xl border border-[#C3DCE2] bg-white"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, #DCECEF 1px, transparent 1px), linear-gradient(to bottom, #DCECEF 1px, transparent 1px)",
                      backgroundSize: "18px 18px",
                    }}
                  />
                </div>

                <div>
                  <p
                    contentEditable
                    suppressContentEditableWarning
                    className="text-sm text-[#141A1D] mb-3 outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
                  >
                    <strong className="mr-1.5 font-semibold">2.</strong>
                    Vervollständige die Rechenmauer (zwei Steine nebeneinander ergeben den Stein darüber).
                  </p>
                  <div className="flex flex-col items-center py-2">
                    <div className="w-24 h-9 border-2 border-[#0F4C5C] rounded-md bg-[#E8F2F4]/40 flex items-center justify-center text-xs font-bold text-[#0F4C5C]">
                      {showSolution ? "430" : ""}
                    </div>
                    <div className="flex -mt-0.5">
                      <div className="w-24 h-9 border-2 border-[#0F4C5C] rounded-md bg-white flex items-center justify-center text-xs font-semibold text-[#141A1D]">
                        {showSolution ? "190" : ""}
                      </div>
                      <div className="w-24 h-9 border-2 border-[#0F4C5C] -ml-0.5 rounded-md bg-white flex items-center justify-center text-xs font-semibold text-[#141A1D]">
                        {showSolution ? "240" : ""}
                      </div>
                    </div>
                    <div className="flex -mt-0.5">
                      {["70", "120", "120"].map((num, i) => (
                        <div
                          key={i}
                          className={`w-24 h-9 border-2 border-[#0F4C5C] rounded-md bg-[#F7F5F0] flex items-center justify-center text-xs font-bold text-[#141A1D] ${
                            i > 0 ? "-ml-0.5" : ""
                          }`}
                        >
                          {num}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {showSolution && (
                <div className="mt-6 pt-5 border-t border-dashed border-[#C3DCE2]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] mb-2">
                    <Check className="w-4 h-4" />
                    Musterlösung (Lehrerkopie)
                  </div>
                  <div className="bg-[#F7F5F0] border border-[#E5E0D5] p-3 rounded-xl text-xs text-[#2C3539] space-y-1">
                    <p><strong>Aufgabe 1:</strong> a) 590 · b) 699 · c) 775</p>
                    <p><strong>Aufgabe 2:</strong> Mitte: 190 und 240 · Spitze: 430</p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* MODUS 3: PARTNERARBEIT BLATT A & B */}
          {mode === "partner" && (
            <>
              <div className="border-b-2 border-[#0F4C5C] pb-3.5 mb-5 flex flex-wrap justify-between items-center gap-2 text-xs text-[#556066]">
                <div className="flex items-center gap-2">
                  <span className="bg-[#E8F2F4] text-[#0F4C5C] font-semibold px-2.5 py-0.5 rounded-md">
                    Französisch · Klasse 9
                  </span>
                  <span className="bg-[#0F4C5C] text-white font-semibold px-2.5 py-0.5 rounded-md">
                    Partner {partnerSide}
                  </span>
                </div>
                <span className="text-[11px] text-[#788388]">
                  Name: ______________________ · Partner/in: ________________
                </span>
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#788388] mb-1">
                {partner.subtitle}
              </p>
              <h3
                key={`p-title-${partnerSide}`}
                contentEditable
                suppressContentEditableWarning
                className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141A1D] mb-4 outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
              >
                {partner.titel}
              </h3>

              <div className="rounded-xl border border-[#C3DCE2] bg-[#E8F2F4]/60 px-4 py-2.5 text-xs text-[#141A1D] mb-5">
                <span className="font-bold uppercase tracking-wide text-[10px] text-[#0F4C5C] block mb-0.5">
                  Ablauf der Partnerarbeit (Blatt {partnerSide})
                </span>
                <p
                  key={`p-ablauf-${partnerSide}`}
                  contentEditable
                  suppressContentEditableWarning
                  className="outline-none leading-snug"
                >
                  {partner.ablauf}
                </p>
              </div>

              <div
                key={`p-text-${partnerSide}`}
                contentEditable
                suppressContentEditableWarning
                className="bg-[#F7F5F0] border-l-[3px] border-[#0F4C5C] px-4 py-3.5 rounded-r-xl text-sm text-[#2C3539] leading-relaxed mb-6 outline-none focus:ring-2 focus:ring-[#9EC6D0]"
              >
                {partner.text}
              </div>

              <div className="space-y-4">
                {partner.aufgaben.map((a) => (
                  <div key={`${partnerSide}-${a.nr}`}>
                    <p
                      contentEditable
                      suppressContentEditableWarning
                      className="text-sm text-[#141A1D] leading-relaxed outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1"
                    >
                      <strong className="mr-1.5 font-semibold">{a.nr}.</strong>
                      {a.text}
                    </p>
                    <div className="mt-2 space-y-4">
                      {Array.from({ length: a.lines }).map((_, idx) => (
                        <div key={idx} className="border-b border-[#D8D3C8] h-3.5" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {showSolution && (
                <div className="mt-7 pt-5 border-t border-dashed border-[#C3DCE2]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] mb-2.5">
                    <Check className="w-4 h-4" />
                    Kontroll-Lösung (Blatt {partnerSide})
                  </div>
                  <div className="space-y-2 text-xs text-[#2C3539]">
                    {partner.aufgaben.map((a) => (
                      <div key={a.nr} className="bg-[#F7F5F0] border border-[#E5E0D5] p-3 rounded-xl">
                        <strong className="text-[#141A1D]">Aufgabe {a.nr}: </strong>
                        {a.solution}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* DEZENTER LIVE-EDITIER-HINWEIS UNTER DEM BLATT */}
        <div className="mt-2.5 px-2 flex items-center justify-between gap-2 text-[11px] text-[#6B757A] flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <Pencil className="w-3 h-3 text-[#0F4C5C]" />
            Probier es direkt aus: Klicke auf einen beliebigen Text im Blatt und tippe drauflos.
          </span>
          <span className="text-[#788388]">1:1 DIN-A4-Satz · Druckfertig ohne Fußzeilen</span>
        </div>
      </div>
    </div>
  );
}
