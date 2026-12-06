"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Type,
  LayoutGrid,
  Shapes,
  Wand2,
  Eye,
  EyeOff,
  RotateCcw,
  Cloud,
  Download,
  Printer,
  Search,
  ImagePlus,
  Pencil,
  Axis3d,
  Clock3,
  Scale,
  Lightbulb,
  Award,
  MessageSquareText,
  Pentagon,
  Sparkles,
  Loader2,
  X,
  Undo2,
  Redo2,
  GraduationCap,
  Scissors,
  ClipboardList,
  Building2,
  QrCode,
  Grid2x2,
  MoveHorizontal,
  Triangle,
  Minimize2,
  Check,
  Save,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  PanelLeftClose,
  PanelLeftOpen,
  MapPin,
  History,
  Table2,
} from "lucide-react";
import {
  DECO_ITEMS,
  SHAPE_CATEGORIES,
  renderDecoPreview,
  type DecoItemDef,
  type ShapeCategoryId,
} from "../data/shapesAndIcons";

export type RibbonTabId = "layout" | "einfuegen" | "formen" | "ki" | "extras" | null;

export type PageJumpTarget = {
  id: string;
  label: string;
  selector: string;
};

export type PageBorderStyle = "none" | "classic" | "dots" | "stars";

export type SchoolProfile = {
  enabled: boolean;
  schoolName: string;
  teacherShort: string;
  logoDataUrl: string | null;
};

export type InsertedObjectType =
  | "tabelle"
  | "zeichenfeld"
  | "koordinaten"
  | "zeitstrahl"
  | "prokontra"
  | "merksatz"
  | "sticker"
  | "bild"
  | "formen"
  | "sprechblase"
  | "rechenmauer"
  | "zahlenstrahl"
  | "zwanzigerfeld"
  | "qrcode";

export type WorksheetFontStyle =
  | "sans"
  | "grundschule"
  | "freundlich"
  | "serif"
  | "hand"
  | "mono";

export type LineHeightMode = "eng" | "normal" | "weit" | "sehr_weit";
export type TextAlignMode = "left" | "center" | "right" | "justify";

const RECENT_DECO_STORAGE_KEY = "lehrreich_recent_deco_v1";

interface WorksheetRibbonProps {
  // Fokus-Modus (Sidebar einklappen) & Schnellnavigation
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  activeInsertTargetLabel?: string;
  pageJumpTargets?: PageJumpTarget[];
  onSelectJumpTarget?: (targetId: string) => void;
  // Layout & Schrift
  fontSizeMode: "klein" | "standard" | "gross";
  onChangeFontSize: (sz: "klein" | "standard" | "gross") => void;
  fontStyle: WorksheetFontStyle;
  onChangeFontStyle: (fs: WorksheetFontStyle) => void;
  onFormatText?: (cmd: "bold" | "italic" | "underline" | "strikeThrough") => void;
  activeTextAlign?: TextAlignMode;
  onChangeTextAlign?: (align: TextAlignMode) => void;
  lineHeightMode?: LineHeightMode;
  onChangeLineHeightMode?: (lh: LineHeightMode) => void;
  answerStyle: "linien" | "karo" | "grundschule_lineatur" | "blanko";
  onChangeAnswerStyle: (as: "linien" | "karo" | "grundschule_lineatur" | "blanko") => void;
  paperColors: Record<string, { name: string; hex: string; swatch: string }>;
  paperColorKey: string;
  onChangePaperColor: (key: string) => void;
  accentThemes: Record<string, { name: string; hex: string }>;
  accentKey: string;
  onChangeAccent: (key: string) => void;
  customAccentHex?: string;
  onChangeCustomAccent?: (hex: string) => void;
  // Optionale Anzeige & Grundschul-Design
  showAfb: boolean;
  onToggleShowAfb: (val: boolean) => void;
  syllableColors: boolean;
  onToggleSyllableColors: (val: boolean) => void;
  pageBorderStyle?: PageBorderStyle;
  onChangePageBorderStyle?: (val: PageBorderStyle) => void;
  compactMode?: boolean;
  spacingMode?: "eng" | "normal" | "luftig";
  onChangeSpacingMode?: (mode: "eng" | "normal" | "luftig") => void;
  hasCustomSpacing?: boolean;
  onResetAllSpacing?: () => void;
  onFitToOnePage: () => void;
  // Seitenstatus
  isPartnerarbeit: boolean;
  totalPages: number;
  // Rückgängig / Wiederherstellen
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  // Musterlösung & Export
  showSolutions: boolean;
  onToggleSolutions: () => void;
  printSolutions: boolean;
  onTogglePrintSolutions: (val: boolean) => void;
  onRegenerate: () => void;
  isLoggedIn: boolean;
  hasSavedId?: boolean;
  saveStatus?: "idle" | "saving" | "saved" | "error";
  onSaveCloud: () => void;
  onDownloadDocx: () => void;
  onPrint: () => void;
  // Einfügen
  onInsertImageFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddSheetObject: (type: InsertedObjectType, title: string) => void;
  // Formen & Icons
  onClickDecoItem: (item: DecoItemDef) => void;
  // KI-Feinschliff
  editPrompt: string;
  onChangeEditPrompt: (val: string) => void;
  isEditingSheet: boolean;
  onRunEditWorksheet: (overridePrompt?: string) => void;
  // Pro-Kennzeichnung für Word-Export
  isWordProLocked?: boolean;
  // Unterrichts-Extras (Tipp-Karten, Stundenverlauf, Schullogo)
  hasTippKarten: boolean;
  hasStundenverlauf: boolean;
  loadingExtras: "tippkarten" | "stundenverlauf" | null;
  onGenerateTippKarten: () => void;
  onGenerateStundenverlauf: (dauerMinuten: 45 | 60 | 90) => void;
  schoolProfile: SchoolProfile;
  onChangeSchoolProfile: (next: SchoolProfile) => void;
  onUploadSchoolLogo: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const INSERT_BLOCKS: Array<{
  type: InsertedObjectType;
  label: string;
  sub: string;
  title: string;
  keywords: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "tabelle", label: "Tabelle", sub: "Spalten & Zeilen", title: "Tabelle", keywords: "tabelle spalten zeilen raster gitter vergleich vokabeln", Icon: Table2 },
  { type: "zeichenfeld", label: "Zeichenfeld", sub: "Skizzenbox", title: "Skizze / Zeichnung", keywords: "malen zeichnen skizze box", Icon: Pencil },
  { type: "koordinaten", label: "Koordinaten", sub: "x/y-Gitter", title: "Koordinatensystem", keywords: "mathe graph gitter achsen", Icon: Axis3d },
  { type: "rechenmauer", label: "Rechenmauer", sub: "3-stöckig · GS", title: "Rechenmauer (Grundschule)", keywords: "mathe grundschule rechnen pyramide", Icon: Triangle },
  { type: "zahlenstrahl", label: "Zahlenstrahl", sub: "0–20 / editierbar", title: "Zahlenstrahl", keywords: "mathe grundschule zahlen linie", Icon: MoveHorizontal },
  { type: "zwanzigerfeld", label: "Zwanzigerfeld", sub: "2×10 Punkte · GS", title: "Zwanzigerfeld", keywords: "mathe grundschule punkte rechnen", Icon: Grid2x2 },
  { type: "qrcode", label: "QR-Code Link", sub: "Video / Übung", title: "Erklärvideo / Online-Übung öffnen", keywords: "qr link url video webseite", Icon: QrCode },
  { type: "zeitstrahl", label: "Zeitstrahl", sub: "4 Stationen", title: "Zeitstrahl", keywords: "geschichte ablauf timeline epoche", Icon: Clock3 },
  { type: "prokontra", label: "Pro & Kontra", sub: "2 Spalten", title: "Gegenüberstellung", keywords: "diskussion argumente tabelle vergleich", Icon: Scale },
  { type: "merksatz", label: "Merksatz-Box", sub: "Hervorgehoben", title: "Wichtiger Merksatz", keywords: "regel info kasten merken", Icon: Lightbulb },
  { type: "formen", label: "Formen-Übung", sub: "5 Geometrie-Formen", title: "Geometrische Formen", keywords: "geometrie dreieck kreis quadrat", Icon: Pentagon },
  { type: "sprechblase", label: "Eulen-Tipp", sub: "Hinweis-Box", title: "Tipp-Sprechblase", keywords: "hilfe hinweis tipp eule", Icon: MessageSquareText },
  { type: "sticker", label: "Belohnung", sub: "Sterne-Leiste", title: "Geschafft-Stempel", keywords: "sterne lob stempel motivation", Icon: Award },
];

const QUICK_AI_PROMPTS = [
  "Texte & Aufgaben stark vereinfachen (Leselevel Klasse 3–4, kurze Hauptsätze, Fachwörter erklären)",
  "Sprachhilfen / Satzanfänge für DaZ hinzufügen",
  "1 weitere Transfer-Aufgabe ergänzen",
  "Mehr Alltagsbezug einbauen",
];

const TAB_TITLES: Record<Exclude<RibbonTabId, null>, string> = {
  layout: "Layout, Schrift & Farben",
  einfuegen: "Bausteine & Bilder einfügen",
  formen: "Figuren, Formen & Icons",
  ki: "KI-Feinschliff",
  extras: "Unterrichts-Extras & Schullogo",
};

export default function WorksheetRibbon({
  sidebarCollapsed = false,
  onToggleSidebar,
  activeInsertTargetLabel,
  pageJumpTargets = [],
  onSelectJumpTarget,
  fontSizeMode,
  onChangeFontSize,
  fontStyle,
  onChangeFontStyle,
  onFormatText,
  activeTextAlign = "left",
  onChangeTextAlign,
  lineHeightMode = "normal",
  onChangeLineHeightMode,
  answerStyle,
  onChangeAnswerStyle,
  paperColors,
  paperColorKey,
  onChangePaperColor,
  accentThemes,
  accentKey,
  onChangeAccent,
  customAccentHex = "#3B38F2",
  onChangeCustomAccent,
  showAfb,
  onToggleShowAfb,
  syllableColors,
  onToggleSyllableColors,
  compactMode = false,
  spacingMode = compactMode ? "eng" : "normal",
  onChangeSpacingMode,
  hasCustomSpacing = false,
  onResetAllSpacing,
  onFitToOnePage,
  isPartnerarbeit,
  totalPages,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showSolutions,
  onToggleSolutions,
  printSolutions,
  onTogglePrintSolutions,
  onRegenerate,
  isLoggedIn,
  hasSavedId,
  saveStatus = "idle",
  onSaveCloud,
  onDownloadDocx,
  onPrint,
  onInsertImageFile,
  onAddSheetObject,
  onClickDecoItem,
  editPrompt,
  onChangeEditPrompt,
  isEditingSheet,
  onRunEditWorksheet,
  isWordProLocked = false,
  hasTippKarten,
  hasStundenverlauf,
  loadingExtras,
  onGenerateTippKarten,
  onGenerateStundenverlauf,
  schoolProfile,
  onChangeSchoolProfile,
  onUploadSchoolLogo,
}: WorksheetRibbonProps) {
  const [activeTab, setActiveTab] = useState<RibbonTabId>(null);
  const [shapeCategory, setShapeCategory] = useState<ShapeCategoryId>("formen");
  const [shapeQuery, setShapeQuery] = useState("");
  const [insertQuery, setInsertQuery] = useState("");
  const [recentDecoIds, setRecentDecoIds] = useState<string[]>([]);
  const [activeJumpId, setActiveJumpId] = useState<string | null>(null);
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  // Zuletzt verwendete Icons / Figuren aus localStorage laden
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_DECO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setRecentDecoIds(parsed.filter((id): id is string => typeof id === "string").slice(0, 8));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const recordRecentDeco = (item: DecoItemDef) => {
    setRecentDecoIds((prev) => {
      const next = [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_DECO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const recentDecoItems = useMemo(() => {
    const map = new Map(DECO_ITEMS.map((i) => [i.id, i]));
    return recentDecoIds
      .map((id) => map.get(id))
      .filter((i): i is DecoItemDef => Boolean(i));
  }, [recentDecoIds]);

  // Escape & Klick außerhalb schließen das schwebende Popover
  // (Bei "Einfügen" & "Figuren" bleibt es beim Klick auf das Blatt offen, damit man zielen & stempeln kann!)
  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveTab(null);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (ribbonRef.current && ribbonRef.current.contains(target)) return;
      if (
        (activeTab === "formen" || activeTab === "einfuegen") &&
        target.closest(".print-sheet")
      ) {
        return;
      }
      setActiveTab(null);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [activeTab]);

  const filteredDecoItems = useMemo(() => {
    const q = shapeQuery.trim().toLowerCase();
    if (q) {
      return DECO_ITEMS.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          (item.keywords && item.keywords.some((k) => k.toLowerCase().includes(q)))
      );
    }
    return DECO_ITEMS.filter((item) => item.category === shapeCategory);
  }, [shapeCategory, shapeQuery]);

  const filteredInsertBlocks = useMemo(() => {
    const q = insertQuery.trim().toLowerCase();
    if (!q) return INSERT_BLOCKS;
    return INSERT_BLOCKS.filter(
      (b) =>
        b.label.toLowerCase().includes(q) ||
        b.sub.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.keywords.toLowerCase().includes(q)
    );
  }, [insertQuery]);

  const showImageUploadTile = useMemo(() => {
    const q = insertQuery.trim().toLowerCase();
    if (!q) return true;
    return "bild foto grafik upload hochladen".includes(q) || q.includes("bild") || q.includes("foto");
  }, [insertQuery]);

  const toggleTab = (tab: Exclude<RibbonTabId, null>) => {
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  const handleJumpToSection = (target: PageJumpTarget) => {
    setActiveJumpId(target.id);
    onSelectJumpTarget?.(target.id);
    const el = document.querySelector<HTMLElement>(target.selector);
    if (!el) return;
    const sheetCard = (el.closest(".print-sheet") as HTMLElement | null) || el;
    const top = sheetCard.getBoundingClientRect().top + window.scrollY - 152;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  const tabs: Array<{
    id: Exclude<RibbonTabId, null>;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "layout", label: "Layout", Icon: Type },
    { id: "einfuegen", label: "Einfügen", Icon: LayoutGrid },
    { id: "formen", label: "Figuren", Icon: Shapes },
    { id: "ki", label: "KI", Icon: Wand2 },
    { id: "extras", label: "Extras", Icon: GraduationCap },
  ];

  const showSubStrip =
    pageJumpTargets.length > 1 ||
    (!isPartnerarbeit && totalPages > 1) ||
    Boolean(activeInsertTargetLabel && (activeTab === "einfuegen" || activeTab === "formen"));

  return (
    <div
      ref={ribbonRef}
      data-sticky-ribbon="true"
      className="no-print print:hidden sticky top-[62px] z-30 w-full max-w-[210mm] mb-3"
    >
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md shadow-sm">
        {/* EINZEILIGE STICKY-WERKZEUGLEISTE */}
        <div className="px-2 py-1.5 flex flex-wrap items-center justify-between gap-1">
          {/* Links: Fokus-Modus Toggle + kompakte Kategorie-Reiter */}
          <div className="flex items-center gap-0.5">
            {onToggleSidebar && (
              <button
                type="button"
                data-focus-toggle="true"
                onClick={onToggleSidebar}
                title={
                  sidebarCollapsed
                    ? "Generator-Seitenleiste wieder einblenden"
                    : "Fokus-Modus: Generator ausblenden für mehr Platz"
                }
                className={`mr-0.5 px-1.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition cursor-pointer whitespace-nowrap ${
                  sidebarCollapsed
                    ? "bg-indigo-50 text-[#3B38F2] border-indigo-200 hover:bg-indigo-100"
                    : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {sidebarCollapsed ? (
                  <>
                    <PanelLeftOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>Menü</span>
                  </>
                ) : (
                  <PanelLeftClose className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            )}

            {tabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-ribbon-tab={id}
                  onClick={() => toggleTab(id)}
                  className={`px-1.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#3B38F2] text-white shadow-2xs"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-white" : "text-[#3B38F2]"}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Rechts: Immer erreichbare Schnellaktionen */}
          <div className="flex items-center gap-1">
            <div className="inline-flex items-center rounded-lg bg-slate-50 border border-slate-200/90 p-0.5">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Rückgängig (Strg+Z)"
                className="p-1 rounded-md text-slate-600 hover:text-slate-950 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title="Wiederherstellen (Strg+Umschalt+Z)"
                className="p-1 rounded-md text-slate-600 hover:text-slate-950 hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Redo2 className="w-3 h-3" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSolutions}
              title={showSolutions ? "Musterlösung ausblenden" : "Musterlösung einblenden"}
              className={`flex items-center gap-1 text-[11px] font-semibold px-1.5 py-1 rounded-lg border transition cursor-pointer whitespace-nowrap ${
                showSolutions
                  ? "bg-indigo-50 text-[#3B38F2] border-indigo-200"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {showSolutions ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>Lösung</span>
            </button>

            <button
              type="button"
              onClick={onRegenerate}
              title="Komplettes Blatt neu generieren"
              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={saveStatus === "saving"}
              onClick={onSaveCloud}
              title={
                !isLoggedIn
                  ? "Kostenlos anmelden & in „Meine Blätter“ speichern"
                  : saveStatus === "saved" && hasSavedId
                  ? "Gespeichert in „Meine Blätter“ (Auto-Save aktiv)"
                  : saveStatus === "error"
                  ? "Speichern fehlgeschlagen – erneut versuchen"
                  : "In „Meine Blätter“ speichern"
              }
              aria-label="Speichern"
              className={`flex items-center gap-1 text-[11px] font-semibold p-1.5 rounded-lg border transition cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                saveStatus === "error"
                  ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                  : saveStatus === "saved" && hasSavedId && isLoggedIn
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                  : "bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/70 hover:text-emerald-800"
              }`}
            >
              {saveStatus === "saving" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
              ) : saveStatus === "saved" && hasSavedId && isLoggedIn ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : saveStatus === "error" ? (
                <Cloud className="w-3.5 h-3.5 text-red-600" />
              ) : (
                <Save className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>

            <button
              type="button"
              onClick={onDownloadDocx}
              title={
                isWordProLocked
                  ? "Bearbeitbarer Word-Export (.docx) – LehrReich Pro"
                  : "Als Microsoft Word (.docx) herunterladen"
              }
              className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-1 rounded-lg bg-indigo-50 text-[#3B38F2] border border-indigo-200 hover:bg-indigo-100 transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Word</span>
              {isWordProLocked && (
                <span className="text-[9px] font-extrabold px-1 py-0.2 rounded bg-amber-400 text-slate-950 leading-tight">
                  PRO
                </span>
              )}
            </button>

            <div className="flex items-center rounded-lg bg-slate-900 p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={onPrint}
                title="Als PDF speichern oder direkt ausdrucken"
                className="flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md text-white hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Drucken</span>
              </button>
              <label
                title="Musterlösung beim Drucken als extra Seite mit ausgeben"
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer select-none transition whitespace-nowrap ${
                  printSolutions
                    ? "bg-indigo-500 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={printSolutions}
                  onChange={(e) => onTogglePrintSolutions(e.target.checked)}
                  className="sr-only"
                />
                <span>+Lsg.</span>
              </label>
            </div>
          </div>
        </div>

        {/* KOMPAKTE SEITEN-SPRUNGLEISTE + EINFÜGE-ZIEL + 1-SEITEN-CHECK */}
        {showSubStrip && (
          <div className="px-2.5 py-1 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
            <div className="flex items-center gap-1 flex-wrap">
              {pageJumpTargets.length > 1 && (
                <>
                  <span className="text-[10px] font-semibold text-slate-400 mr-0.5">Springen:</span>
                  {pageJumpTargets.map((target) => {
                    const isActive = activeJumpId === target.id;
                    return (
                      <button
                        key={target.id}
                        type="button"
                        data-page-jump={target.id}
                        onClick={() => handleJumpToSection(target)}
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                          isActive
                            ? "bg-[#3B38F2] text-white border-[#3B38F2]"
                            : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-[#3B38F2]"
                        }`}
                      >
                        {target.label}
                      </button>
                    );
                  })}
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap ml-auto">
              {activeInsertTargetLabel && (
                <span
                  data-insert-target-badge="true"
                  title="Klicke auf eine beliebige Stelle im Blatt – neue Bilder, Bausteine & Figuren landen genau dort."
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#3B38F2] text-[10.5px] font-semibold whitespace-nowrap"
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  Ziel: {activeInsertTargetLabel}
                </span>
              )}

              {!isPartnerarbeit && pageJumpTargets.length <= 1 && totalPages > 1 && (
                <button
                  type="button"
                  onClick={onFitToOnePage}
                  title="Abstände & Schriftgröße verdichten, damit das Blatt auf 1 DIN-A4-Seite passt"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-indigo-50 border border-amber-200 hover:border-indigo-200 text-amber-800 hover:text-[#3B38F2] text-[10.5px] font-bold transition cursor-pointer whitespace-nowrap"
                >
                  <Minimize2 className="w-3 h-3" />
                  {totalPages} Seiten · Auf 1 Seite
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* SCHWEBENDES POPOVER-PANEL (VERSCHIEBT DAS DIN-A4-BLATT NICHT!) */}
      {activeTab !== null && (
        <div
          data-ribbon-popover={activeTab}
          className="lehrreich-pop-in absolute left-0 right-0 top-full mt-1.5 z-40 rounded-2xl border border-slate-200/95 bg-white shadow-xl shadow-slate-900/10 overflow-hidden"
        >
          <div className="px-3.5 py-1.5 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-bold text-slate-700 truncate">
                {TAB_TITLES[activeTab]}
              </span>
              {(activeTab === "einfuegen" || activeTab === "formen") && activeInsertTargetLabel && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-[#3B38F2] text-[10px] font-semibold whitespace-nowrap">
                  <MapPin className="w-2.5 h-2.5" />
                  Ziel: {activeInsertTargetLabel}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab(null)}
              title="Werkzeug-Panel schließen (Esc)"
              aria-label="Panel schließen"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

      {/* AKTIVES RIBBON-PANEL */}
      {activeTab === "layout" && (
        <div className="px-3 py-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-white text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Gruppe: Schriftgröße */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-400">Größe</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                {(
                  [
                    { id: "klein", label: "S" },
                    { id: "standard", label: "M" },
                    { id: "gross", label: "L" },
                  ] as const
                ).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onChangeFontSize(sz.id)}
                    title={`Schriftgröße: ${sz.id}`}
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      fontSizeMode === sz.id
                        ? "bg-white text-[#3B38F2] shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            {onChangeSpacingMode && (
              <>
                <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" />
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-slate-400">Abstand</span>
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                    {(
                      [
                        { id: "eng", label: "Eng" },
                        { id: "normal", label: "Normal" },
                        { id: "luftig", label: "Luftig" },
                      ] as const
                    ).map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onChangeSpacingMode(sp.id)}
                        title={`Gesamtabstand: ${sp.label} (einzelne Aufgaben lassen sich zusätzlich direkt am Blatt hoch-/runterziehen)`}
                        className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                          spacingMode === sp.id
                            ? "bg-white text-[#3B38F2] shadow-2xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {onChangeLineHeightMode && (
              <select
                value={lineHeightMode}
                onChange={(e) => onChangeLineHeightMode(e.target.value as LineHeightMode)}
                title="Zeilenabstand innerhalb von Texten & Aufgaben"
                aria-label="Zeilenabstand"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 focus:border-[#3B38F2] focus:outline-none cursor-pointer"
              >
                <option value="eng">Zeilen: 1,25</option>
                <option value="normal">Zeilen: 1,5</option>
                <option value="weit">Zeilen: 1,8</option>
                <option value="sehr_weit">Zeilen: 2,0</option>
              </select>
            )}

            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" />

            {/* Gruppe: Schriftart (6 Lehrer-Schriften) */}
            <select
              value={fontStyle}
              onChange={(e) => onChangeFontStyle(e.target.value as WorksheetFontStyle)}
              title="Schriftart fürs Arbeitsblatt"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 focus:border-[#3B38F2] focus:outline-none cursor-pointer"
            >
              <option value="sans">Modern (Sans)</option>
              <option value="grundschule">Schulschrift (GS)</option>
              <option value="freundlich">Rund & Klar</option>
              <option value="serif">Klassisch (Serif)</option>
              <option value="hand">Handschrift</option>
              <option value="mono">Schreibmaschine</option>
            </select>

            {/* Gruppe: Text-Formatierung (Fett, Kursiv, Unterstrichen, Durchgestrichen) */}
            {onFormatText && (
              <div
                className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 gap-0.5"
                title="Text im Arbeitsblatt markieren und formatieren"
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatText("bold");
                  }}
                  title="Fett (Strg+B)"
                  aria-label="Fett"
                  className="w-6 h-5.5 rounded-md text-[11px] font-extrabold text-slate-700 hover:bg-white hover:text-[#3B38F2] hover:shadow-2xs transition cursor-pointer flex items-center justify-center"
                >
                  B
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatText("italic");
                  }}
                  title="Kursiv (Strg+I)"
                  aria-label="Kursiv"
                  className="w-6 h-5.5 rounded-md text-[11px] italic font-serif font-bold text-slate-700 hover:bg-white hover:text-[#3B38F2] hover:shadow-2xs transition cursor-pointer flex items-center justify-center"
                >
                  I
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatText("underline");
                  }}
                  title="Unterstrichen (Strg+U)"
                  aria-label="Unterstrichen"
                  className="w-6 h-5.5 rounded-md text-[11px] underline font-semibold text-slate-700 hover:bg-white hover:text-[#3B38F2] hover:shadow-2xs transition cursor-pointer flex items-center justify-center"
                >
                  U
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onFormatText("strikeThrough");
                  }}
                  title="Durchgestrichen (Strg+Umschalt+X)"
                  aria-label="Durchgestrichen"
                  className="w-6 h-5.5 rounded-md text-[11px] line-through font-semibold text-slate-700 hover:bg-white hover:text-[#3B38F2] hover:shadow-2xs transition cursor-pointer flex items-center justify-center"
                >
                  S
                </button>
              </div>
            )}

            {/* Gruppe: Text-Ausrichtung (Links, Mitte, Rechts, Blocksatz) */}
            {onChangeTextAlign && (
              <div
                className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 gap-0.5"
                title="Textausrichtung des angeklickten Textblocks"
              >
                {(
                  [
                    { id: "left", label: "Linksbündig", Icon: AlignLeft },
                    { id: "center", label: "Zentriert", Icon: AlignCenter },
                    { id: "right", label: "Rechtsbündig", Icon: AlignRight },
                    { id: "justify", label: "Blocksatz", Icon: AlignJustify },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChangeTextAlign(id);
                    }}
                    title={label}
                    aria-label={label}
                    className={`w-6 h-5.5 rounded-md transition cursor-pointer flex items-center justify-center ${
                      activeTextAlign === id
                        ? "bg-white text-[#3B38F2] shadow-2xs"
                        : "text-slate-600 hover:bg-white hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            )}

            {/* Gruppe: Antwort-Papier */}
            <select
              value={answerStyle}
              onChange={(e) =>
                onChangeAnswerStyle(
                  e.target.value as "linien" | "karo" | "grundschule_lineatur" | "blanko"
                )
              }
              title="Antwort-Papier"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 focus:border-[#3B38F2] focus:outline-none cursor-pointer"
            >
              <option value="linien">Linien</option>
              <option value="karo">Karo</option>
              <option value="grundschule_lineatur">Lineatur Kl. 1–2</option>
              <option value="blanko">Blanko</option>
            </select>

            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block" />

            {/* Optionale Toggles: AFB & Silbenschrift */}
            <button
              type="button"
              onClick={() => onToggleShowAfb(!showAfb)}
              title="Anforderungsbereiche [AFB I–III] rechts neben den Aufgaben anzeigen oder ausblenden"
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                showAfb
                  ? "bg-indigo-50 text-[#3B38F2] border-indigo-200"
                  : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
              }`}
            >
              AFB {showAfb ? "an" : "aus"}
            </button>

            <button
              type="button"
              onClick={() => onToggleSyllableColors(!syllableColors)}
              title="Zweifarbige Silbenschrift (Blau/Rot) für Grundschule & Erstleser"
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                syllableColors
                  ? "bg-blue-50 border-blue-300 text-slate-900"
                  : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
              }`}
            >
              <span className="text-blue-700 font-bold">Sil</span>
              <span className="text-red-600 font-bold">ben</span>
            </button>

            <span className="h-4 w-px bg-slate-200 hidden md:inline-block" />

            {/* Gruppe: Farben (Papier + Akzent kompakt) */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1" title="Blattfarbe">
                {Object.entries(paperColors).map(([key, val]) => (
                  <button
                    key={key}
                    type="button"
                    title={`Papier: ${val.name}`}
                    onClick={() => onChangePaperColor(key)}
                    style={{ backgroundColor: val.swatch }}
                    className={`w-4 h-4 rounded-full border border-slate-300 transition cursor-pointer ${
                      paperColorKey === key
                        ? "ring-2 ring-offset-1 ring-[#3B38F2] scale-110"
                        : "hover:scale-105"
                    }`}
                  />
                ))}
              </div>
              <span className="h-3.5 w-px bg-slate-200" />
              <div className="flex items-center gap-1" title="Akzentfarbe">
                {Object.entries(accentThemes).map(([key, val]) => (
                  <button
                    key={key}
                    type="button"
                    title={`Akzent: ${val.name}`}
                    onClick={() => onChangeAccent(key)}
                    style={{ backgroundColor: val.hex }}
                    className={`w-4 h-4 rounded-full transition cursor-pointer ${
                      accentKey === key
                        ? "ring-2 ring-offset-1 ring-slate-900 scale-110"
                        : "opacity-80 hover:opacity-100 hover:scale-105"
                    }`}
                  />
                ))}
                {onChangeCustomAccent && (
                  <label
                    title="Eigene Akzentfarbe wählen (Farbkreis)"
                    style={{
                      background:
                        accentKey === "custom"
                          ? customAccentHex
                          : "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
                    }}
                    className={`relative w-4 h-4 rounded-full border border-slate-300 transition cursor-pointer inline-flex items-center justify-center ${
                      accentKey === "custom"
                        ? "ring-2 ring-offset-1 ring-slate-900 scale-110"
                        : "opacity-85 hover:opacity-100 hover:scale-105"
                    }`}
                  >
                    <input
                      type="color"
                      aria-label="Eigene Akzentfarbe wählen"
                      value={customAccentHex}
                      onChange={(e) => onChangeCustomAccent(e.target.value)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Seitenstatus-Badge + Auf-1-Seite-Einpasser */}
          <div className="shrink-0 flex items-center gap-1.5">
            {hasCustomSpacing && onResetAllSpacing && (
              <button
                type="button"
                onClick={onResetAllSpacing}
                title="Alle händisch verschobenen Abstände auf Standard zurücksetzen"
                className="inline-flex items-center gap-1 font-semibold text-[11px] text-slate-600 hover:text-[#3B38F2] bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 px-2 py-0.5 rounded-full transition cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Abstände
              </button>
            )}
            {isPartnerarbeit ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-[#3B38F2] bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full whitespace-nowrap">
                2 Seiten · A & B
              </span>
            ) : totalPages === 1 ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                ✓ 1 DIN-A4-Seite{compactMode ? " · Kompakt" : ""}
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full whitespace-nowrap">
                  {totalPages} DIN-A4-Seiten
                </span>
                <button
                  type="button"
                  onClick={onFitToOnePage}
                  title="Abstände, Schriftgröße & Schreibzeilen deutlich verdichten, damit das Blatt auf 1 DIN-A4-Seite passt"
                  className={`inline-flex items-center gap-1 font-bold text-[11px] px-2.5 py-0.5 rounded-full border transition cursor-pointer whitespace-nowrap ${
                    compactMode
                      ? "bg-[#3B38F2] text-white border-[#3B38F2] hover:opacity-95"
                      : "text-[#3B38F2] bg-indigo-50 hover:bg-indigo-100 border-indigo-200"
                  }`}
                >
                  <Minimize2 className="w-3 h-3" />
                  {compactMode ? "Noch kompakter" : "Auf 1 Seite"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === "einfuegen" && (
        <div className="px-3.5 py-3 bg-white space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Klicke zuerst auf die gewünschte Stelle im Blatt – der Baustein landet direkt dort.
            </span>
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                data-insert-search="true"
                value={insertQuery}
                onChange={(e) => setInsertQuery(e.target.value)}
                placeholder="Baustein suchen (z. B. QR, Merksatz, Zeitstrahl)..."
                className="pl-7 pr-7 py-1 w-56 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#3B38F2] focus:outline-none"
              />
              {insertQuery && (
                <button
                  type="button"
                  onClick={() => setInsertQuery("")}
                  className="absolute right-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {!showImageUploadTile && filteredInsertBlocks.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              Kein Baustein für „{insertQuery}“ gefunden.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-1.5">
              {/* Bild hochladen Kachel */}
              {showImageUploadTile && (
                <label className="group flex flex-col items-center justify-center text-center p-2 rounded-xl border border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100/80 text-[#3B38F2] transition cursor-pointer">
                  <ImagePlus className="w-4 h-4 mb-1" />
                  <span className="text-[11px] font-bold leading-tight">Bild</span>
                  <span className="text-[9px] text-indigo-600/80 leading-tight">Hochladen</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onInsertImageFile}
                    className="hidden"
                  />
                </label>
              )}

              {filteredInsertBlocks.map(({ type, label, sub, title, Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onAddSheetObject(type, title)}
                  className="group flex flex-col items-center justify-center text-center p-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-indigo-50/60 hover:border-indigo-200 transition cursor-pointer"
                >
                  <Icon className="w-4 h-4 mb-1 text-slate-600 group-hover:text-[#3B38F2] transition" />
                  <span className="text-[11px] font-semibold text-slate-800 group-hover:text-[#3B38F2] leading-tight">
                    {label}
                  </span>
                  <span className="text-[9px] text-slate-400 leading-tight mt-0.5">{sub}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "formen" && (
        <div className="px-3.5 py-3 bg-white space-y-2.5">
          {/* ZULETZT VERWENDET – 1-Klick-Zugriff fürs schnelle Stempeln auf mehreren Seiten */}
          {recentDecoItems.length > 0 && !shapeQuery.trim() && (
            <div
              data-recent-deco-strip="true"
              className="flex items-center gap-1.5 pb-2 border-b border-slate-100 overflow-x-auto"
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400 shrink-0 mr-0.5">
                <History className="w-3 h-3" />
                Zuletzt:
              </span>
              {recentDecoItems.map((item) => (
                <button
                  key={`recent-${item.id}`}
                  type="button"
                  draggable
                  title={`${item.label} erneut einfügen`}
                  onDragStart={(e) => {
                    recordRecentDeco(item);
                    e.dataTransfer.setData("application/lehrreich-deco", JSON.stringify(item));
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => {
                    recordRecentDeco(item);
                    onClickDecoItem(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-indigo-100 bg-indigo-50/50 hover:bg-indigo-100/80 hover:border-[#3B38F2]/50 transition cursor-grab active:cursor-grabbing shrink-0"
                >
                  <span className="h-4 flex items-center justify-center scale-75">
                    {renderDecoPreview(item)}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Kategorie-Pills & Suchfeld (wie PowerPoint / Canva Elemente) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              {SHAPE_CATEGORIES.map((cat) => {
                const active = !shapeQuery.trim() && shapeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setShapeQuery("");
                      setShapeCategory(cat.id);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={shapeQuery}
                onChange={(e) => setShapeQuery(e.target.value)}
                placeholder="Suchen (z. B. Pfeil, Schere, Würfel)..."
                className="pl-7 pr-7 py-1 w-52 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#3B38F2] focus:outline-none"
              />
              {shapeQuery && (
                <button
                  type="button"
                  onClick={() => setShapeQuery("")}
                  className="absolute right-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* PowerPoint / Canva Element-Kacheln */}
          {filteredDecoItems.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              Keine Form oder kein Icon für „{shapeQuery}“ gefunden.
            </p>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5 max-h-44 overflow-y-auto pr-1">
              {filteredDecoItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  title={`${item.label} – klicken oder aufs Blatt ziehen`}
                  onDragStart={(e) => {
                    recordRecentDeco(item);
                    e.dataTransfer.setData("application/lehrreich-deco", JSON.stringify(item));
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => {
                    recordRecentDeco(item);
                    onClickDecoItem(item);
                  }}
                  className="group flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-indigo-50/70 hover:border-[#3B38F2]/60 transition cursor-grab active:cursor-grabbing"
                >
                  <div className="h-6 flex items-center justify-center group-hover:scale-110 transition-transform">
                    {renderDecoPreview(item)}
                  </div>
                  <span className="text-[10px] font-medium text-slate-600 group-hover:text-[#3B38F2] truncate w-full text-center leading-tight">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          <p className="text-[10px] text-slate-400 flex items-center justify-between gap-2 flex-wrap">
            <span>Tipp: Pfeiltasten verschieben ausgewählte Figuren präzise (Umschalt = 5 mm), Strg+D dupliziert, Entf löscht.</span>
            <span>Klick ins Blatt setzt den Einfügepunkt</span>
          </p>
        </div>
      )}

      {activeTab === "ki" && (
        <div className="px-3.5 py-3 border-t border-slate-100 bg-white space-y-2">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-2 flex-1 rounded-xl border border-indigo-200/80 bg-indigo-50/30 px-3 py-1.5 focus-within:bg-white focus-within:border-[#3B38F2] transition">
              <Sparkles className="w-3.5 h-3.5 text-[#3B38F2] shrink-0" />
              <input
                type="text"
                value={editPrompt}
                onChange={(e) => onChangeEditPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onRunEditWorksheet();
                  }
                }}
                placeholder="Blatt per Prompt anpassen (z. B. ‚Aufgabe 2 leichter‘, ‚3 Aufgaben ergänzen‘, ‚Lückentext einbauen‘)..."
                className="w-full text-xs text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => onRunEditWorksheet()}
              disabled={isEditingSheet || !editPrompt.trim()}
              className="px-4 py-2 rounded-xl bg-[#3B38F2] text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 transition cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
            >
              {isEditingSheet ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Passt an...
                </>
              ) : (
                "Anpassen"
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-400">Schnellbefehle:</span>
            {QUICK_AI_PROMPTS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isEditingSheet}
                onClick={() => {
                  onChangeEditPrompt(preset);
                  onRunEditWorksheet(preset);
                }}
                className="px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-[#3B38F2] text-[10px] font-medium text-slate-600 transition cursor-pointer disabled:opacity-40"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTab === "extras" && (
        <div className="px-3.5 py-3 border-t border-slate-100 bg-white grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. AUSSCHNEIDBARE TIPP-KARTEN */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Scissors className="w-3.5 h-3.5 text-[#3B38F2]" />
                <span>Tipp-Karten zum Ausschneiden</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Erstellt zu jeder Aufgabe gestufte Hilfekarten (Denkanstoß + konkrete Hilfe) mit
                Schnittlinien fürs Lehrerpult.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingExtras !== null}
              onClick={onGenerateTippKarten}
              className="w-full py-1.5 px-3 rounded-lg bg-[#3B38F2] hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {loadingExtras === "tippkarten" ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Erstelle Tipp-Karten...
                </>
              ) : (
                <>
                  <Scissors className="w-3.5 h-3.5" />
                  {hasTippKarten ? "Tipp-Karten neu erstellen" : "Tipp-Karten generieren"}
                </>
              )}
            </button>
          </div>

          {/* 2. STUNDENVERLAUFSPLANUNG */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ClipboardList className="w-3.5 h-3.5 text-[#3B38F2]" />
                <span>Stundenverlaufsplanung</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                Passender Unterrichtsentwurf (Phasen, Zeiten, Sozialformen, Differenzierung &
                Tafelbild) direkt zum Blatt.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {([45, 60, 90] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={loadingExtras !== null}
                  onClick={() => onGenerateStundenverlauf(mins)}
                  className="py-1.5 px-2 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-[#3B38F2] text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-50"
                >
                  {loadingExtras === "stundenverlauf" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span>{hasStundenverlauf ? `↻ ${mins}m` : `${mins} Min.`}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* 3. SCHUL-KOPFZEILE & EIGENES SCHULLOGO */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Building2 className="w-3.5 h-3.5 text-[#3B38F2]" />
                <span>Schul-Kopfzeile & Logo</span>
              </div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={schoolProfile.enabled}
                  onChange={(e) =>
                    onChangeSchoolProfile({ ...schoolProfile, enabled: e.target.checked })
                  }
                  className="accent-[#3B38F2]"
                />
                Anzeigen
              </label>
            </div>

            <div className="space-y-1.5">
              <input
                type="text"
                value={schoolProfile.schoolName}
                onChange={(e) =>
                  onChangeSchoolProfile({
                    ...schoolProfile,
                    enabled: true,
                    schoolName: e.target.value,
                  })
                }
                placeholder="Schulname (z. B. Humboldt-Gymnasium)"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-[#3B38F2] focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={schoolProfile.teacherShort}
                  onChange={(e) =>
                    onChangeSchoolProfile({
                      ...schoolProfile,
                      enabled: true,
                      teacherShort: e.target.value,
                    })
                  }
                  placeholder="Kürzel / Fachbereich (z. B. Hr. Yaghy)"
                  className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:border-[#3B38F2] focus:outline-none"
                />
                <label className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-[#3B38F2] text-[10px] font-semibold cursor-pointer transition">
                  <ImagePlus className="w-3 h-3" />
                  <span>{schoolProfile.logoDataUrl ? "Neu" : "Logo"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={onUploadSchoolLogo}
                    className="hidden"
                  />
                </label>
                {schoolProfile.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSchoolProfile({ ...schoolProfile, logoDataUrl: null })
                    }
                    title="Schullogo entfernen"
                    className="p-1 rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
}
