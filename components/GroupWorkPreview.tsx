"use client";

import React from "react";
import { Printer, Minus, Plus, Table as TableIcon, Trash2 } from "lucide-react";

export type GroupAufgabe = {
  nummer: number;
  anforderungsbereich: string;
  typ: string;
  punkte?: number;
  text: string;
  schreiblinien: number;
};

export type GroupSheetData = {
  nummer: number;
  gruppenName: string;
  auftragTitel?: string;
  hideAuftrag?: boolean;
  rolleOderAuftrag: string;
  textTitel: string;
  materialText: string;
  wortliste?: string[];
  aufgaben: GroupAufgabe[];
  tafelStichpunkte?: string[];
};

export type GroupSicherungData = {
  titel: string;
  arbeitsauftrag: string;
  spalten: string[];
  zeilenMusterloesung: string[][];
};

type GroupWorkPreviewProps = {
  titel: string;
  untertitel: string;
  ablaufHinweis?: string;
  gruppen: GroupSheetData[];
  sicherung?: GroupSicherungData;
  sheetFach: string;
  sheetKlasse: string;
  sheetFieldRight1: string;
  sheetFieldRight2: string;
  theme: {
    hex: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    softBg: string;
  };
  accentKey: string;
  activePaperHex: string;
  activeTextHex: string;
  textColorKey: string;
  fontClass: string;
  fontSizeMode: "klein" | "standard" | "gross";
  answerStyle: "linien" | "karo" | "grundschule_lineatur" | "blanko";
  compactMode: boolean;
  showAfb: boolean;
  syllableColors: boolean;
  renderFormattedText: (text: string, useSyllables?: boolean) => React.ReactNode;
  schoolProfile: {
    enabled: boolean;
    schoolName: string;
    teacherShort: string;
    logoDataUrl: string | null;
  };
  onUpdateTitel: (nextTitel: string) => void;
  onUpdateAblauf: (nextAblauf: string) => void;
  onUpdateGroup: (groupIdx: number, patch: Partial<GroupSheetData>) => void;
  onUpdateGroupTaskText: (groupIdx: number, taskIdx: number, nextText: string) => void;
  onAdjustGroupTaskLines: (groupIdx: number, taskIdx: number, delta: number) => void;
  onUpdateSicherung: (patch: Partial<GroupSicherungData>) => void;
  onSheetPointerDown?: (e: React.PointerEvent, sheetKey: string) => void;
  onSheetDropDeco?: (e: React.DragEvent, sheetKey: string) => void;
  renderSheetOverlays?: (sheetKey: string) => React.ReactNode;
  renderSheetInsertedObjects?: (sheetKey: string) => React.ReactNode;
};

export default function GroupWorkPreview({
  titel,
  untertitel,
  ablaufHinweis,
  gruppen,
  sicherung,
  sheetFach,
  sheetKlasse,
  sheetFieldRight1,
  sheetFieldRight2,
  theme,
  accentKey,
  activePaperHex,
  activeTextHex,
  textColorKey,
  fontClass,
  fontSizeMode,
  answerStyle,
  compactMode,
  showAfb,
  syllableColors,
  renderFormattedText,
  schoolProfile,
  onUpdateTitel,
  onUpdateAblauf,
  onUpdateGroup,
  onUpdateGroupTaskText,
  onAdjustGroupTaskLines,
  onUpdateSicherung,
  onSheetPointerDown,
  onSheetDropDeco,
  renderSheetOverlays,
  renderSheetInsertedObjects,
}: GroupWorkPreviewProps) {
  const printOnlyTarget = (target: string) => {
    if (typeof window === "undefined") return;
    document.body.setAttribute("data-print-only", target);
    const cleanup = () => {
      document.body.removeAttribute("data-print-only");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  };

  const renderSchoolHeader = () => {
    if (
      !schoolProfile.enabled ||
      (!schoolProfile.schoolName.trim() &&
        !schoolProfile.teacherShort.trim() &&
        !schoolProfile.logoDataUrl)
    ) {
      return null;
    }
    return (
      <div className="mb-3 pb-2 border-b border-slate-200/90 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {schoolProfile.logoDataUrl && (
            <img
              src={schoolProfile.logoDataUrl}
              alt="Schullogo"
              className="max-h-8 max-w-[110px] w-auto h-auto object-contain shrink-0"
            />
          )}
          {schoolProfile.schoolName.trim() && (
            <span className="text-xs font-bold text-slate-800 tracking-tight truncate">
              {schoolProfile.schoolName.trim()}
            </span>
          )}
        </div>
        {schoolProfile.teacherShort.trim() && (
          <span className="text-[11px] font-medium text-slate-500 shrink-0">
            {schoolProfile.teacherShort.trim()}
          </span>
        )}
      </div>
    );
  };

  const totalGroups = gruppen.length;

  return (
    <div className="w-full flex flex-col items-center">
      {/* EINZELNE GRUPPENBLÄTTER (JE 1 DIN-A4-SEITE) */}
      {gruppen.map((group, gIdx) => {
        const groupTarget = `group-${group.nummer}`;
        return (
          <React.Fragment key={`group-sheet-${group.nummer}-${gIdx}`}>
            {/* SEITENTRENNER + EINZELDRUCK-BUTTON */}
            <div className="no-print w-full max-w-[210mm] my-4 first:mt-0 flex items-center gap-3 text-[11px] font-semibold text-slate-400">
              <div className="flex-1 border-t border-dashed border-slate-300" />
              <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 shadow-2xs">
                ✂ Seite {gIdx + 1} · {group.gruppenName || `Gruppe ${group.nummer}`}
              </span>
              <button
                type="button"
                onClick={() => printOnlyTarget(groupTarget)}
                title={`Nur Gruppe ${group.nummer} drucken`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold transition cursor-pointer"
              >
                <Printer className="w-3 h-3" />
                Nur Gruppe {group.nummer} drucken
              </button>
              <div className="flex-1 border-t border-dashed border-slate-300" />
            </div>

            <div
              data-print-section={groupTarget}
              data-font-size={fontSizeMode}
              data-text-colored={textColorKey !== "schwarz" ? "true" : "false"}
              onPointerDown={(e) => onSheetPointerDown?.(e, groupTarget)}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("application/lehrreich-deco")) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "copy";
                }
              }}
              onDrop={(e) => onSheetDropDeco?.(e, groupTarget)}
              style={
                {
                  backgroundColor: activePaperHex,
                  color: activeTextHex,
                  "--sheet-text": activeTextHex,
                } as React.CSSProperties
              }
              className={`print-sheet relative ${
                gIdx > 0 ? "print-page-break print:break-before-page" : ""
              } w-full md:w-[210mm] md:shrink-0 min-h-[297mm] p-4 sm:py-[11mm] sm:px-[14mm] shadow-lg border border-slate-200 print:shadow-none print:border-none print:min-h-0 ${fontClass}`}
            >
              <div data-sheet-inner={groupTarget} className="print-inner-content relative w-full">
              {renderSheetOverlays?.(groupTarget)}
              {renderSchoolHeader()}

              {/* KOPFZEILE GRUPPE */}
              <div
                style={accentKey === "custom" ? { borderColor: theme.hex } : undefined}
                className={`border-b-2 ${theme.border} ${
                  compactMode ? "pb-2 mb-3" : "pb-3 mb-5"
                } flex flex-wrap justify-between items-end gap-2 text-xs text-slate-600`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={
                      accentKey === "custom"
                        ? { backgroundColor: `${theme.hex}1A`, color: theme.hex }
                        : undefined
                    }
                    className={`${theme.badgeBg} ${theme.badgeText} font-bold px-2.5 py-0.5 rounded-sm`}
                  >
                    {sheetFach}
                  </span>
                  <span>{sheetKlasse}</span>
                  <span
                    style={{ backgroundColor: theme.hex }}
                    className="text-white font-bold px-2.5 py-0.5 rounded-sm"
                  >
                    Gruppe {group.nummer} von {totalGroups}
                  </span>
                </div>
                <div className="flex gap-5">
                  <span>{sheetFieldRight1}</span>
                  <span>{sheetFieldRight2}</span>
                </div>
              </div>

              {/* TITEL & GRUPPENNAME */}
              <div className={compactMode ? "mb-3" : "mb-4"}>
                <p
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    onUpdateGroup(gIdx, { gruppenName: e.currentTarget.innerText.trim() })
                  }
                  style={{ color: theme.hex }}
                  className="text-xs uppercase tracking-wider font-bold outline-none focus:bg-indigo-50/40 rounded px-1 -mx-1"
                >
                  {group.gruppenName || `Gruppe ${group.nummer}`}
                </p>
                <h2
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => onUpdateTitel(e.currentTarget.innerText.trim())}
                  className="font-bold text-slate-950 mt-0.5 text-2xl outline-none focus:bg-indigo-50/40 rounded px-1 -mx-1"
                >
                  {titel}
                </h2>
                {untertitel && (
                  <p className="text-xs text-slate-500 mt-0.5">{untertitel}</p>
                )}
              </div>

              {/* GRUPPENAUFTRAG / ABLAUF */}
              {!group.hideAuftrag && (group.rolleOderAuftrag || ablaufHinweis) && (
                <div
                  style={{
                    borderColor: `${theme.hex}44`,
                    backgroundColor: `${theme.hex}0D`,
                  }}
                  className="group relative mb-4 rounded-xl border px-3.5 py-2.5 text-xs text-slate-800"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateGroup(gIdx, {
                        rolleOderAuftrag: "",
                        hideAuftrag: true,
                      })
                    }
                    title="Gruppenauftrag-Box entfernen"
                    className="no-print print:hidden opacity-0 group-hover:opacity-100 touch-visible absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition cursor-pointer shadow-2xs"
                  >
                    <Trash2 className="w-3 h-3" />
                    Entfernen
                  </button>
                  {(group.auftragTitel ?? "Euer Gruppenauftrag") !== "" && (
                    <span
                      key={`g-auftrag-titel-${gIdx}-${group.auftragTitel ?? "default"}`}
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        const val = e.currentTarget.innerText.trim();
                        onUpdateGroup(gIdx, { auftragTitel: val });
                      }}
                      style={{ color: theme.hex }}
                      className="font-bold uppercase tracking-wide text-[10px] block mb-0.5 outline-none focus:bg-white/70 rounded px-1 -mx-1 pr-20"
                    >
                      {group.auftragTitel ?? "Euer Gruppenauftrag"}
                    </span>
                  )}
                  <p
                    key={`g-auftrag-body-${gIdx}-${group.rolleOderAuftrag || ablaufHinweis || ""}`}
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      const val = e.currentTarget.innerText.trim();
                      if (group.rolleOderAuftrag) {
                        onUpdateGroup(gIdx, { rolleOderAuftrag: val });
                      } else {
                        onUpdateAblauf(val);
                      }
                    }}
                    className="outline-none leading-snug pr-20"
                  >
                    {group.rolleOderAuftrag || ablaufHinweis}
                  </p>
                </div>
              )}

              {/* GRUPPENTEXT / MATERIAL */}
              {group.materialText && (
                <div
                  style={
                    accentKey === "custom"
                      ? { borderLeftColor: theme.hex, backgroundColor: `${theme.hex}0B` }
                      : undefined
                  }
                  className={`mb-5 ${theme.softBg} border-l-4 ${theme.border} p-4 rounded-r-xl`}
                >
                  {group.textTitel && (
                    <h3
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) =>
                        onUpdateGroup(gIdx, { textTitel: e.currentTarget.innerText.trim() })
                      }
                      className="text-sm font-bold text-slate-900 mb-1.5 outline-none"
                    >
                      {group.textTitel}
                    </h3>
                  )}
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) =>
                      onUpdateGroup(gIdx, { materialText: e.currentTarget.innerText.trim() })
                    }
                    className="text-sm text-slate-800 leading-relaxed whitespace-pre-line outline-none"
                  >
                    {renderFormattedText(group.materialText, syllableColors)}
                  </div>
                </div>
              )}

              {/* WORTLISTE DER GRUPPE (BESONDERS HILFREICH BEI EINFACHER SPRACHE / DaZ) */}
              {group.wortliste && group.wortliste.length > 0 && (
                <div className="mb-4 p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs">
                  <span className="font-bold text-amber-900 block mb-1">
                    Worterklärung für eure Gruppe:
                  </span>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                    {group.wortliste.map((wort, wIdx) => (
                      <span key={wIdx}>• {wort}</span>
                    ))}
                  </div>
                </div>
              )}

              {renderSheetInsertedObjects?.(groupTarget)}

              {/* LEITFRAGEN / AUFGABEN DER GRUPPE */}
              <div className={compactMode ? "space-y-2.5" : "space-y-4"}>
                {(group.aufgaben || []).map((aufg, tIdx) => (
                  <div
                    key={`g-${group.nummer}-t-${tIdx}`}
                    className="group relative break-inside-avoid rounded-lg hover:bg-slate-50/60 -mx-2 px-2 py-1 transition"
                  >
                    <div className="no-print print:hidden opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto touch-visible transition-opacity absolute -top-6 right-1 z-20 flex items-center gap-1 bg-white/98 border border-slate-200 shadow-md rounded-lg px-2 py-0.5 text-[11px] w-fit">
                      <button
                        type="button"
                        onClick={() => onAdjustGroupTaskLines(gIdx, tIdx, -1)}
                        title="Weniger Schreibzeilen"
                        className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {aufg.schreiblinien}Z
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdjustGroupTaskLines(gIdx, tIdx, 1)}
                        title="Mehr Schreibzeilen"
                        className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <p
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          onUpdateGroupTaskText(gIdx, tIdx, e.currentTarget.innerText.trim())
                        }
                        className="text-slate-900 outline-none focus:bg-indigo-50/40 rounded-sm px-1 -mx-1 flex-1 text-sm"
                      >
                        <span className="font-bold mr-1.5">{aufg.nummer}.</span>
                        {renderFormattedText(aufg.text.replace(/^\s*\d+\.\s*/, ""), syllableColors)}
                      </p>
                      {showAfb && aufg.anforderungsbereich && (
                        <span className="text-[11px] font-mono font-semibold text-slate-600 shrink-0 mt-0.5">
                          [{aufg.anforderungsbereich}]
                        </span>
                      )}
                    </div>

                    {aufg.schreiblinien > 0 && answerStyle === "karo" && (
                      <div
                        className="mt-1.5 w-full border border-slate-300 rounded-md"
                        style={{
                          height: `${aufg.schreiblinien * (compactMode ? 16 : 20)}px`,
                          backgroundImage:
                            "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
                          backgroundSize: "18.9px 18.9px",
                        }}
                      />
                    )}

                    {aufg.schreiblinien > 0 &&
                      (answerStyle === "linien" || answerStyle === "grundschule_lineatur") && (
                        <div className={compactMode ? "mt-1 space-y-1.5" : "mt-1.5 space-y-2"}>
                          {Array.from({ length: aufg.schreiblinien }).map((_, i) => (
                            <div
                              key={i}
                              className={`border-b border-slate-300 ${compactMode ? "h-3" : "h-4"}`}
                            />
                          ))}
                        </div>
                      )}

                    {aufg.schreiblinien > 0 && answerStyle === "blanko" && (
                      <div
                        style={{ height: `${aufg.schreiblinien * (compactMode ? 16 : 22)}px` }}
                        className="mt-1.5 border border-dashed border-slate-300 rounded-md"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* VORBEREITUNGS-BOX FÜR DIE TAFEL */}
              <div className="mt-6 pt-3 border-t border-dashed border-slate-300 break-inside-avoid">
                <p className="text-xs font-bold text-slate-800 mb-2">
                  Unsere 2–3 wichtigsten Stichpunkte für die Tafel / Präsentation:
                </p>
                <div className="space-y-2.5">
                  <div className="flex items-end gap-2">
                    <span className="text-xs font-bold text-slate-500">•</span>
                    <div className="flex-1 border-b border-slate-300 h-4" />
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="text-xs font-bold text-slate-500">•</span>
                    <div className="flex-1 border-b border-slate-300 h-4" />
                  </div>
                  <div className="flex items-end gap-2">
                    <span className="text-xs font-bold text-slate-500">•</span>
                    <div className="flex-1 border-b border-slate-300 h-4" />
                  </div>
                </div>
              </div>
              </div>
            </div>
          </React.Fragment>
        );
      })}

      {/* GEMEINSAMES SICHERUNGSBLATT (SCHÜLERKOPIE ZUM AUSFÜLLEN) */}
      {sicherung && (
        <>
          <div className="no-print w-full max-w-[210mm] my-5 flex items-center gap-3 text-[11px] font-semibold text-slate-400">
            <div className="flex-1 border-t border-dashed border-slate-300" />
            <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-emerald-700 shadow-2xs inline-flex items-center gap-1">
              <TableIcon className="w-3 h-3" />
              ✂ Gemeinsames Sicherungsblatt (Klassensatz)
            </span>
            <button
              type="button"
              onClick={() => printOnlyTarget("sicherung")}
              title="Nur das Sicherungsblatt drucken"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold transition cursor-pointer"
            >
              <Printer className="w-3 h-3" />
              Nur Sicherung drucken
            </button>
            <div className="flex-1 border-t border-dashed border-slate-300" />
          </div>

          <div
            data-print-section="sicherung"
            data-font-size={fontSizeMode}
            data-text-colored={textColorKey !== "schwarz" ? "true" : "false"}
            onPointerDown={(e) => onSheetPointerDown?.(e, "sicherung")}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes("application/lehrreich-deco")) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }
            }}
            onDrop={(e) => onSheetDropDeco?.(e, "sicherung")}
            style={
              {
                backgroundColor: activePaperHex,
                color: activeTextHex,
                "--sheet-text": activeTextHex,
              } as React.CSSProperties
            }
            className={`print-sheet relative print-page-break print:break-before-page w-full md:w-[210mm] md:shrink-0 min-h-[297mm] p-4 sm:py-[11mm] sm:px-[14mm] shadow-lg border border-slate-200 print:shadow-none print:border-none print:min-h-0 ${fontClass}`}
          >
            <div data-sheet-inner="sicherung" className="print-inner-content relative w-full">
            {renderSheetOverlays?.("sicherung")}
            {renderSchoolHeader()}

            <div
              style={accentKey === "custom" ? { borderColor: theme.hex } : undefined}
              className={`border-b-2 ${theme.border} pb-3 mb-5 flex flex-wrap justify-between items-end gap-2 text-xs text-slate-600`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={
                    accentKey === "custom"
                      ? { backgroundColor: `${theme.hex}1A`, color: theme.hex }
                      : undefined
                  }
                  className={`${theme.badgeBg} ${theme.badgeText} font-bold px-2.5 py-0.5 rounded-sm`}
                >
                  {sheetFach}
                </span>
                <span>{sheetKlasse}</span>
                <span className="bg-slate-900 text-white font-bold px-2.5 py-0.5 rounded-sm">
                  Sicherung · Alle Gruppen
                </span>
              </div>
              <div className="flex gap-5">
                <span>{sheetFieldRight1}</span>
                <span>{sheetFieldRight2}</span>
              </div>
            </div>

            <div className="mb-5">
              <p
                style={{ color: theme.hex }}
                className="text-xs uppercase tracking-wider font-bold"
              >
                Ergebnissicherung & Übersicht
              </p>
              <h2
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => onUpdateSicherung({ titel: e.currentTarget.innerText.trim() })}
                className="font-bold text-slate-950 mt-0.5 text-2xl outline-none"
              >
                {sicherung.titel || `${titel} – Gemeinsame Sicherung`}
              </h2>
              <p
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) =>
                  onUpdateSicherung({ arbeitsauftrag: e.currentTarget.innerText.trim() })
                }
                className="text-sm text-slate-700 mt-2 outline-none"
              >
                {sicherung.arbeitsauftrag}
              </p>
            </div>

            {renderSheetInsertedObjects?.("sicherung")}

            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr
                  style={
                    accentKey === "custom"
                      ? { backgroundColor: `${theme.hex}14` }
                      : undefined
                  }
                  className={theme.softBg}
                >
                  {(sicherung.spalten?.length
                    ? sicherung.spalten
                    : ["Gruppe & Teilthema", "Wichtigste Ergebnisse", "Beispiel / Fazit"]
                  ).map((col, cIdx) => (
                    <th
                      key={cIdx}
                      className={`border border-slate-400 px-3 py-2.5 text-left font-bold text-slate-900 ${
                        cIdx === 0 ? "w-[26%]" : cIdx === 1 ? "w-[44%]" : "w-[30%]"
                      }`}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {gruppen.map((group) => (
                  <tr key={`sik-row-${group.nummer}`} className="align-top break-inside-avoid">
                    <td className="border border-slate-400 px-3 py-3 font-bold text-slate-900 bg-slate-50/70">
                      {group.gruppenName || `Gruppe ${group.nummer}`}
                    </td>
                    <td className="border border-slate-400 px-3 py-3 h-28" />
                    <td className="border border-slate-400 px-3 py-3 h-28" />
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-6 pt-3 border-t border-slate-200 break-inside-avoid">
              <p className="text-xs font-bold text-slate-800 mb-2">
                Gemeinsames Fazit der Klasse:
              </p>
              <div className="space-y-3">
                <div className="border-b border-slate-300 h-4" />
                <div className="border-b border-slate-300 h-4" />
                <div className="border-b border-slate-300 h-4" />
              </div>
            </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
