"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  REGIONS,
  CURRICULUM_SUBJECTS,
  NIVEAUSTUFEN,
  getAufgabentypenForFach,
  getDefaultAufgabentypenForFach,
  getAvailableGrades,
  getSchulformConfig,
  clampGradeForSchulform,
  getSubjectsForContext,
  getCurriculumTopicsForRegion,
} from "../../data/berlinCurriculum";
import {
  SHAPE_COLOR_PALETTE,
  LUCIDE_ICON_MAP,
  renderShapeSvg,
  type FloatingSticker,
  type DecoItemDef,
} from "../../data/shapesAndIcons";
import WorksheetRibbon, {
  type InsertedObjectType,
  type SchoolProfile,
  type PageBorderStyle,
  type WorksheetFontStyle,
  type LineHeightMode,
  type TextAlignMode,
  type PageJumpTarget,
} from "../../components/WorksheetRibbon";
import LessonExtrasPanel, {
  type TippKarte,
  type StundenverlaufData,
} from "../../components/LessonExtrasPanel";
import GroupWorkPreview, {
  type GroupSheetData,
  type GroupSicherungData,
} from "../../components/GroupWorkPreview";
import QrCodeBlock from "../../components/QrCodeBlock";
import { splitGermanWord } from "../../utils/syllables";
import {
  compressImageFile,
  prepareDataUrlForDocx,
  generateQrCodePngBytes,
} from "../../utils/imageHelpers";
import { SITE_CONFIG } from "../../data/siteConfig";
import UpgradeModal, {
  type BillingClientState,
  type UpgradeTriggerReason,
} from "../../components/UpgradeModal";
import { supabase } from "../../utils/supabase";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ImageRun,
} from "docx";
import {
  Sparkles,
  CheckSquare,
  FileText,
  BookOpen,
  Layers,
  Loader2,
  Upload,
  X,
  Cloud,
  Trash2,
  LogIn,
  LogOut,
  FolderOpen,
  Folder,
  FolderPlus,
  Check,
  Award,
  Crown,
  Palette,
  MapPin,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  ArrowUp,
  ArrowDown,
  Wand2,
  SlidersHorizontal,
  Users,
  Lightbulb,
  Search,
  Copy,
  GripVertical,
  Pencil,
  Printer,
  MessageSquare,
  MoveVertical,
  RotateCcw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
} from "lucide-react";

interface InsertedObject {
  id: string;
  sheet?: string;
  type: InsertedObjectType;
  title: string;
  imageUrl?: string;
  imageWidth?: "max-w-xs" | "max-w-md" | "w-full";
  imageWidthPct?: number;
  imageShape?: "rounded" | "square" | "circle";
  imageAlign?: "left" | "center" | "right";
  imageFloat?: boolean;
  floatX?: number;
  floatY?: number;
  offsetY?: number;
  placement?: "top" | "bottom";
  afterTask?: number;
  qrUrl?: string;
  dotsFilled?: number[];
  tableHeaders?: string[];
  tableRows?: string[][];
  tableHasHeader?: boolean;
  tableTallRows?: boolean;
}

type SprachniveauKey =
  | "leichte_sprache"
  | "einfache_sprache"
  | "standardsprache"
  | "gehobene_sprache"
  | "fachsprache";

const SPRACHNIVEAU_STUFEN: Array<{
  level: 1 | 2 | 3 | 4 | 5;
  key: SprachniveauKey;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  {
    level: 1,
    key: "leichte_sprache",
    label: "Leichte Sprache",
    shortLabel: "Leicht",
    desc: "Leselevel Kl. 2–4: sehr kurze Hauptsätze (max. 8–10 Wörter), ein Gedanke pro Satz, Fachwörter sofort erklärt.",
  },
  {
    level: 2,
    key: "einfache_sprache",
    label: "Einfache Sprache",
    shortLabel: "Einfach",
    desc: "DaZ- & förderfreundlich: klare Alltagssprache, kurze Sätze ohne Schachtelsätze und hilfreiche Worterklärungen.",
  },
  {
    level: 3,
    key: "standardsprache",
    label: "Standardsprache",
    shortLabel: "Standard",
    desc: "Altersgerechtes, klares Unterrichtsdeutsch passend zur gewählten Klassenstufe und Schulform.",
  },
  {
    level: 4,
    key: "gehobene_sprache",
    label: "Gehobene Sprache",
    shortLabel: "Gehoben",
    desc: "Differenziertes Bildungsdeutsch mit präzisem Ausdruck, logischen Verknüpfungen und anspruchsvollerem Satzbau.",
  },
  {
    level: 5,
    key: "fachsprache",
    label: "Fachsprache",
    shortLabel: "Fach",
    desc: "Präzise fachwissenschaftliche Terminologie und hohe analytische Dichte (Oberstufen- / Abiturniveau).",
  },
];

interface Aufgabe {
  nummer: number;
  anforderungsbereich: string;
  typ: string;
  punkte?: number;
  text: string;
  schreiblinien: number;
  spacingTop?: number;
  textAlign?: TextAlignMode;
}

interface Loesung {
  nummer: number;
  loesung: string;
}

interface PartnerBData {
  untertitel?: string;
  materialTyp?: "none" | "text" | "infobox" | "tabelle";
  infoboxTitel?: string;
  einstiegstext: string;
  tabelle?: {
    spalten: string[];
    zeilen: string[][];
  };
  wortliste?: string[];
  aufgaben: Aufgabe[];
  headerSpacingTop?: number;
  subtitleSpacingTop?: number;
  titleSpacingTop?: number;
  materialSpacingTop?: number;
  wortlisteSpacingTop?: number;
  subtitleAlign?: TextAlignMode;
  titleAlign?: TextAlignMode;
  ablaufHinweis?: string;
  ablaufTitel?: string;
  ablaufHideEmoji?: boolean;
  ablaufSpacingTop?: number;
  ablaufAlign?: TextAlignMode;
  materialAlign?: TextAlignMode;
}

type LayoutTemplateType = "modern" | "klassisch" | "grundschule";
type FontStyle = WorksheetFontStyle;
type AnswerStyle = "linien" | "karo" | "grundschule_lineatur" | "blanko";
type MaterialFormatType = "text" | "none" | "infobox" | "tabelle";
type SpacingMode = "eng" | "normal" | "luftig";

interface StudioStateSnapshot {
  insertedObjects: InsertedObject[];
  floatingStickers: FloatingSticker[];
  layoutTemplate: LayoutTemplateType;
  accentKey: string;
  paperColorKey: string;
  textColorKey: string;
  fontStyle: FontStyle;
  fontSizeMode: "klein" | "standard" | "gross";
  answerStyle: AnswerStyle;
  showCuteShapes: boolean;
  showAfb?: boolean;
  syllableColors?: boolean;
  pageBorderStyle?: PageBorderStyle;
  folder?: string;
  customAccentHex?: string;
  compactMode?: boolean;
  spacingMode?: SpacingMode;
  lineHeightMode?: LineHeightMode;
}

interface WorksheetData {
  titel: string;
  untertitel: string;
  materialTyp?: "none" | "text" | "infobox" | "tabelle";
  infoboxTitel?: string;
  einstiegstext: string;
  tabelle?: {
    spalten: string[];
    zeilen: string[][];
  };
  wortliste?: string[];
  aufgaben: Aufgabe[];
  musterloesung: Loesung[];
  ablaufHinweis?: string;
  ablaufTitel?: string;
  ablaufHideEmoji?: boolean;
  headerSpacingTop?: number;
  subtitleSpacingTop?: number;
  titleSpacingTop?: number;
  ablaufSpacingTop?: number;
  materialSpacingTop?: number;
  wortlisteSpacingTop?: number;
  footerSpacingTop?: number;
  subtitleAlign?: TextAlignMode;
  titleAlign?: TextAlignMode;
  ablaufAlign?: TextAlignMode;
  materialAlign?: TextAlignMode;
  wortlisteAlign?: TextAlignMode;
  isPartnerarbeit?: boolean;
  partnerModus?: string;
  partnerB?: PartnerBData;
  isGruppenarbeit?: boolean;
  gruppenModus?: string;
  gruppen?: GroupSheetData[];
  sicherung?: GroupSicherungData;
  // Eingefrorene Metadaten zum Zeitpunkt der Generierung (Snapshot)
  meta?: {
    fach: string;
    klassenstufe: string;
    regionLabel: string;
    isExam: boolean;
    headerBadge: string;
    fieldRight1: string;
    fieldRight2: string;
  };
  // Vollständiger Design-, Objekt- & Icon-Stand für Cloud-Speichern & Entwürfe
  studioState?: StudioStateSnapshot;
  // Unterrichts-Extras (Tipp-Karten & Stundenverlauf)
  tippKarten?: TippKarte[];
  stundenverlauf?: StundenverlaufData;
}

interface SavedWorksheet {
  id: string;
  created_at: string;
  title: string;
  subject: string;
  grade: string;
  region: string;
  data: WorksheetData;
}

const ACCENT_THEMES: Record<
  string,
  { name: string; hex: string; badgeBg: string; badgeText: string; border: string; softBg: string }
> = {
  petrol: {
    name: "Studio-Petrol",
    hex: "#0F4C5C",
    badgeBg: "bg-[#E8F2F4]",
    badgeText: "text-[#0F4C5C]",
    border: "border-[#0F4C5C]",
    softBg: "bg-[#F3F8F9]",
  },
  anthrazit: {
    name: "Anthrazit",
    hex: "#141A1D",
    badgeBg: "bg-[#EFECE4]",
    badgeText: "text-[#141A1D]",
    border: "border-[#141A1D]",
    softBg: "bg-[#F7F5F0]",
  },
  ocker: {
    name: "Ocker",
    hex: "#B5791E",
    badgeBg: "bg-[#FBF3E2]",
    badgeText: "text-[#8A5B10]",
    border: "border-[#B5791E]",
    softBg: "bg-[#FDF9F0]",
  },
  smaragd: {
    name: "Tannengrün",
    hex: "#1B5E4A",
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-900",
    border: "border-emerald-800",
    softBg: "bg-emerald-50/50",
  },
  terrakotta: {
    name: "Terrakotta",
    hex: "#B45309",
    badgeBg: "bg-amber-100",
    badgeText: "text-amber-800",
    border: "border-amber-700",
    softBg: "bg-amber-50/50",
  },
  beere: {
    name: "Beere",
    hex: "#9F1239",
    badgeBg: "bg-rose-100",
    badgeText: "text-rose-800",
    border: "border-rose-700",
    softBg: "bg-rose-50/50",
  },
  marine: {
    name: "Marineblau",
    hex: "#1D4ED8",
    badgeBg: "bg-blue-100",
    badgeText: "text-blue-800",
    border: "border-blue-700",
    softBg: "bg-blue-50/50",
  },
  kobalt: {
    name: "Indigo",
    hex: "#3B38F2",
    badgeBg: "bg-indigo-100",
    badgeText: "text-[#3B38F2]",
    border: "border-[#3B38F2]",
    softBg: "bg-indigo-50/50",
  },
};

const PAPER_COLORS: Record<string, { name: string; hex: string; swatch: string }> = {
  weiss: { name: "Reinweiß", hex: "#FFFFFF", swatch: "#FFFFFF" },
  creme: { name: "Warmes Creme", hex: "#FFFDF5", swatch: "#FEF3C7" },
  himmelblau: { name: "Himmelblau", hex: "#F0F9FF", swatch: "#BAE6FD" },
  mint: { name: "Pastell-Mint", hex: "#F0FDF4", swatch: "#BBF7D0" },
  sonne: { name: "Sonnengelb", hex: "#FEFCE8", swatch: "#FEF08A" },
  rose: { name: "Zartes Rosé", hex: "#FFF1F2", swatch: "#FECDD3" },
  lavendel: { name: "Sanftes Lavendel", hex: "#F5F3FF", swatch: "#DDD6FE" },
  zartgrau: { name: "Helles Papiergrau", hex: "#F8FAFC", swatch: "#E2E8F0" },
};

const TEXT_COLORS: Record<string, { name: string; hex: string }> = {
  schwarz: { name: "Tiefschwarz", hex: "#0F172A" },
  fueller: { name: "Füller-Blau", hex: "#1E3A8A" },
  waldgruen: { name: "Waldgrün", hex: "#064E3B" },
  pflaume: { name: "Pflaume", hex: "#581C87" },
  schoko: { name: "Warmbraun", hex: "#451A03" },
};

const MATERIAL_LABELS: Record<MaterialFormatType, string> = {
  none: "Ohne Text",
  text: "Sachtext",
  infobox: "Merkkasten",
  tabelle: "Tabelle",
};

const ANSWER_LABELS: Record<AnswerStyle, string> = {
  linien: "Linien",
  karo: "Karopapier",
  grundschule_lineatur: "Lineatur Kl. 1–2",
  blanko: "Blanko",
};

const TEMPLATE_LABELS: Record<LayoutTemplateType, string> = {
  modern: "Modern",
  grundschule: "Grundschule",
  klassisch: "Klassisch / Exam",
};

function renderSyllableSegment(segment: string, keyPrefix: string) {
  const tokens = segment.split(/([A-Za-zÄÖÜäöüß]+)/g);
  return tokens.map((tok, tIdx) => {
    if (!tok || !/[A-Za-zÄÖÜäöüß]/.test(tok)) {
      return <React.Fragment key={`${keyPrefix}-${tIdx}`}>{tok}</React.Fragment>;
    }
    const syls = splitGermanWord(tok);
    if (syls.length <= 1) {
      return (
        <span key={`${keyPrefix}-${tIdx}`} style={{ color: "#1D4ED8" }}>
          {tok}
        </span>
      );
    }
    return (
      <span key={`${keyPrefix}-${tIdx}`}>
        {syls.map((s, sIdx) => (
          <span
            key={sIdx}
            style={{ color: sIdx % 2 === 0 ? "#1D4ED8" : "#DC2626" }}
          >
            {s}
          </span>
        ))}
      </span>
    );
  });
}

type InlineStyleFlags = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
};

type InlineToken = InlineStyleFlags & { text: string };

const INLINE_FORMAT_REGEX =
  /(\*\*[^\s*](?:[\s\S]*?[^\s*])?\*\*|~~[^\s~](?:[\s\S]*?[^\s~])?~~|__[^\s_](?:[\s\S]*?[^\s_])?__|\*[^\s*](?:[^*]*?[^\s*])?\*)/;

function parseInlineTokens(input: string, inherited: InlineStyleFlags = {}): InlineToken[] {
  if (!input) return [];
  const tokens: InlineToken[] = [];
  let rest = input;

  while (rest.length > 0) {
    const match = INLINE_FORMAT_REGEX.exec(rest);
    if (!match || match.index === undefined) {
      tokens.push({ text: rest, ...inherited });
      break;
    }
    if (match.index > 0) {
      tokens.push({ text: rest.slice(0, match.index), ...inherited });
    }
    const full = match[0];
    if (full.startsWith("**") && full.endsWith("**")) {
      tokens.push(...parseInlineTokens(full.slice(2, -2), { ...inherited, bold: true }));
    } else if (full.startsWith("~~") && full.endsWith("~~")) {
      tokens.push(...parseInlineTokens(full.slice(2, -2), { ...inherited, strike: true }));
    } else if (full.startsWith("__") && full.endsWith("__")) {
      tokens.push(...parseInlineTokens(full.slice(2, -2), { ...inherited, underline: true }));
    } else if (full.startsWith("*") && full.endsWith("*")) {
      tokens.push(...parseInlineTokens(full.slice(1, -1), { ...inherited, italic: true }));
    } else {
      tokens.push({ text: full, ...inherited });
    }
    rest = rest.slice(match.index + full.length);
  }
  return tokens;
}

function wrapWithPreservedSpaces(content: string, marker: string): string {
  if (!content.trim()) return content;
  const lead = content.match(/^\s*/)?.[0] ?? "";
  const trail = content.match(/\s*$/)?.[0] ?? "";
  const core = content.slice(lead.length, content.length - trail.length);
  if (!core) return content;
  return `${lead}${marker}${core}${marker}${trail}`;
}

function domToFormattedMarkup(root: HTMLElement | null): string {
  if (!root) return "";
  const serializeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || "").replace(/\u00A0/g, " ");
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as HTMLElement;
    if (el.dataset.taskNumber === "true") return "";

    const tag = el.tagName.toUpperCase();
    if (tag === "BR") return "\n";

    let inner = "";
    el.childNodes.forEach((child, idx) => {
      const childEl = child.nodeType === Node.ELEMENT_NODE ? (child as HTMLElement) : null;
      const isBlockChild =
        childEl && ["DIV", "P", "LI"].includes(childEl.tagName.toUpperCase());
      if (isBlockChild && idx > 0 && inner.length > 0 && !inner.endsWith("\n")) {
        inner += "\n";
      }
      inner += serializeNode(child);
    });

    const st = el.style;
    const fw = st?.fontWeight || "";
    const isBold =
      tag === "B" ||
      tag === "STRONG" ||
      fw === "bold" ||
      fw === "bolder" ||
      (Number(fw) >= 600 && !Number.isNaN(Number(fw)));
    const isItalic = tag === "I" || tag === "EM" || st?.fontStyle === "italic";
    const td = `${st?.textDecoration || ""} ${st?.textDecorationLine || ""}`;
    const isStrike =
      tag === "S" || tag === "STRIKE" || tag === "DEL" || td.includes("line-through");
    const isUnderline = tag === "U" || td.includes("underline");

    let out = inner;
    if (isUnderline) out = wrapWithPreservedSpaces(out, "__");
    if (isStrike) out = wrapWithPreservedSpaces(out, "~~");
    if (isItalic) out = wrapWithPreservedSpaces(out, "*");
    if (isBold) out = wrapWithPreservedSpaces(out, "**");
    return out;
  };

  let result = "";
  root.childNodes.forEach((child, idx) => {
    const childEl = child.nodeType === Node.ELEMENT_NODE ? (child as HTMLElement) : null;
    const isBlockChild = childEl && ["DIV", "P", "LI"].includes(childEl.tagName.toUpperCase());
    if (isBlockChild && idx > 0 && result.length > 0 && !result.endsWith("\n")) {
      result += "\n";
    }
    result += serializeNode(child);
  });
  return result.replace(/\n+$/, "").trim();
}

function renderFormattedText(text: string, useSyllables = false) {
  const normalized = text
    .replace(/\\n/g, "\n")
    .replace(/\s+(?=[a-e]\)\s)/g, "\n")
    .replace(/\s+(?=□\s)/g, "\n")
    .replace(/\s+(?=Frage\s+[2-9]\d*:)/g, "\n");
  const lines = normalized.split("\n");
  return lines.map((line, lineIdx) => {
    const tokens = parseInlineTokens(line);
    return (
      <React.Fragment key={lineIdx}>
        {tokens.map((tok, idx) => {
          const content = useSyllables
            ? renderSyllableSegment(tok.text, `t-${lineIdx}-${idx}`)
            : tok.text;
          let node: React.ReactNode = content;
          if (tok.underline) {
            node = <u className="underline underline-offset-2">{node}</u>;
          }
          if (tok.strike) {
            node = <s className="line-through">{node}</s>;
          }
          if (tok.italic) {
            node = <em className="italic">{node}</em>;
          }
          if (tok.bold) {
            node = <strong className="font-bold text-slate-950">{node}</strong>;
          }
          return <React.Fragment key={idx}>{node}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function getGradeScale(totalPoints: number) {
  return [
    { note: "1 (sehr gut)", min: Math.ceil(totalPoints * 0.92), max: totalPoints },
    { note: "2 (gut)", min: Math.ceil(totalPoints * 0.81), max: Math.ceil(totalPoints * 0.92) - 1 },
    { note: "3 (befriedigend)", min: Math.ceil(totalPoints * 0.67), max: Math.ceil(totalPoints * 0.81) - 1 },
    { note: "4 (ausreichend)", min: Math.ceil(totalPoints * 0.5), max: Math.ceil(totalPoints * 0.67) - 1 },
    { note: "5 (mangelhaft)", min: Math.ceil(totalPoints * 0.25), max: Math.ceil(totalPoints * 0.5) - 1 },
    { note: "6 (ungenügend)", min: 0, max: Math.ceil(totalPoints * 0.25) - 1 },
  ];
}

export default function WorksheetStudio() {
  const [activeTab, setActiveTab] = useState<"generator" | "katalog" | "sammlung">("generator");
  type SheetFormatType = "arbeitsblatt" | "klassenarbeit" | "partnerarbeit" | "gruppenarbeit";
  const [sheetFormat, setSheetFormat] = useState<SheetFormatType>("arbeitsblatt");
  const [modus, setModus] = useState<"lehrplan" | "frei">("lehrplan");
  const [partnerModus, setPartnerModus] = useState<"tandem" | "prokontra" | "quiz">("tandem");
  const [gruppenAnzahl, setGruppenAnzahl] = useState<3 | 4 | 5>(4);
  const [gruppenModus, setGruppenModus] = useState<"arbeitsteilig" | "gruppenpuzzle" | "rollen">("arbeitsteilig");

  const [openSections, setOpenSections] = useState<{
    didaktik: boolean;
    design: boolean;
  }>({
    didaktik: false,
    design: false,
  });

  // Formular-State (bezieht sich nur auf die nächste Generierung; startet leer mit "Bitte wählen", merkt sich letzte Auswahl in localStorage)
  const [regionId, setRegionId] = useState("");
  const selectedRegionObj = regionId ? REGIONS.find((r) => r.id === regionId) || null : null;
  const regionObj = selectedRegionObj || REGIONS[0];
  const [schulform, setSchulform] = useState("");
  const schulformObj =
    selectedRegionObj && schulform ? getSchulformConfig(selectedRegionObj, schulform) : null;
  const verfuegbareKlassen =
    selectedRegionObj && schulform ? getAvailableGrades(selectedRegionObj, schulform) : [];
  const [fach, setFach] = useState("");
  const [klassenstufe, setKlassenstufe] = useState("");
  const verfuegbareFaecher =
    selectedRegionObj && schulform
      ? getSubjectsForContext(
          selectedRegionObj,
          schulform,
          klassenstufe || verfuegbareKlassen[0]?.label || "Klasse 7"
        )
      : [];

  const verfuegbareThemen =
    selectedRegionObj && schulform && fach && klassenstufe
      ? getCurriculumTopicsForRegion(selectedRegionObj, schulform, fach, klassenstufe)
      : [];
  const hasVerifiedCurriculum = verfuegbareThemen.length > 0;
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  const [thema, setThema] = useState("");
  const [themaFokus, setThemaFokus] = useState("");
  const [freiesThema, setFreiesThema] = useState("");
  const [eigenerText, setEigenerText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);

  // Didaktische Optionen
  const [materialFormat, setMaterialFormat] = useState<MaterialFormatType>("text");
  const [niveau, setNiveau] = useState(NIVEAUSTUFEN[1].label);
  const [sprachniveau, setSprachniveau] = useState<SprachniveauKey>("standardsprache");
  const [dauer, setDauer] = useState("Einzelstunde (ca. 45 Min. · 4 Aufgaben)");
  const [anzahlAufgaben, setAnzahlAufgaben] = useState<number>(5);
  const [afbStufen, setAfbStufen] = useState<string[]>(["AFB I", "AFB II", "AFB III"]);
  const [kinderDeko, setKinderDeko] = useState<boolean>(false);
  const [editPrompt, setEditPrompt] = useState<string>("");
  const [isEditingSheet, setIsEditingSheet] = useState<boolean>(false);
  const [showAdvancedDidactics, setShowAdvancedDidactics] = useState<boolean>(false);

  const [sheetTheme, setSheetTheme] = useState<"klassisch" | "grundschule" | "natur" | "kreativ">("klassisch");
  const [insertedObjects, setInsertedObjects] = useState<InsertedObject[]>([]);
  const [printSolutions, setPrintSolutions] = useState<boolean>(false);
  const [fontSizeMode, setFontSizeMode] = useState<"klein" | "standard" | "gross">("standard");
  const [compactPrint, setCompactPrint] = useState<boolean>(true);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const innerContentRefA = useRef<HTMLDivElement | null>(null);
  const lastSheetClickRef = useRef<{
    sheet: string;
    xPct: number;
    yMm: number;
    afterTask?: number;
    seq: number;
  } | null>(null);
  const [pageMetrics, setPageMetrics] = useState<{ totalPages: number; breakPositionsPx: number[] }>({
    totalPages: 1,
    breakPositionsPx: [],
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [activeInsertTargetSheet, setActiveInsertTargetSheet] = useState<string | null>(null);
  const [clickPulse, setClickPulse] = useState<{
    sheet: string;
    xPct: number;
    yMm: number;
    ts: number;
  } | null>(null);
  const clickPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const formatSheetTargetLabel = (sheetKey: string | null): string => {
    const resolvedKey =
      sheetKey ||
      (worksheet?.isGruppenarbeit
        ? `group-${worksheet.gruppen?.[0]?.nummer ?? 1}`
        : "A");
    if (resolvedKey === "sicherung") return "Sicherung";
    if (resolvedKey.startsWith("group-")) {
      const num = resolvedKey.replace("group-", "");
      return `Gruppe ${num}`;
    }
    if (resolvedKey === "B") return "Partner B";
    if (worksheet?.isPartnerarbeit) return "Partner A";
    return "Blatt A";
  };

  const renderClickPulse = (sheetKey: string) => {
    if (!clickPulse || clickPulse.sheet !== sheetKey) return null;
    return (
      <span
        key={clickPulse.ts}
        data-click-pulse={sheetKey}
        style={{
          left: `${clickPulse.xPct}%`,
          top: `${clickPulse.yMm}mm`,
        }}
        className="no-print print:hidden pointer-events-none absolute z-30 w-7 h-7 rounded-full border-2 border-[#0F4C5C] bg-[#0F4C5C]/10 lehrreich-click-ring"
      />
    );
  };

  const syncSidebarFormatFromWorksheet = (data: WorksheetData) => {
    setActiveInsertTargetSheet(null);
    lastSheetClickRef.current = null;
    if (data.isGruppenarbeit) {
      setSheetFormat("gruppenarbeit");
      setIsExam(false);
      if (Array.isArray(data.gruppen) && data.gruppen.length >= 3 && data.gruppen.length <= 5) {
        setGruppenAnzahl(data.gruppen.length as 3 | 4 | 5);
      }
    } else if (data.isPartnerarbeit) {
      setSheetFormat("partnerarbeit");
      setIsExam(false);
    } else if (data.meta?.isExam) {
      setSheetFormat("klassenarbeit");
      setIsExam(true);
    } else {
      setSheetFormat("arbeitsblatt");
      setIsExam(false);
    }
  };

  const recordSheetPointerDown = (e: React.PointerEvent, sheetKey: string) => {
    setSelectedStickerId(null);
    const target = e.target as HTMLElement;
    if (!target.closest("[contenteditable='true'], [data-inline-format-bar]")) {
      setFocusedTextBlock(null);
    }
    if (
      target.closest(
        "button, select, input, [data-sticker-id], [data-floating-obj], [data-spacing-handle], [data-inline-format-bar], [data-resize-handle]"
      )
    ) {
      return;
    }
    const sheetCard = e.currentTarget as HTMLElement;
    const innerEl =
      sheetCard.querySelector<HTMLElement>(`[data-sheet-inner="${sheetKey}"]`) || sheetCard;
    const rect = innerEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pxPerMm = 96 / 25.4;
    const allSheetsCount = document.querySelectorAll("[data-sheet-inner]").length;
    const maxYMm = allSheetsCount > 1 ? 265 : 530;
    const xPct = Math.max(
      6,
      Math.min(94, +(((e.clientX - rect.left) / rect.width) * 100).toFixed(2))
    );
    const yMm = Math.max(8, Math.min(maxYMm, +((e.clientY - rect.top) / pxPerMm).toFixed(2)));

    // Ermittle für in-flow-Objekte (Bilder, Boxen), nach welcher Aufgabe geklickt wurde
    let afterTask: number | undefined;
    const taskEl = target.closest("[data-task-num]") as HTMLElement | null;
    if (taskEl && taskEl.dataset.taskNum) {
      const n = Number(taskEl.dataset.taskNum);
      if (!Number.isNaN(n)) afterTask = n;
    } else {
      const taskNodes = Array.from(innerEl.querySelectorAll<HTMLElement>("[data-task-num]"));
      if (taskNodes.length > 0) {
        const firstTop = taskNodes[0].getBoundingClientRect().top;
        if (e.clientY < firstTop - 16) {
          afterTask = yMm < 58 ? -1 : 0;
        } else {
          let lastAbove = 0;
          for (const node of taskNodes) {
            const nr = node.getBoundingClientRect();
            const n = Number(node.dataset.taskNum);
            if (!Number.isNaN(n) && e.clientY >= nr.top - 10) {
              lastAbove = n;
            }
          }
          afterTask = lastAbove;
        }
      }
    }

    lastSheetClickRef.current = { sheet: sheetKey, xPct, yMm, afterTask, seq: 0 };
    setActiveInsertTargetSheet(sheetKey);
    if (!target.closest("[contenteditable='true']")) {
      const ts = Date.now();
      setClickPulse({ sheet: sheetKey, xPct, yMm, ts });
      if (clickPulseTimerRef.current) clearTimeout(clickPulseTimerRef.current);
      clickPulseTimerRef.current = setTimeout(() => {
        setClickPulse((cur) => (cur && cur.ts === ts ? null : cur));
      }, 560);
    }
  };

  const resolveInsertTarget = (forSticker: boolean) => {
    const allInners =
      typeof document !== "undefined"
        ? Array.from(document.querySelectorAll<HTMLElement>("[data-sheet-inner]"))
        : [];
    const mountedKeys = allInners
      .map((el) => el.dataset.sheetInner)
      .filter((k): k is string => Boolean(k));
    const maxYMm = mountedKeys.length > 1 ? 265 : 530;

    const last = lastSheetClickRef.current;
    if (last && mountedKeys.includes(last.sheet)) {
      const seq = last.seq;
      if (forSticker) {
        last.seq = seq + 1;
      }
      const xPct = Math.max(6, Math.min(94, +(last.xPct + (seq % 3) * 5).toFixed(2)));
      const yMm = Math.max(8, Math.min(maxYMm, +(last.yMm + Math.floor(seq / 3) * 12 + (seq % 3) * 6).toFixed(2)));
      return {
        sheet: last.sheet,
        xPct,
        yMm,
        afterTask: last.afterTask,
      };
    }

    // Fallback: aktuell sichtbarstes Blatt im Viewport bestimmen (funktioniert für alle 4 Modi!)
    let visibleSheet = mountedKeys[0] || (worksheet?.isGruppenarbeit ? "group-1" : "A");
    if (typeof window !== "undefined" && allInners.length > 1) {
      const viewportMid = window.innerHeight * 0.45;
      let bestDist = Number.POSITIVE_INFINITY;
      for (const el of allInners) {
        const key = el.dataset.sheetInner;
        if (!key) continue;
        const cardRect = (el.closest(".print-sheet") || el).getBoundingClientRect();
        if (cardRect.bottom < 80 || cardRect.top > window.innerHeight - 40) continue;
        const cardMid = (cardRect.top + cardRect.bottom) / 2;
        const dist = Math.abs(cardMid - viewportMid);
        if (dist < bestDist) {
          bestDist = dist;
          visibleSheet = key;
        }
      }
    }

    const existingOnSheet = floatingStickers.filter((s) => (s.sheet || "A") === visibleSheet).length;
    return {
      sheet: visibleSheet,
      xPct: 82 - (existingOnSheet % 3) * 6,
      yMm: Math.min(maxYMm, 34 + (existingOnSheet % 6) * 28),
      afterTask: undefined as number | undefined,
    };
  };

  const handleDropDecoOnSheet = (e: React.DragEvent, sheetKey: string) => {
    const raw = e.dataTransfer.getData("application/lehrreich-deco");
    if (!raw) return;
    e.preventDefault();
    const cardEl = e.currentTarget as HTMLElement;
    const innerEl =
      cardEl.querySelector<HTMLElement>(`[data-sheet-inner="${sheetKey}"]`) || cardEl;
    const rect = innerEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pxPerMm = 96 / 25.4;
    const allSheetsCount = document.querySelectorAll("[data-sheet-inner]").length;
    const maxYMm = allSheetsCount > 1 ? 265 : 530;
    const x = Math.max(4, Math.min(96, +(((e.clientX - rect.left) / rect.width) * 100).toFixed(2)));
    const yMm = Math.max(6, Math.min(maxYMm, +((e.clientY - rect.top) / pxPerMm).toFixed(2)));
    try {
      addFloatingSticker(JSON.parse(raw), sheetKey, x, yMm);
    } catch {}
  };

  const addSheetObject = (type: InsertedObjectType, title: string) => {
    const target = resolveInsertTarget(false);
    pushUndoSnapshot();
    setInsertedObjects((prev) => [
      ...prev,
      {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        sheet: target.sheet,
        type,
        title,
        afterTask: typeof target.afterTask === "number" ? target.afterTask : 0,
        placement: "top",
        ...(type === "tabelle"
          ? {
              tableHeaders: ["Spalte 1", "Spalte 2", "Spalte 3"],
              tableRows: [
                ["", "", ""],
                ["", "", ""],
                ["", "", ""],
              ],
              tableHasHeader: true,
              tableTallRows: false,
            }
          : {}),
      },
    ]);
  };

  const updateSheetObject = (id: string, patch: Partial<InsertedObject>) => {
    setInsertedObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  };

  const getImageWidthPct = (obj: InsertedObject): number => {
    if (typeof obj.imageWidthPct === "number" && Number.isFinite(obj.imageWidthPct)) {
      return Math.max(15, Math.min(100, Math.round(obj.imageWidthPct)));
    }
    if (obj.imageWidth === "max-w-xs") return 42;
    if (obj.imageWidth === "w-full") return 100;
    return 62;
  };

  const getImageShapeClass = (shape?: "rounded" | "square" | "circle"): string => {
    if (shape === "square") return "rounded-none object-contain";
    if (shape === "circle") return "rounded-full aspect-square object-cover";
    return "rounded-xl object-contain";
  };

  const moveSheetObject = (id: string, direction: "up" | "down") => {
    setInsertedObjects((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const maxTask =
          o.sheet === "B"
            ? worksheet?.partnerB?.aufgaben?.length || 0
            : worksheet?.aufgaben?.length || 0;
        const currentPos = typeof o.afterTask === "number" ? o.afterTask : o.placement === "top" ? 0 : maxTask;
        const nextPos = direction === "up" ? Math.max(-1, currentPos - 1) : Math.min(maxTask, currentPos + 1);
        return { ...o, afterTask: nextPos, placement: nextPos <= 0 ? "top" : "bottom" };
      })
    );
  };

  const setObjectAfterTask = (id: string, pos: number) => {
    setInsertedObjects((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, afterTask: pos, placement: pos <= 0 ? "top" : "bottom" } : o
      )
    );
  };

  const adjustImageWidthPct = (id: string, delta: number) => {
    setInsertedObjects((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const cur = getImageWidthPct(o);
        const next = Math.max(15, Math.min(100, cur + delta));
        return { ...o, imageWidthPct: next };
      })
    );
  };

  const startImageCornerResize = (
    e: React.PointerEvent,
    obj: InsertedObject,
    isFloating = false
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const containerEl =
      (e.currentTarget.closest("[data-sheet-inner]") as HTMLElement | null) ||
      innerContentRefA.current ||
      sheetRef.current;
    const containerWidth = containerEl ? containerEl.getBoundingClientRect().width : 660;
    const startX = e.clientX;
    const startPct = getImageWidthPct(obj);
    const alignFactor = !isFloating && (obj.imageAlign || "center") === "center" ? 2 : 1;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const deltaPct = ((dx * alignFactor) / Math.max(240, containerWidth)) * 100;
      const nextPct = Math.max(15, Math.min(100, Math.round(startPct + deltaPct)));
      setInsertedObjects((prev) =>
        prev.map((o) => (o.id === obj.id ? { ...o, imageWidthPct: nextPct } : o))
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startVerticalSpacingDrag = (
    e: React.PointerEvent,
    dragId: string,
    currentOffset: number,
    minOffset: number,
    maxOffset: number,
    onApply: (nextPx: number) => void
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    let pushedUndo = false;
    setActiveSpacingDragId(dragId);

    const onMove = (ev: PointerEvent) => {
      const dy = Math.round(ev.clientY - startY);
      if (!pushedUndo && Math.abs(dy) >= 2) {
        pushUndoSnapshot();
        pushedUndo = true;
      }
      const next = Math.max(minOffset, Math.min(maxOffset, currentOffset + dy));
      onApply(next);
    };
    const onUp = () => {
      setActiveSpacingDragId(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const renderSpacingHandle = (
    dragId: string,
    currentOffset: number,
    minOffset: number,
    maxOffset: number,
    onApply: (nextPx: number) => void,
    positionClass = "absolute -top-3.5 left-2 z-20"
  ) => {
    const isDragging = activeSpacingDragId === dragId;
    const isModified = currentOffset !== 0;
    return (
      <div
        data-spacing-handle={dragId}
        className={`no-print print:hidden ${positionClass} flex items-center gap-0.5 rounded-full border bg-white/98 px-1 py-0.5 text-[10px] shadow-sm transition-opacity ${
          isDragging
            ? "opacity-100 pointer-events-auto border-[#0F4C5C] ring-2 ring-[#C3DCE2]"
            : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto touch-visible border-slate-200"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            pushUndoSnapshot();
            onApply(Math.max(minOffset, currentOffset - 6));
          }}
          disabled={currentOffset <= minOffset}
          title="6 px hochrücken (enger zusammen)"
          className="px-1 py-0.5 rounded-full hover:bg-[#E8F2F4] text-slate-500 hover:text-[#0F4C5C] disabled:opacity-30 cursor-pointer leading-none font-bold"
        >
          ▲
        </button>
        <span
          onPointerDown={(e) =>
            startVerticalSpacingDrag(e, dragId, currentOffset, minOffset, maxOffset, onApply)
          }
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (currentOffset !== 0) {
              pushUndoSnapshot();
              onApply(0);
            }
          }}
          title="Gedrückt halten & hoch/runter ziehen (Doppelklick = Zurücksetzen)"
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full select-none touch-none cursor-ns-resize font-semibold ${
            isDragging || isModified
              ? "bg-[#E8F2F4] text-[#0F4C5C]"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <MoveVertical className="w-3 h-3 shrink-0" />
          <span className="font-mono">
            {isModified || isDragging
              ? `${currentOffset > 0 ? `+${currentOffset}` : currentOffset}px`
              : "Schieben"}
          </span>
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            pushUndoSnapshot();
            onApply(Math.min(maxOffset, currentOffset + 6));
          }}
          disabled={currentOffset >= maxOffset}
          title="6 px runterrücken (mehr Platz)"
          className="px-1 py-0.5 rounded-full hover:bg-[#E8F2F4] text-slate-500 hover:text-[#0F4C5C] disabled:opacity-30 cursor-pointer leading-none font-bold"
        >
          ▼
        </button>
        {isModified && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              pushUndoSnapshot();
              onApply(0);
            }}
            title="Abstand auf 0 zurücksetzen"
            className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}
      </div>
    );
  };

  const startFloatingImageDrag = (e: React.PointerEvent, obj: InsertedObject) => {
    if (
      (e.target as HTMLElement).closest(
        "button, select, input, [data-resize-handle='true'], [contenteditable='true']"
      )
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const containerEl =
      (e.currentTarget.closest("[data-sheet-inner]") as HTMLElement | null) ||
      innerContentRefA.current;
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    const pxPerMm = 96 / 25.4;
    const origX = obj.floatX ?? 55;
    const origYMm = obj.floatY ?? 45;
    const objLeftPx = rect.left + (origX / 100) * rect.width;
    const objTopPx = rect.top + origYMm * pxPerMm;
    const grabOffsetX = e.clientX - objLeftPx;
    const grabOffsetY = e.clientY - objTopPx;
    let currentSheet = obj.sheet || containerEl.dataset.sheetInner || "A";

    const onMove = (ev: PointerEvent) => {
      const nextLeftPx = ev.clientX - grabOffsetX;
      const nextTopPx = ev.clientY - grabOffsetY;
      const allInners = Array.from(document.querySelectorAll<HTMLElement>("[data-sheet-inner]"));
      let targetEl: HTMLElement | null =
        allInners.find((el) => el.dataset.sheetInner === currentSheet) || containerEl;
      let targetSheet = currentSheet;

      if (allInners.length > 1) {
        for (const el of allInners) {
          const cardRect = (el.closest(".print-sheet") || el).getBoundingClientRect();
          if (ev.clientY >= cardRect.top - 10 && ev.clientY <= cardRect.bottom + 10) {
            targetEl = el;
            targetSheet = el.dataset.sheetInner || targetSheet;
            break;
          }
        }
      }
      if (!targetEl) return;
      const targetRect = targetEl.getBoundingClientRect();
      if (targetRect.width <= 0) return;

      const maxYMm = allInners.length > 1 ? 260 : 520;
      const nextX = Math.max(
        0,
        Math.min(85, Math.round((((nextLeftPx - targetRect.left) / targetRect.width) * 100) * 10) / 10)
      );
      const nextY = Math.max(
        0,
        Math.min(maxYMm, Math.round(((nextTopPx - targetRect.top) / pxPerMm) * 10) / 10)
      );
      currentSheet = targetSheet;
      setInsertedObjects((prev) =>
        prev.map((o) =>
          o.id === obj.id ? { ...o, sheet: targetSheet, floatX: nextX, floatY: nextY } : o
        )
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const renderFloatingImages = (sheetKey = "A") =>
    insertedObjects
      .filter(
        (o) =>
          (o.sheet || "A") === sheetKey &&
          o.imageFloat &&
          (o.type !== "bild" || Boolean(o.imageUrl))
      )
      .map((obj) => {
        const isImage = obj.type === "bild";
        const pct = getImageWidthPct(obj);
        const shape = obj.imageShape || "rounded";
        return (
          <div
            key={`float-obj-${obj.id}`}
            data-floating-obj={obj.id}
            onPointerDown={(e) => startFloatingImageDrag(e, obj)}
            style={{
              left: `${obj.floatX ?? 55}%`,
              top: `${obj.floatY ?? 45}mm`,
              width: `${pct}%`,
            }}
            className="lehrreich-pop-in group absolute z-25 select-none touch-none cursor-grab active:cursor-grabbing"
          >
            {/* SCHWEBENDE OBJEKT-TOOLBAR */}
            <div className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute -top-9 left-0 z-30 flex flex-wrap items-center gap-1 bg-white/98 border border-slate-200 shadow-md rounded-lg px-1.5 py-1 text-[10px] whitespace-nowrap">
              <button
                type="button"
                onClick={() => updateSheetObject(obj.id, { imageFloat: false })}
                title="Zurück in den normalen Textfluss setzen"
                className="px-1.5 py-0.5 rounded bg-[#E8F2F4] text-[#0F4C5C] font-semibold hover:bg-[#DCECEF] cursor-pointer"
              >
                Im Fluss
              </button>
              {isImage && (
                <>
                  <span className="text-slate-200">|</span>
                  {(
                    [
                      { id: "rounded", label: "Rund" },
                      { id: "square", label: "Eckig" },
                      { id: "circle", label: "Kreis" },
                    ] as const
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => updateSheetObject(obj.id, { imageShape: sh.id })}
                      className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                        shape === sh.id
                          ? "bg-[#0F4C5C] text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </>
              )}
              <span className="text-slate-200">|</span>
              <button
                type="button"
                onClick={() => adjustImageWidthPct(obj.id, -8)}
                title="Kleiner"
                className="px-1 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                −
              </button>
              <span className="font-mono text-slate-500">{pct}%</span>
              <button
                type="button"
                onClick={() => adjustImageWidthPct(obj.id, 8)}
                title="Größer"
                className="px-1 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => removeSheetObject(obj.id)}
                title="Element entfernen"
                className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-semibold border border-red-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div
              className={`relative ring-1 ring-transparent group-hover:ring-[#0F4C5C]/60 print:ring-0 rounded-xl transition ${
                isImage ? "" : "bg-white/95 border border-slate-200 p-2.5 shadow-xs print:shadow-none"
              }`}
            >
              {isImage ? (
                <img
                  src={obj.imageUrl}
                  alt={obj.title}
                  draggable={false}
                  onLoad={() => window.dispatchEvent(new Event("resize"))}
                  className={`block w-full h-auto ${getImageShapeClass(shape)} shadow-xs`}
                />
              ) : (
                renderInsertedObjectBody(obj)
              )}
              {/* ECKEN-ZIEHGRIFF WIE IN WORD */}
              <div
                data-resize-handle="true"
                onPointerDown={(e) => startImageCornerResize(e, obj, true)}
                title="Ziehen zum Vergrößern oder Verkleinern"
                className="no-print print:hidden opacity-0 group-hover:opacity-100 touch-visible absolute -right-1.5 -bottom-1.5 w-4 h-4 rounded-full bg-[#0F4C5C] border-2 border-white shadow cursor-nwse-resize"
              />
            </div>
          </div>
        );
      });

  const handleInsertImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setError("Das Bild ist größer als 20 MB. Bitte wähle eine kleinere Bilddatei.");
      return;
    }
    try {
      const target = resolveInsertTarget(false);
      const compressed = await compressImageFile(file, {
        maxDim: 1400,
        quality: 0.84,
        preservePng: true,
      });
      pushUndoSnapshot();
      setInsertedObjects((prev) => [
        ...prev,
        {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          sheet: target.sheet,
          type: "bild",
          title: file.name.replace(/\.[^.]+$/, ""),
          imageUrl: compressed.dataUrl,
          imageWidth: "max-w-md",
          imageWidthPct: 55,
          imageShape: "rounded",
          imageAlign: "center",
          imageFloat: false,
          afterTask: typeof target.afterTask === "number" ? target.afterTask : -1,
          placement: "top",
        },
      ]);
      setError(null);
    } catch {
      setError("Das Bild konnte nicht verarbeitet werden. Bitte nutze PNG oder JPG.");
    }
  };

  const renderGroupSheetInsertedObjects = (sheetKey: string) => {
    const objs = insertedObjects.filter((o) => !o.imageFloat && o.sheet === sheetKey);
    if (objs.length === 0) return null;
    return (
      <div className={compactMode ? "mb-3 space-y-2" : "mb-4 space-y-2.5"}>
        {objs.map((obj, idx) => renderSingleInsertedObject(obj, idx, objs.length))}
      </div>
    );
  };

  const renderSingleInsertedObject = (obj: InsertedObject, idx: number, listLength: number) => {
    const objSheet = obj.sheet || "A";
    const isTaskSheet = objSheet === "A" || objSheet === "B";
    const sheetTasks =
      objSheet === "B" ? worksheet?.partnerB?.aufgaben || [] : worksheet?.aufgaben || [];
    const currentPos =
      typeof obj.afterTask === "number"
        ? obj.afterTask
        : obj.placement === "top"
        ? 0
        : sheetTasks.length;
    const isImage = obj.type === "bild";
    const imgPct = getImageWidthPct(obj);
    const imgShape = obj.imageShape || "rounded";
    const imgAlign = obj.imageAlign || "center";
    const objOffset = obj.offsetY ?? 0;
    const defaultFloatWidth = isImage
      ? Math.min(45, imgPct)
      : obj.type === "qrcode" || obj.type === "merksatz" || obj.type === "sprechblase"
      ? 46
      : 58;

    return (
      <div
        key={obj.id}
        data-inserted-obj={obj.id}
        style={objOffset !== 0 ? { marginTop: `${objOffset}px` } : undefined}
        className={`group relative break-inside-avoid transition ${
          isImage
            ? "rounded-xl border border-transparent hover:border-slate-200 py-1 print:border-none"
            : "rounded-xl border border-slate-200 bg-white p-3.5"
        } ${activeSpacingDragId === `obj-${obj.id}` ? "ring-2 ring-[#0F4C5C]/50" : ""}`}
      >
        {renderSpacingHandle(
          `obj-${obj.id}`,
          objOffset,
          -24,
          180,
          (nextPx) => updateSheetObject(obj.id, { offsetY: nextPx }),
          "absolute -top-3.5 left-2 z-20"
        )}
        <div className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute -top-2 right-2 flex flex-wrap items-center gap-1 bg-white/98 p-1 rounded-lg border border-slate-200 shadow-md transition z-20">
          {isTaskSheet && (
            <>
              <select
                value={currentPos}
                onChange={(e) => setObjectAfterTask(obj.id, Number(e.target.value))}
                title="Position auf dem Arbeitsblatt wählen"
                className="px-1.5 py-0.5 rounded bg-[#E8F2F4] text-[#0F4C5C] text-[10px] font-semibold border border-[#DCECEF] focus:outline-none cursor-pointer"
              >
                <option value={-1}>Ganz oben (über Text/Material)</option>
                <option value={0}>Vor Aufgabe 1</option>
                {sheetTasks.map((a) => (
                  <option key={a.nummer} value={a.nummer}>
                    Nach Aufgabe {a.nummer}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => moveSheetObject(obj.id, "up")}
                disabled={currentPos <= -1}
                title="Eine Position höher schieben"
                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold disabled:opacity-30 cursor-pointer"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveSheetObject(obj.id, "down")}
                disabled={currentPos >= sheetTasks.length}
                title="Eine Position tiefer schieben"
                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold disabled:opacity-30 cursor-pointer"
              >
                ↓
              </button>
            </>
          )}
          {isImage && (
            <>
              <span className="text-slate-200">|</span>
              <button
                type="button"
                onClick={() => adjustImageWidthPct(obj.id, -10)}
                title="Bild verkleinern"
                className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
              >
                −
              </button>
              <span className="text-[10px] font-mono text-slate-500">{imgPct}%</span>
              <button
                type="button"
                onClick={() => adjustImageWidthPct(obj.id, 10)}
                title="Bild vergrößern"
                className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
              >
                +
              </button>
              <span className="text-slate-200">|</span>
              {(
                [
                  { id: "rounded", label: "Rund" },
                  { id: "square", label: "Eckig" },
                  { id: "circle", label: "Kreis" },
                ] as const
              ).map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => updateSheetObject(obj.id, { imageShape: sh.id })}
                  title={`Bildform: ${sh.label}`}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    imgShape === sh.id
                      ? "bg-[#0F4C5C] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sh.label}
                </button>
              ))}
              <span className="text-slate-200">|</span>
              {(
                [
                  { id: "left", label: "Links" },
                  { id: "center", label: "Mitte" },
                  { id: "right", label: "Rechts" },
                ] as const
              ).map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => updateSheetObject(obj.id, { imageAlign: al.id })}
                  title={`Ausrichtung: ${al.label}`}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    imgAlign === al.id
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {al.label}
                </button>
              ))}
            </>
          )}
          <span className="text-slate-200">|</span>
          <button
            type="button"
            onClick={(e) => {
              const objEl = e.currentTarget.closest("[data-inserted-obj]") as HTMLElement | null;
              const innerEl =
                (objEl?.closest("[data-sheet-inner]") as HTMLElement | null) ||
                innerContentRefA.current;
              const pxPerMm = 96 / 25.4;
              const fallbackX =
                imgAlign === "left"
                  ? 0
                  : imgAlign === "right"
                  ? Math.max(0, 100 - defaultFloatWidth)
                  : Math.round((100 - defaultFloatWidth) / 2);
              let measuredYMm = 16;
              let measuredXPct = fallbackX;
              if (objEl && innerEl) {
                const objRect = objEl.getBoundingClientRect();
                const innerRect = innerEl.getBoundingClientRect();
                measuredYMm = Math.max(
                  0,
                  Math.round(((objRect.top - innerRect.top) / pxPerMm) * 10) / 10
                );
                if (innerRect.width > 0) {
                  const imgEl = objEl.querySelector("img");
                  const targetLeft = imgEl ? imgEl.getBoundingClientRect().left : objRect.left;
                  measuredXPct = Math.max(
                    0,
                    Math.min(
                      85,
                      Math.round((((targetLeft - innerRect.left) / innerRect.width) * 100) * 10) / 10
                    )
                  );
                }
              }
              updateSheetObject(obj.id, {
                imageFloat: true,
                floatX: obj.floatX ?? measuredXPct,
                floatY: obj.floatY ?? measuredYMm,
                imageWidthPct: defaultFloatWidth,
              });
            }}
            title="Element frei auf dem Blatt verschieben & skalieren (wie in Word ‚Vor den Text‘)"
            className="px-1.5 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-semibold cursor-pointer"
          >
            Frei schieben
          </button>
          <button
            type="button"
            onClick={() => removeSheetObject(obj.id)}
            title="Objekt entfernen"
            className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-semibold border border-red-200 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {isImage && obj.imageUrl ? (
          <div className="block w-full">
            <div
              style={{ width: `${imgPct}%` }}
              className={`relative group/img max-w-full ${
                imgAlign === "left"
                  ? "mr-auto"
                  : imgAlign === "right"
                  ? "ml-auto"
                  : "mx-auto"
              }`}
            >
              <img
                src={obj.imageUrl}
                alt={obj.title}
                draggable={false}
                onLoad={() => window.dispatchEvent(new Event("resize"))}
                className={`block w-full h-auto ${getImageShapeClass(imgShape)} border border-slate-100 print:border-none`}
              />
              {/* ECKEN-ZIEHGRIFF ZUM STUFENLOSEN VERGRÖSSERN/VERKLEINERN WIE IN WORD */}
              <div
                data-resize-handle="true"
                onPointerDown={(e) => startImageCornerResize(e, obj, false)}
                title="An der Ecke ziehen, um die Bildgröße anzupassen"
                className="no-print print:hidden opacity-0 group-hover:opacity-100 touch-visible absolute -right-1.5 -bottom-1.5 w-4 h-4 rounded-full bg-[#0F4C5C] border-2 border-white shadow cursor-nwse-resize"
              />
            </div>
            <p
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) =>
                updateSheetObject(obj.id, {
                  title: e.currentTarget.innerText.replace(/^Abb\.:\s*/i, "").trim(),
                })
              }
              className="mt-1.5 text-center text-[11px] italic text-slate-500 outline-none"
            >
              Abb.: {obj.title}
            </p>
          </div>
        ) : (
          renderInsertedObjectBody(obj)
        )}
      </div>
    );
  };

  const renderInsertedObjectBody = (obj: InsertedObject) => (
    <>
      {obj.type === "tabelle" && (() => {
        const headers =
          Array.isArray(obj.tableHeaders) && obj.tableHeaders.length > 0
            ? obj.tableHeaders
            : ["Spalte 1", "Spalte 2", "Spalte 3"];
        const colCount = headers.length;
        const rows =
          Array.isArray(obj.tableRows) && obj.tableRows.length > 0
            ? obj.tableRows.map((r) =>
                Array.from({ length: colCount }, (_, cIdx) => r[cIdx] ?? "")
              )
            : [
                Array.from({ length: colCount }, () => ""),
                Array.from({ length: colCount }, () => ""),
                Array.from({ length: colCount }, () => ""),
              ];
        const hasHeader = obj.tableHasHeader !== false;
        const tallRows = Boolean(obj.tableTallRows);

        const addCol = () => {
          if (colCount >= 8) return;
          pushUndoSnapshot();
          updateSheetObject(obj.id, {
            tableHeaders: [...headers, `Spalte ${colCount + 1}`],
            tableRows: rows.map((r) => [...r, ""]),
          });
        };

        const removeCol = () => {
          if (colCount <= 1) return;
          pushUndoSnapshot();
          updateSheetObject(obj.id, {
            tableHeaders: headers.slice(0, -1),
            tableRows: rows.map((r) => r.slice(0, -1)),
          });
        };

        const addRow = () => {
          if (rows.length >= 15) return;
          pushUndoSnapshot();
          updateSheetObject(obj.id, {
            tableHeaders: headers,
            tableRows: [...rows, Array.from({ length: colCount }, () => "")],
          });
        };

        const removeRow = () => {
          if (rows.length <= 1) return;
          pushUndoSnapshot();
          updateSheetObject(obj.id, {
            tableHeaders: headers,
            tableRows: rows.slice(0, -1),
          });
        };

        return (
          <div
            data-inserted-table={obj.id}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 break-inside-avoid print:border-none print:p-0 print:rounded-none"
          >
            {/* Kopfzeile mit editierbarem Titel & Schnellsteuerung (nur am Bildschirm) */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              {obj.title !== "" ? (
                <div
                  key={`tbl-title-${obj.id}-${obj.title}`}
                  contentEditable
                  suppressContentEditableWarning
                  onPointerDown={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    const nextTitle = e.currentTarget.innerText.trim();
                    if (nextTitle === obj.title) return;
                    pushUndoSnapshot();
                    updateSheetObject(obj.id, { title: nextTitle });
                  }}
                  style={{ color: theme.hex }}
                  className="text-xs font-bold outline-none focus:bg-[#E8F2F4]/50 rounded px-1 -mx-1"
                >
                  {obj.title}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    pushUndoSnapshot();
                    updateSheetObject(obj.id, { title: "Tabelle" });
                  }}
                  className="no-print print:hidden text-[10px] font-semibold text-slate-400 hover:text-[#0F4C5C] cursor-pointer"
                >
                  + Titel
                </button>
              )}

              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="no-print print:hidden flex flex-wrap items-center gap-1 text-[10px]"
              >
                <span className="text-slate-400 font-medium mr-0.5">
                  {colCount}×{rows.length}
                </span>
                <button
                  type="button"
                  data-table-add-col={obj.id}
                  onClick={addCol}
                  disabled={colCount >= 8}
                  title="Spalte hinzufügen"
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#E8F2F4] hover:text-[#0F4C5C] text-slate-700 font-semibold disabled:opacity-35 transition cursor-pointer"
                >
                  + Spalte
                </button>
                <button
                  type="button"
                  data-table-remove-col={obj.id}
                  onClick={removeCol}
                  disabled={colCount <= 1}
                  title="Letzte Spalte entfernen"
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 font-semibold disabled:opacity-35 transition cursor-pointer"
                >
                  − Spalte
                </button>
                <span className="text-slate-200">|</span>
                <button
                  type="button"
                  data-table-add-row={obj.id}
                  onClick={addRow}
                  disabled={rows.length >= 15}
                  title="Zeile hinzufügen"
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-[#E8F2F4] hover:text-[#0F4C5C] text-slate-700 font-semibold disabled:opacity-35 transition cursor-pointer"
                >
                  + Zeile
                </button>
                <button
                  type="button"
                  data-table-remove-row={obj.id}
                  onClick={removeRow}
                  disabled={rows.length <= 1}
                  title="Letzte Zeile entfernen"
                  className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 font-semibold disabled:opacity-35 transition cursor-pointer"
                >
                  − Zeile
                </button>
                <span className="text-slate-200">|</span>
                <button
                  type="button"
                  data-table-toggle-header={obj.id}
                  onClick={() => {
                    pushUndoSnapshot();
                    updateSheetObject(obj.id, { tableHasHeader: !hasHeader });
                  }}
                  title="Farbige Kopfzeile ein- oder ausblenden"
                  className={`px-1.5 py-0.5 rounded font-semibold transition cursor-pointer ${
                    hasHeader
                      ? "bg-[#E8F2F4] text-[#0F4C5C] border border-[#C3DCE2]/80"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Kopfzeile
                </button>
                <button
                  type="button"
                  data-table-toggle-height={obj.id}
                  onClick={() => {
                    pushUndoSnapshot();
                    updateSheetObject(obj.id, { tableTallRows: !tallRows });
                  }}
                  title="Mehr Schreibplatz pro Zeile für handschriftliche Einträge"
                  className={`px-1.5 py-0.5 rounded font-semibold transition cursor-pointer ${
                    tallRows
                      ? "bg-[#E8F2F4] text-[#0F4C5C] border border-[#C3DCE2]/80"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tallRows ? "Hoch ✓" : "Schreibhöhe"}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-xs table-fixed">
                {hasHeader && (
                  <thead>
                    <tr style={{ backgroundColor: `${theme.hex}12` }}>
                      {headers.map((col, cIdx) => (
                        <th
                          key={`th-${obj.id}-${cIdx}-${col}`}
                          contentEditable
                          suppressContentEditableWarning
                          onPointerDown={(e) => e.stopPropagation()}
                          onBlur={(e) => {
                            const nextVal = e.currentTarget.innerText.trim();
                            if (nextVal === col) return;
                            pushUndoSnapshot();
                            const nextHeaders = headers.map((h, i) => (i === cIdx ? nextVal : h));
                            updateSheetObject(obj.id, { tableHeaders: nextHeaders });
                          }}
                          style={{ color: theme.hex }}
                          className="border border-slate-300 px-2.5 py-1.5 text-left font-bold outline-none focus:bg-white/80 align-top break-words"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {rows.map((row, rIdx) => (
                    <tr key={`tr-${obj.id}-${rIdx}`} className="odd:bg-white even:bg-slate-50/40">
                      {row.map((cell, cIdx) => (
                        <td
                          key={`td-${obj.id}-${rIdx}-${cIdx}-${cell}`}
                          contentEditable
                          suppressContentEditableWarning
                          onPointerDown={(e) => e.stopPropagation()}
                          onBlur={(e) => {
                            const nextVal = e.currentTarget.innerText;
                            if (nextVal === cell) return;
                            pushUndoSnapshot();
                            const nextRows = rows.map((r, ri) =>
                              ri === rIdx ? r.map((c, ci) => (ci === cIdx ? nextVal : c)) : r
                            );
                            updateSheetObject(obj.id, { tableRows: nextRows });
                          }}
                          className={`border border-slate-300 px-2.5 text-slate-800 outline-none focus:bg-[#E8F2F4]/40 align-top break-words ${
                            tallRows ? "py-2.5 h-11" : "py-1.5 h-7"
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {obj.type === "zeichenfeld" && (
        <div>
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-slate-700 mb-2 outline-none">
            ✏️ Platz für deine Zeichnung / Skizze:
          </p>
          <div
            className="h-44 w-full rounded-lg border-2 border-dashed border-slate-300"
            style={{
              backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />
        </div>
      )}

      {obj.type === "koordinaten" && (
        <div>
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-slate-700 mb-2 outline-none">
            📐 Koordinatensystem:
          </p>
          <svg viewBox="0 0 520 220" className="w-full h-auto max-h-56">
            <defs>
              <pattern id={`smallGrid-${obj.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2E8F0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="20" y="10" width="480" height="200" fill={`url(#smallGrid-${obj.id})`} stroke="#CBD5E1" />
            <line x1="260" y1="15" x2="260" y2="205" stroke="#1E293B" strokeWidth="2" />
            <polygon points="260,12 256,20 264,20" fill="#1E293B" />
            <line x1="25" y1="110" x2="495" y2="110" stroke="#1E293B" strokeWidth="2" />
            <polygon points="498,110 490,106 490,114" fill="#1E293B" />
            <text x="488" y="102" fontSize="11" fontWeight="bold" fill="#1E293B">x</text>
            <text x="268" y="24" fontSize="11" fontWeight="bold" fill="#1E293B">y</text>
          </svg>
        </div>
      )}

      {obj.type === "zeitstrahl" && (
        <div>
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-slate-700 mb-3 outline-none">
            ⏳ Zeitstrahl – Trage die wichtigsten Stationen ein:
          </p>
          <div className="relative pt-4 pb-2">
            <div className="h-0.5 bg-[#0F4C5C] w-full" />
            <div className="grid grid-cols-4 gap-2 -mt-2">
              {[1, 2, 3, 4].map((step) => (
                <div key={step} className="flex flex-col items-center text-center">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#0F4C5C] border-2 border-white shadow" />
                  <span contentEditable suppressContentEditableWarning className="mt-1.5 text-[11px] font-bold text-slate-800 outline-none">
                    Jahr / Datum
                  </span>
                  <div className="mt-1 w-full h-12 rounded-lg border border-slate-200 bg-slate-50 p-1 text-[10px] text-slate-500" contentEditable suppressContentEditableWarning>
                    Ereignis...
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {obj.type === "prokontra" && (
        <div>
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-slate-700 mb-2 outline-none">
            ⚖️ Gegenüberstellung (Pro & Kontra):
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 min-h-[110px]">
              <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-emerald-800 mb-1.5 outline-none">
                + Vorteile / Pro
              </p>
              <div className="space-y-3 mt-3">
                <div className="border-b border-emerald-200/80 h-4" />
                <div className="border-b border-emerald-200/80 h-4" />
                <div className="border-b border-emerald-200/80 h-4" />
              </div>
            </div>
            <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-2.5 min-h-[110px]">
              <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-rose-800 mb-1.5 outline-none">
                − Nachteile / Kontra
              </p>
              <div className="space-y-3 mt-3">
                <div className="border-b border-rose-200/80 h-4" />
                <div className="border-b border-rose-200/80 h-4" />
                <div className="border-b border-rose-200/80 h-4" />
              </div>
            </div>
          </div>
        </div>
      )}

      {obj.type === "merksatz" && (
        <div className="rounded-lg bg-amber-50 border-l-4 border-amber-400 p-3">
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-amber-900 mb-1 outline-none">
            💡 Merke dir:
          </p>
          <p contentEditable suppressContentEditableWarning className="text-xs text-amber-950 outline-none">
            Klicke hier, um einen wichtigen Merksatz, eine Regel oder eine Eselsbrücke einzutragen...
          </p>
        </div>
      )}

      {obj.type === "formen" && (
        <div>
          <p contentEditable suppressContentEditableWarning className="text-xs font-bold mb-2.5 outline-none">
            🔷 Geometrische Formen – Male aus, beschrifte oder rechne damit:
          </p>
          <div className="grid grid-cols-5 gap-2 items-center justify-items-center py-2">
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 80 80" className="w-14 h-14">
                <circle cx="40" cy="40" r="32" fill="#FFFFFF" stroke={theme.hex} strokeWidth="3" />
              </svg>
              <span contentEditable suppressContentEditableWarning className="text-[10px] font-semibold outline-none">Kreis</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 80 80" className="w-14 h-14">
                <polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke={theme.hex} strokeWidth="3" />
              </svg>
              <span contentEditable suppressContentEditableWarning className="text-[10px] font-semibold outline-none">Dreieck</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 80 80" className="w-14 h-14">
                <rect x="12" y="12" width="56" height="56" rx="4" fill="#FFFFFF" stroke={theme.hex} strokeWidth="3" />
              </svg>
              <span contentEditable suppressContentEditableWarning className="text-[10px] font-semibold outline-none">Quadrat</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 80 80" className="w-14 h-14">
                <polygon
                  points="40,8 49,30 73,30 54,45 61,68 40,54 19,68 26,45 7,30 31,30"
                  fill="#FEF9C3"
                  stroke="#D97706"
                  strokeWidth="2.5"
                />
              </svg>
              <span contentEditable suppressContentEditableWarning className="text-[10px] font-semibold outline-none">Stern</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 80 80" className="w-14 h-14">
                <polygon points="40,8 68,24 68,56 40,72 12,56 12,24" fill="#FFFFFF" stroke={theme.hex} strokeWidth="3" />
              </svg>
              <span contentEditable suppressContentEditableWarning className="text-[10px] font-semibold outline-none">Sechseck</span>
            </div>
          </div>
        </div>
      )}

      {obj.type === "sprechblase" && (
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-full bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-xl shrink-0 mt-1">
            🦉
          </div>
          <div className="relative flex-1 rounded-2xl rounded-tl-xs border-2 border-slate-300 bg-white/95 px-4 py-2.5 shadow-2xs">
            <p contentEditable suppressContentEditableWarning className="text-[11px] font-bold text-[#0F4C5C] mb-0.5 outline-none">
              Schlaue Eule sagt:
            </p>
            <p contentEditable suppressContentEditableWarning className="text-xs leading-relaxed outline-none">
              Klicke hier, um einen Tipp, eine Frage oder einen Dialog für die Kinder einzutragen...
            </p>
          </div>
        </div>
      )}

      {obj.type === "sticker" && (
        <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-amber-50 via-yellow-50 to-[#F7F5F0] border border-amber-200 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🚀</span>
            <div>
              <p contentEditable suppressContentEditableWarning className="text-xs font-bold text-slate-800 outline-none">
                Super gemacht! Du hast alle Aufgaben geschafft.
              </p>
              <p className="text-[11px] text-slate-500">
                Male deine Sterne aus: ☆ ☆ ☆ ☆ ☆
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-white border border-amber-300 text-xs font-bold text-amber-800 shadow-2xs">
            ★ Prima!
          </span>
        </div>
      )}

      {obj.type === "rechenmauer" && (
        <div className="rounded-xl border border-slate-200 bg-white/90 p-4">
          <p
            contentEditable
            suppressContentEditableWarning
            className="text-xs font-bold text-slate-800 mb-3 outline-none"
          >
            Rechenmauer – Addiere immer zwei nebeneinanderliegende Steine:
          </p>
          <div className="flex flex-wrap items-center justify-around gap-6 py-1">
            {[
              { top: "", mid: ["", ""], bot: ["4", "3", "5"] },
              { top: "", mid: ["9", ""], bot: ["", "6", "2"] },
            ].map((mauer, mIdx) => (
              <div key={mIdx} className="flex flex-col items-center">
                {/* Spitze */}
                <div className="flex">
                  <div
                    contentEditable
                    suppressContentEditableWarning
                    className="w-16 h-9 border-2 border-slate-700 rounded-t-md flex items-center justify-center text-sm font-bold outline-none focus:bg-[#E8F2F4]"
                    style={{ backgroundColor: `${theme.hex}14` }}
                  >
                    {mauer.top}
                  </div>
                </div>
                {/* Mittlere Reihe */}
                <div className="flex -mt-0.5">
                  {mauer.mid.map((val, cIdx) => (
                    <div
                      key={cIdx}
                      contentEditable
                      suppressContentEditableWarning
                      className="w-16 h-9 border-2 border-slate-700 -ml-0.5 first:ml-0 bg-white flex items-center justify-center text-sm font-bold outline-none focus:bg-[#E8F2F4]"
                    >
                      {val}
                    </div>
                  ))}
                </div>
                {/* Basisreihe */}
                <div className="flex -mt-0.5">
                  {mauer.bot.map((val, cIdx) => (
                    <div
                      key={cIdx}
                      contentEditable
                      suppressContentEditableWarning
                      className="w-16 h-9 border-2 border-slate-700 -ml-0.5 first:ml-0 bg-slate-50 flex items-center justify-center text-sm font-bold outline-none focus:bg-[#E8F2F4]"
                    >
                      {val}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {obj.type === "zahlenstrahl" && (
        <div className="rounded-xl border border-slate-200 bg-white/90 p-4">
          <p
            contentEditable
            suppressContentEditableWarning
            className="text-xs font-bold text-slate-800 mb-3 outline-none"
          >
            Zahlenstrahl – Trage die fehlenden Zahlen ein oder zeichne Sprünge ein:
          </p>
          <div className="pt-2 pb-1">
            <div className="relative flex items-center">
              <div className="w-full h-0.5 bg-slate-800" />
              <div
                className="w-0 h-0 border-y-[5px] border-y-transparent border-l-[9px] border-l-slate-800 -ml-0.5"
              />
            </div>
            <div className="grid grid-cols-11 -mt-2.5 pr-2">
              {["0", "2", "4", "", "8", "10", "", "14", "16", "", "20"].map((tick, tIdx) => (
                <div key={tIdx} className="flex flex-col items-center">
                  <div className={`w-0.5 ${tIdx % 5 === 0 ? "h-4 bg-slate-900" : "h-3 bg-slate-600"}`} />
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    className="mt-1 min-w-[24px] text-center text-xs font-bold text-slate-800 border-b border-dashed border-slate-300 outline-none focus:bg-[#E8F2F4] rounded"
                  >
                    {tick}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {obj.type === "zwanzigerfeld" && (
        <div className="rounded-xl border border-slate-200 bg-white/90 p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p
              contentEditable
              suppressContentEditableWarning
              className="text-xs font-bold text-slate-800 outline-none"
            >
              Zwanzigerfeld – Male passende Plättchen aus (am Bildschirm anklickbar):
            </p>
            <span className="no-print text-[10px] text-slate-400">
              {(obj.dotsFilled || []).length} / 20 markiert
            </span>
          </div>
          <div className="inline-flex flex-col gap-2 border-2 border-slate-700 rounded-lg p-2.5 bg-white">
            {[0, 1].map((row) => (
              <div key={row} className="flex items-center gap-1.5">
                {Array.from({ length: 10 }).map((_, col) => {
                  const dotIdx = row * 10 + col;
                  const filled = (obj.dotsFilled || []).includes(dotIdx);
                  return (
                    <React.Fragment key={dotIdx}>
                      {col === 5 && <div className="w-0.5 h-6 bg-slate-400 mx-1" />}
                      <button
                        type="button"
                        onClick={() =>
                          setInsertedObjects((prev) =>
                            prev.map((o) => {
                              if (o.id !== obj.id) return o;
                              const cur = o.dotsFilled || [];
                              const next = cur.includes(dotIdx)
                                ? cur.filter((x) => x !== dotIdx)
                                : [...cur, dotIdx];
                              return { ...o, dotsFilled: next };
                            })
                          )
                        }
                        title={`Plättchen ${dotIdx + 1} umschalten`}
                        className="w-6 h-6 rounded-full border-2 border-slate-700 transition cursor-pointer"
                        style={{
                          backgroundColor: filled
                            ? row === 0
                              ? "#2563EB"
                              : "#DC2626"
                            : "#FFFFFF",
                        }}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {obj.type === "qrcode" && (
        <QrCodeBlock
          url={obj.qrUrl ?? "https://lehrreich-studio.de"}
          label={obj.title}
          accentHex={theme.hex}
          onChangeUrl={(nextUrl) =>
            setInsertedObjects((prev) =>
              prev.map((o) => (o.id === obj.id ? { ...o, qrUrl: nextUrl } : o))
            )
          }
          onChangeLabel={(nextLabel) =>
            setInsertedObjects((prev) =>
              prev.map((o) => (o.id === obj.id ? { ...o, title: nextLabel } : o))
            )
          }
        />
      )}
    </>
  );

  const removeSheetObject = (id: string) => {
    pushUndoSnapshot();
    setInsertedObjects((prev) => prev.filter((o) => o.id !== id));
  };


  const toggleAfbStufe = (stufe: string) => {
    setAfbStufen((prev) =>
      prev.includes(stufe)
        ? prev.length > 1
          ? prev.filter((s) => s !== stufe)
          : prev
        : [...prev, stufe]
    );
  };

  const handleEditWorksheet = async (overridePrompt?: string) => {
    const promptToRun = (overridePrompt ?? editPrompt).trim();
    if (!worksheet || !promptToRun || isEditingSheet) return;
    setIsEditingSheet(true);
    setError(null);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/edit-worksheet", {
        method: "POST",
        headers,
        body: JSON.stringify({
          worksheet,
          instruction: promptToRun,
          fach: worksheet.meta?.fach || fach,
          klassenstufe: worksheet.meta?.klassenstufe || klassenstufe,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        openUpgradeModal("limit", data?.error || null);
        return;
      }
      if (!res.ok) throw new Error(data.error || "Fehler bei der Anpassung");
      pushUndoSnapshot();
      setWorksheet({
        ...attachSnapshotMeta(data),
        meta: worksheet.meta || attachSnapshotMeta(data).meta,
      });
      setEditPrompt("");
      fetchBillingStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Anpassen des Blatts.");
    } finally {
      setIsEditingSheet(false);
    }
  };
  const [isExam, setIsExam] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([
    "Offene Verständnis- & Analysefragen",
  ]);
  const [zusatzwuensche, setZusatzwuensche] = useState("");

  // Live-Design Controls
  const [layoutTemplate, setLayoutTemplate] = useState<LayoutTemplateType>("modern");
  const [accentKey, setAccentKey] = useState<string>("petrol");
  const [customAccentHex, setCustomAccentHex] = useState<string>("#0F4C5C");
  const [compactMode, setCompactMode] = useState<boolean>(false);
  const [spacingMode, setSpacingMode] = useState<SpacingMode>("normal");
  const [lineHeightMode, setLineHeightMode] = useState<LineHeightMode>("normal");
  const [activeSpacingDragId, setActiveSpacingDragId] = useState<string | null>(null);
  type TextAlignTarget = {
    kind:
      | "subtitle"
      | "title"
      | "ablauf"
      | "material"
      | "wortliste"
      | "task"
      | "subtitleB"
      | "titleB"
      | "ablaufB"
      | "materialB"
      | "taskB";
    idx?: number;
  };
  const [focusedTextBlock, setFocusedTextBlock] = useState<TextAlignTarget | null>(null);
  const [paperColorKey, setPaperColorKey] = useState<string>("weiss");
  const [textColorKey, setTextColorKey] = useState<string>("schwarz");
  const [showCuteShapes, setShowCuteShapes] = useState<boolean>(false);
  const [showAfb, setShowAfb] = useState<boolean>(true);
  const [syllableColors, setSyllableColors] = useState<boolean>(false);
  const [pageBorderStyle, setPageBorderStyle] = useState<PageBorderStyle>("none");

  const [floatingStickers, setFloatingStickers] = useState<FloatingSticker[]>([]);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const dragStickerRef = useRef<{
    id: string;
    grabOffsetX: number;
    grabOffsetY: number;
    sheet: string;
  } | null>(null);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const drag = dragStickerRef.current;
      if (!drag) return;
      const centerX = e.clientX - drag.grabOffsetX;
      const centerY = e.clientY - drag.grabOffsetY;
      const allInners = Array.from(document.querySelectorAll<HTMLElement>("[data-sheet-inner]"));
      if (allInners.length === 0) return;

      let targetSheet = drag.sheet;
      let targetEl =
        allInners.find((el) => el.dataset.sheetInner === targetSheet) || allInners[0];

      if (allInners.length > 1) {
        let bestEl = targetEl;
        let bestDist = Number.POSITIVE_INFINITY;
        for (const el of allInners) {
          const cardRect = (el.closest(".print-sheet") || el).getBoundingClientRect();
          if (centerY >= cardRect.top - 10 && centerY <= cardRect.bottom + 10) {
            bestEl = el;
            bestDist = 0;
            break;
          }
          const dist = Math.min(Math.abs(centerY - cardRect.top), Math.abs(centerY - cardRect.bottom));
          if (dist < bestDist) {
            bestDist = dist;
            bestEl = el;
          }
        }
        targetEl = bestEl;
        targetSheet = bestEl.dataset.sheetInner || targetSheet;
      }

      if (!targetEl) return;
      const targetRect = targetEl.getBoundingClientRect();
      if (targetRect.width <= 0) return;

      const pxPerMm = 96 / 25.4;
      const maxYMm = allInners.length > 1 ? 270 : 540;
      const nextX = Math.max(
        2,
        Math.min(98, +(((centerX - targetRect.left) / targetRect.width) * 100).toFixed(2))
      );
      const nextYMm = Math.max(
        4,
        Math.min(maxYMm, +((centerY - targetRect.top) / pxPerMm).toFixed(2))
      );
      drag.sheet = targetSheet;
      setFloatingStickers((prev) =>
        prev.map((st) =>
          st.id === drag.id
            ? { ...st, sheet: targetSheet, x: nextX, y: (nextYMm / 269) * 100, yMm: nextYMm }
            : st
        )
      );
    };
    const onPointerUp = () => {
      dragStickerRef.current = null;
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const addFloatingSticker = (
    item: Pick<DecoItemDef, "kind" | "icon" | "label" | "color">,
    sheet: string,
    x: number,
    yMm: number
  ) => {
    pushUndoSnapshot();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    setFloatingStickers((prev) => [
      ...prev,
      {
        id,
        sheet,
        kind: item.kind,
        icon: item.icon,
        label: item.label,
        color: item.color,
        outlineOnly: false,
        x,
        y: (yMm / 269) * 100,
        yMm: +yMm.toFixed(2),
        scale: 1,
        rotation: 0,
      },
    ]);
    setSelectedStickerId(id);
  };

  const duplicateFloatingSticker = (st: FloatingSticker) => {
    pushUndoSnapshot();
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const nextX = Math.min(94, st.x + 5);
    const multiSheet = Boolean(worksheet?.isPartnerarbeit || worksheet?.isGruppenarbeit);
    const nextYMm = Math.min(multiSheet ? 265 : 530, +(st.yMm + 8).toFixed(2));
    setFloatingStickers((prev) => [
      ...prev,
      { ...st, id, x: nextX, y: (nextYMm / 269) * 100, yMm: nextYMm },
    ]);
    setSelectedStickerId(id);
  };

  const updateFloatingSticker = (id: string, patch: Partial<FloatingSticker>) => {
    setFloatingStickers((prev) => prev.map((st) => (st.id === id ? { ...st, ...patch } : st)));
  };

  const removeFloatingSticker = (id: string) => {
    pushUndoSnapshot();
    setFloatingStickers((prev) => prev.filter((st) => st.id !== id));
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  const renderFloatingStickers = (sheetKey: string) => {
    const items = floatingStickers.filter((st) => (st.sheet || "A") === sheetKey);
    if (items.length === 0) return null;
    const availableSheets: Array<{ key: string; short: string }> = worksheet?.isGruppenarbeit
      ? [
          ...(worksheet.gruppen || []).map((g) => ({
            key: `group-${g.nummer}`,
            short: `Gr.${g.nummer}`,
          })),
          ...(worksheet.sicherung ? [{ key: "sicherung", short: "Sich." }] : []),
        ]
      : worksheet?.isPartnerarbeit && worksheet.partnerB
      ? [
          { key: "A", short: "A" },
          { key: "B", short: "B" },
        ]
      : [];
    return items.map((st) => {
      const isSelected = selectedStickerId === st.id;
      const IconComp = st.kind === "icon" ? LUCIDE_ICON_MAP[st.icon] || Lightbulb : null;
      const curSheetIdx = availableSheets.findIndex((s) => s.key === (st.sheet || "A"));
      const nextSheetTarget =
        availableSheets.length > 1
          ? availableSheets[(curSheetIdx + 1 + availableSheets.length) % availableSheets.length]
          : null;
      return (
        <div
          key={st.id}
          data-sticker-id={st.id}
          onPointerDown={(e) => {
            const innerEl = e.currentTarget.closest(".print-inner-content") as HTMLElement | null;
            if (!innerEl) return;
            e.stopPropagation();
            setSelectedStickerId(st.id);
            const rect = innerEl.getBoundingClientRect();
            const currentYMm = typeof st.yMm === "number" ? st.yMm : (st.y / 100) * 269;
            const pxPerMm = 96 / 25.4;
            const stickerCenterX = rect.left + (st.x / 100) * rect.width;
            const stickerCenterY = rect.top + currentYMm * pxPerMm;
            dragStickerRef.current = {
              id: st.id,
              grabOffsetX: e.clientX - stickerCenterX,
              grabOffsetY: e.clientY - stickerCenterY,
              sheet: st.sheet || sheetKey,
            };
          }}
          style={{
            left: `${st.x}%`,
            top: `${typeof st.yMm === "number" ? st.yMm : (st.y / 100) * 269}mm`,
            transform: `translate(-50%, -50%) rotate(${st.rotation}deg) scale(${st.scale})`,
          }}
          className={`lehrreich-pop-in group absolute z-30 cursor-grab active:cursor-grabbing select-none touch-none rounded-xl p-1 transition-shadow ${
            isSelected ? "ring-2 ring-[#0F4C5C]/60 bg-white/30 print:ring-0 print:bg-transparent" : ""
          }`}
        >
          {/* Schwebende Mini-Toolbar (nur am Bildschirm sichtbar) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`no-print ${
              isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            } absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-white/95 border border-slate-200 shadow-sm rounded-lg px-1.5 py-0.5 text-[10px] whitespace-nowrap transition-opacity z-40`}
          >
            <button
              type="button"
              onClick={() => updateFloatingSticker(st.id, { scale: Math.max(0.45, +(st.scale - 0.15).toFixed(2)) })}
              title="Verkleinern"
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => updateFloatingSticker(st.id, { scale: Math.min(2.8, +(st.scale + 0.15).toFixed(2)) })}
              title="Vergrößern"
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => updateFloatingSticker(st.id, { rotation: (st.rotation - 15 + 360) % 360 })}
              title="Um 15° nach links drehen"
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              ↺
            </button>
            <button
              type="button"
              onClick={() => updateFloatingSticker(st.id, { rotation: (st.rotation + 15) % 360 })}
              title="Um 15° nach rechts drehen"
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              ↻
            </button>
            {(st.kind === "shape" || st.kind === "icon" || st.kind === "bubble") && (
              <button
                type="button"
                onClick={() => {
                  const idx = SHAPE_COLOR_PALETTE.findIndex((c) => c.hex === st.color);
                  const nextColor = SHAPE_COLOR_PALETTE[(idx + 1) % SHAPE_COLOR_PALETTE.length].hex;
                  updateFloatingSticker(st.id, { color: nextColor });
                }}
                title="Farbe wechseln"
                style={{ backgroundColor: st.color }}
                className="w-3.5 h-3.5 rounded-full border border-white shadow-2xs cursor-pointer mx-0.5"
              />
            )}
            {st.kind === "shape" && (
              <button
                type="button"
                onClick={() => updateFloatingSticker(st.id, { outlineOnly: !st.outlineOnly })}
                title={st.outlineOnly ? "Mit Füllung anzeigen" : "Nur Umriss (zum Ausmalen / S/W-Druck)"}
                className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                  st.outlineOnly
                    ? "bg-[#DCECEF] text-[#0F4C5C]"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                {st.outlineOnly ? "◯" : "●"}
              </button>
            )}
            {nextSheetTarget && (
              <button
                type="button"
                onClick={() => {
                  pushUndoSnapshot();
                  const clampedYMm = Math.min(250, st.yMm);
                  updateFloatingSticker(st.id, {
                    sheet: nextSheetTarget.key,
                    yMm: clampedYMm,
                    y: (clampedYMm / 269) * 100,
                  });
                }}
                title={`Auf ${nextSheetTarget.short} verschieben`}
                className="px-1.5 py-0.5 rounded bg-[#E8F2F4] hover:bg-[#DCECEF] text-[#0F4C5C] font-semibold cursor-pointer"
              >
                → {nextSheetTarget.short}
              </button>
            )}
            <button
              type="button"
              onClick={() => duplicateFloatingSticker(st)}
              title="Duplizieren"
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              ⧉
            </button>
            <button
              type="button"
              onClick={() => removeFloatingSticker(st.id)}
              title="Entfernen"
              className="px-1.5 py-0.5 rounded bg-red-50 hover:bg-red-100 text-red-600 font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>

          {st.kind === "figure" && (
            <div className="text-5xl leading-none drop-shadow-xs">{st.icon}</div>
          )}

          {st.kind === "icon" && IconComp && (
            <div className="p-1.5 flex items-center justify-center">
              <IconComp className="w-11 h-11 drop-shadow-2xs" style={{ color: st.color }} strokeWidth={2} />
            </div>
          )}

          {st.kind === "shape" && renderShapeSvg(st.icon, st.color, "w-16 h-16 drop-shadow-2xs", Boolean(st.outlineOnly))}

          {st.kind === "bubble" && st.icon === "note" && (
            <div
              style={{ borderColor: st.color }}
              className="relative bg-amber-50 border-2 rounded-lg rounded-br-none px-3 py-2 shadow-xs min-w-[105px] max-w-[190px]"
            >
              <div
                contentEditable
                suppressContentEditableWarning
                onPointerDown={(e) => e.stopPropagation()}
                onBlur={(e) => updateFloatingSticker(st.id, { label: e.currentTarget.innerText })}
                className="text-xs font-semibold text-slate-900 outline-none cursor-text leading-snug"
              >
                {st.label}
              </div>
            </div>
          )}

          {st.kind === "bubble" && st.icon === "thought" && (
            <div className="flex flex-col items-center">
              <div
                style={{ borderColor: st.color }}
                className="relative bg-white border-2 rounded-full px-4 py-2 shadow-2xs min-w-[100px] max-w-[185px] text-center"
              >
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onPointerDown={(e) => e.stopPropagation()}
                  onBlur={(e) => updateFloatingSticker(st.id, { label: e.currentTarget.innerText })}
                  className="text-xs font-semibold text-slate-900 outline-none cursor-text leading-snug"
                >
                  {st.label}
                </div>
              </div>
              <div className="flex flex-col items-center -mt-0.5 gap-0.5">
                <span style={{ borderColor: st.color }} className="w-2.5 h-2.5 rounded-full bg-white border-2" />
                <span style={{ borderColor: st.color }} className="w-1.5 h-1.5 rounded-full bg-white border-2" />
              </div>
            </div>
          )}

          {st.kind === "bubble" && st.icon !== "note" && st.icon !== "thought" && (
            <div
              style={{ borderColor: st.color }}
              className="relative bg-white border-2 rounded-2xl px-3 py-1.5 shadow-2xs min-w-[90px] max-w-[180px] text-center"
            >
              <div
                contentEditable
                suppressContentEditableWarning
                onPointerDown={(e) => e.stopPropagation()}
                onBlur={(e) => updateFloatingSticker(st.id, { label: e.currentTarget.innerText })}
                className="text-xs font-bold text-slate-900 outline-none cursor-text leading-snug"
              >
                {st.label}
              </div>
              <div
                style={{ borderColor: st.color }}
                className="w-2.5 h-2.5 bg-white border-r-2 border-b-2 rotate-45 mx-auto -mb-3 mt-0.5"
              />
            </div>
          )}
        </div>
      );
    });
  };
  const [fontStyle, setFontStyle] = useState<FontStyle>("sans");
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>("linien");

  // Generierung & Multi-Niveau & Einzelaufgaben-Refinement
  const [loading, setLoading] = useState(false);
  const [loadingAllLevels, setLoadingAllLevels] = useState(false);
  const [refiningTaskIdx, setRefiningTaskIdx] = useState<number | "new" | null>(null);
  const [dragTaskIdx, setDragTaskIdx] = useState<number | null>(null);
  const [dragOverTaskIdx, setDragOverTaskIdx] = useState<number | null>(null);
  const [newTaskWish, setNewTaskWish] = useState("");
  const [worksheet, setWorksheet] = useState<WorksheetData | null>(null);
  const [levelVariants, setLevelVariants] = useState<Record<string, WorksheetData> | null>(null);
  const [activeVariantKey, setActiveVariantKey] = useState<string>("standard");
  const [showSolutions, setShowSolutions] = useState(false);

    useEffect(() => {
    const innerEl = innerContentRefA.current;
    if (!innerEl) return;
    let active = true;
    const measure = () => {
      if (!active) return;
      const innerWidth = innerEl.offsetWidth;
      if (innerWidth <= 0) return;
      // Exakter CSS-mm-Faktor (96 dpi / 25.4 mm), identisch zur @media print A4-Engine (210mm x 297mm)
      const pxPerMm = 96 / 25.4;
      // 297mm - 2 * 11mm = 275mm druckbare Höhe; 260mm als konservative Sicherheitsgrenze
      // verhindert zuverlässig, dass 1-Seiten-Blätter im Browser-Druckdialog auf Seite 2 rutschen.
      const pageContentHeightPx = 260 * pxPerMm;
      const containerTop = innerEl.getBoundingClientRect().top;

      const blocks = Array.from(innerEl.querySelectorAll<HTMLElement>(".break-inside-avoid")).filter(
        (b) => !b.closest(".no-print")
      );
      const breaks: number[] = [];
      let pageEnd = pageContentHeightPx;

      for (const block of blocks) {
        const rect = block.getBoundingClientRect();
        if (rect.height <= 0) continue;
        const top = rect.top - containerTop;
        const height = rect.height;
        const bottom = top + height;

        // Wenn ein break-inside-avoid-Element (z. B. Aufgabe 3) die Seitengrenze schneidet,
        // verschiebt der Browser das gesamte Element auf die nächste Seite -> Umbruch liegt DAVOR!
        if (top < pageEnd - 2 && bottom > pageEnd + 2 && height < pageContentHeightPx * 0.92) {
          breaks.push(Math.max(8, top - 6));
          pageEnd = top + pageContentHeightPx;
        } else {
          while (top >= pageEnd - 2) {
            breaks.push(pageEnd);
            pageEnd += pageContentHeightPx;
          }
        }
      }

      // Tatsächliche Druckhöhe aus allen sichtbaren, druckbaren Kind-Elementen bestimmen
      // (ignoriert .no-print-Bereiche wie „Frage ergänzen“ und absolut positionierte Overlays)
      let printableBottom = 0;
      Array.from(innerEl.children).forEach((child) => {
        const el = child as HTMLElement;
        if (el.classList.contains("no-print") || el.classList.contains("print:hidden")) return;
        const pos = window.getComputedStyle(el).position;
        if (pos === "absolute" || pos === "fixed") return;
        const rect = el.getBoundingClientRect();
        if (rect.height <= 0) return;
        const bottom = rect.bottom - containerTop;
        if (bottom > printableBottom) printableBottom = bottom;
      });

      while (printableBottom > pageEnd + 2) {
        breaks.push(pageEnd);
        pageEnd += pageContentHeightPx;
      }

      setPageMetrics({
        totalPages: breaks.length + 1,
        breakPositionsPx: breaks,
      });
    };

    const raf = requestAnimationFrame(measure);
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }
    const ro = new ResizeObserver(measure);
    ro.observe(innerEl);
    window.addEventListener("resize", measure);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [worksheet, insertedObjects, fontSizeMode, fontStyle, layoutTemplate, answerStyle, showCuteShapes, showAfb, syllableColors, pageBorderStyle, compactMode, spacingMode, lineHeightMode]);

  // Beim Drucken / PDF-Speichern den Dokumenttitel sauber auf den Arbeitsblatt-Titel setzen
  // (schöner PDF-Dateiname & kein „LehrReich Studio“ in älteren Browser-Druckdialogen)
  useEffect(() => {
    const cleanTitle = (worksheet?.titel || "")
      .replace(/(\*\*|~~|__|\*)/g, "")
      .replace(/\s+/g, " ")
      .trim();
    let prevTitle = "";
    const onBeforePrint = () => {
      prevTitle = document.title;
      if (cleanTitle) {
        document.title = cleanTitle;
      }
    };
    const onAfterPrint = () => {
      if (prevTitle) {
        document.title = prevTitle;
      }
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [worksheet?.titel]);

  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Undo / Redo Stack & Autosave
  type HistoryEntry = {
    worksheet: WorksheetData;
    insertedObjects: InsertedObject[];
    floatingStickers: FloatingSticker[];
  };
  const [undoStack, setUndoStack] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);
  const draftLoadedRef = useRef(false);
  const [currentFolder, setCurrentFolder] = useState<string>("");

  const captureStudioState = (): StudioStateSnapshot => ({
    insertedObjects,
    floatingStickers,
    layoutTemplate,
    accentKey,
    customAccentHex,
    compactMode,
    spacingMode,
    lineHeightMode,
    paperColorKey,
    textColorKey,
    fontStyle,
    fontSizeMode,
    answerStyle,
    showCuteShapes,
    showAfb,
    syllableColors,
    pageBorderStyle,
    ...(currentFolder ? { folder: currentFolder } : {}),
  });

  const applyStudioState = (st?: StudioStateSnapshot) => {
    if (!st) {
      setInsertedObjects([]);
      setFloatingStickers([]);
      setCurrentFolder("");
      setCompactMode(false);
      setSpacingMode("normal");
      setLineHeightMode("normal");
      return;
    }
    setInsertedObjects(Array.isArray(st.insertedObjects) ? st.insertedObjects : []);
    setFloatingStickers(Array.isArray(st.floatingStickers) ? st.floatingStickers : []);
    setCurrentFolder(typeof st.folder === "string" ? st.folder : "");
    const nextSpacing: SpacingMode =
      st.spacingMode === "eng" || st.spacingMode === "normal" || st.spacingMode === "luftig"
        ? st.spacingMode
        : st.compactMode
        ? "eng"
        : "normal";
    setSpacingMode(nextSpacing);
    setCompactMode(nextSpacing === "eng");
    if (
      st.lineHeightMode === "eng" ||
      st.lineHeightMode === "normal" ||
      st.lineHeightMode === "weit" ||
      st.lineHeightMode === "sehr_weit"
    ) {
      setLineHeightMode(st.lineHeightMode);
    } else {
      setLineHeightMode("normal");
    }
    if (st.layoutTemplate) setLayoutTemplate(st.layoutTemplate);
    if (st.accentKey) setAccentKey(st.accentKey);
    if (st.customAccentHex) setCustomAccentHex(st.customAccentHex);
    if (st.paperColorKey) setPaperColorKey(st.paperColorKey);
    if (st.textColorKey) setTextColorKey(st.textColorKey);
    if (st.fontStyle) setFontStyle(st.fontStyle);
    if (st.fontSizeMode) setFontSizeMode(st.fontSizeMode);
    if (st.answerStyle) setAnswerStyle(st.answerStyle);
    if (typeof st.showCuteShapes === "boolean") setShowCuteShapes(st.showCuteShapes);
    if (typeof st.showAfb === "boolean") setShowAfb(st.showAfb);
    if (typeof st.syllableColors === "boolean") setSyllableColors(st.syllableColors);
    if (st.pageBorderStyle) setPageBorderStyle(st.pageBorderStyle);
  };

  const applyInlineFormat = (cmd: "bold" | "italic" | "underline" | "strikeThrough") => {
    const active = document.activeElement as HTMLElement | null;
    const isEditable = Boolean(
      active && (active.isContentEditable || active.closest("[contenteditable='true']"))
    );
    if (!isEditable) {
      setSavedNotice("Tipp: Zuerst Text im Arbeitsblatt anklicken oder markieren, dann B / I / U / S drücken");
      setTimeout(() => setSavedNotice(null), 3200);
      return;
    }
    document.execCommand(cmd, false);
  };

  const getTextAlignClass = (align?: TextAlignMode): string =>
    align === "center"
      ? "text-center"
      : align === "right"
      ? "text-right"
      : align === "justify"
      ? "text-justify"
      : "text-left";

  const getAlignForTarget = (target: TextAlignTarget | null): TextAlignMode => {
    if (!target || !worksheet) return "left";
    switch (target.kind) {
      case "subtitle":
        return worksheet.subtitleAlign || "left";
      case "title":
        return worksheet.titleAlign || "left";
      case "ablauf":
        return worksheet.ablaufAlign || "left";
      case "material":
        return worksheet.materialAlign || "left";
      case "wortliste":
        return worksheet.wortlisteAlign || "left";
      case "task":
        return (typeof target.idx === "number" && worksheet.aufgaben[target.idx]?.textAlign) || "left";
      case "subtitleB":
        return worksheet.partnerB?.subtitleAlign || "left";
      case "titleB":
        return worksheet.partnerB?.titleAlign || "left";
      case "ablaufB":
        return worksheet.partnerB?.ablaufAlign || worksheet.ablaufAlign || "left";
      case "materialB":
        return worksheet.partnerB?.materialAlign || "left";
      case "taskB":
        return (
          (typeof target.idx === "number" && worksheet.partnerB?.aufgaben?.[target.idx]?.textAlign) ||
          "left"
        );
      default:
        return "left";
    }
  };

  const applyAlignToTarget = (target: TextAlignTarget | null, align: TextAlignMode) => {
    if (!worksheet) return;
    if (!target) {
      setSavedNotice("Tipp: Klicke zuerst in eine Überschrift, einen Text oder eine Aufgabe, um sie auszurichten");
      setTimeout(() => setSavedNotice(null), 3200);
      return;
    }
    pushUndoSnapshot();
    setWorksheet((prev) => {
      if (!prev) return prev;
      switch (target.kind) {
        case "subtitle":
          return { ...prev, subtitleAlign: align };
        case "title":
          return { ...prev, titleAlign: align };
        case "ablauf":
          return { ...prev, ablaufAlign: align };
        case "material":
          return { ...prev, materialAlign: align };
        case "wortliste":
          return { ...prev, wortlisteAlign: align };
        case "task":
          if (typeof target.idx !== "number") return prev;
          return {
            ...prev,
            aufgaben: prev.aufgaben.map((a, i) =>
              i === target.idx ? { ...a, textAlign: align } : a
            ),
          };
        case "subtitleB":
          return prev.partnerB
            ? { ...prev, partnerB: { ...prev.partnerB, subtitleAlign: align } }
            : prev;
        case "titleB":
          return prev.partnerB
            ? { ...prev, partnerB: { ...prev.partnerB, titleAlign: align } }
            : prev;
        case "ablaufB":
          return prev.partnerB
            ? { ...prev, partnerB: { ...prev.partnerB, ablaufAlign: align } }
            : prev;
        case "materialB":
          return prev.partnerB
            ? { ...prev, partnerB: { ...prev.partnerB, materialAlign: align } }
            : prev;
        case "taskB":
          if (typeof target.idx !== "number" || !prev.partnerB) return prev;
          return {
            ...prev,
            partnerB: {
              ...prev.partnerB,
              aufgaben: (prev.partnerB.aufgaben || []).map((a, i) =>
                i === target.idx ? { ...a, textAlign: align } : a
              ),
            },
          };
        default:
          return prev;
      }
    });
  };

  const isFocusedTarget = (target: TextAlignTarget): boolean =>
    Boolean(
      focusedTextBlock &&
        focusedTextBlock.kind === target.kind &&
        focusedTextBlock.idx === target.idx
    );

  const renderInlineFormatBar = (
    target: TextAlignTarget,
    positionClass = "absolute -top-8 left-1/2 -translate-x-1/2 z-30"
  ) => {
    if (!isFocusedTarget(target)) return null;
    const curAlign = getAlignForTarget(target);
    return (
      <div
        data-inline-format-bar={`${target.kind}${typeof target.idx === "number" ? `-${target.idx}` : ""}`}
        onMouseDown={(e) => e.preventDefault()}
        className={`no-print print:hidden ${positionClass} inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white/98 px-1.5 py-0.5 shadow-md text-[11px] whitespace-nowrap`}
      >
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyInlineFormat("bold");
          }}
          title="Fett (Strg+B)"
          className="w-5.5 h-5 rounded hover:bg-[#E8F2F4] text-slate-700 hover:text-[#0F4C5C] font-extrabold cursor-pointer flex items-center justify-center"
        >
          B
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyInlineFormat("italic");
          }}
          title="Kursiv (Strg+I)"
          className="w-5.5 h-5 rounded hover:bg-[#E8F2F4] text-slate-700 hover:text-[#0F4C5C] italic font-serif font-bold cursor-pointer flex items-center justify-center"
        >
          I
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyInlineFormat("underline");
          }}
          title="Unterstrichen (Strg+U)"
          className="w-5.5 h-5 rounded hover:bg-[#E8F2F4] text-slate-700 hover:text-[#0F4C5C] underline font-semibold cursor-pointer flex items-center justify-center"
        >
          U
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyInlineFormat("strikeThrough");
          }}
          title="Durchgestrichen (Strg+Umschalt+X)"
          className="w-5.5 h-5 rounded hover:bg-[#E8F2F4] text-slate-700 hover:text-[#0F4C5C] line-through font-semibold cursor-pointer flex items-center justify-center"
        >
          S
        </button>
        <span className="h-3.5 w-px bg-slate-200 mx-0.5" />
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
              applyAlignToTarget(target, id);
            }}
            title={label}
            aria-label={label}
            className={`w-5.5 h-5 rounded cursor-pointer flex items-center justify-center transition ${
              curAlign === id
                ? "bg-[#E8F2F4] text-[#0F4C5C]"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className="w-3 h-3" />
          </button>
        ))}
      </div>
    );
  };

  const handleChangeSpacingMode = (mode: SpacingMode) => {
    setSpacingMode(mode);
    setCompactMode(mode === "eng");
  };

  const updateTaskSpacing = (idx: number, nextPx: number) => {
    setWorksheet((prev) => {
      if (!prev) return prev;
      const nextAufgaben = prev.aufgaben.map((a, i) =>
        i === idx ? { ...a, spacingTop: nextPx } : a
      );
      return { ...prev, aufgaben: nextAufgaben };
    });
  };

  const updatePartnerBTaskSpacing = (idx: number, nextPx: number) => {
    setWorksheet((prev) => {
      if (!prev || !prev.partnerB) return prev;
      const nextAufgaben = (prev.partnerB.aufgaben || []).map((a, i) =>
        i === idx ? { ...a, spacingTop: nextPx } : a
      );
      return {
        ...prev,
        partnerB: { ...prev.partnerB, aufgaben: nextAufgaben },
      };
    });
  };

  const hasCustomSpacing = Boolean(
    worksheet &&
      ((worksheet.headerSpacingTop ?? 0) !== 0 ||
        (worksheet.subtitleSpacingTop ?? 0) !== 0 ||
        (worksheet.titleSpacingTop ?? 0) !== 0 ||
        (worksheet.ablaufSpacingTop ?? 0) !== 0 ||
        (worksheet.materialSpacingTop ?? 0) !== 0 ||
        (worksheet.wortlisteSpacingTop ?? 0) !== 0 ||
        (worksheet.footerSpacingTop ?? 0) !== 0 ||
        (worksheet.aufgaben || []).some((a) => (a.spacingTop ?? 0) !== 0) ||
        (worksheet.partnerB?.headerSpacingTop ?? 0) !== 0 ||
        (worksheet.partnerB?.subtitleSpacingTop ?? 0) !== 0 ||
        (worksheet.partnerB?.titleSpacingTop ?? 0) !== 0 ||
        (worksheet.partnerB?.materialSpacingTop ?? 0) !== 0 ||
        (worksheet.partnerB?.wortlisteSpacingTop ?? 0) !== 0 ||
        (worksheet.partnerB?.aufgaben || []).some((a) => (a.spacingTop ?? 0) !== 0) ||
        insertedObjects.some((o) => (o.offsetY ?? 0) !== 0))
  );

  const resetAllSpacing = () => {
    if (!worksheet) return;
    pushUndoSnapshot();
    setWorksheet((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        headerSpacingTop: 0,
        subtitleSpacingTop: 0,
        titleSpacingTop: 0,
        ablaufSpacingTop: 0,
        materialSpacingTop: 0,
        wortlisteSpacingTop: 0,
        footerSpacingTop: 0,
        aufgaben: prev.aufgaben.map((a) => ({ ...a, spacingTop: 0 })),
        ...(prev.partnerB
          ? {
              partnerB: {
                ...prev.partnerB,
                headerSpacingTop: 0,
                subtitleSpacingTop: 0,
                titleSpacingTop: 0,
                materialSpacingTop: 0,
                wortlisteSpacingTop: 0,
                aufgaben: (prev.partnerB.aufgaben || []).map((a) => ({ ...a, spacingTop: 0 })),
              },
            }
          : {}),
      };
    });
    setInsertedObjects((prev) => prev.map((o) => ({ ...o, offsetY: 0 })));
    setSavedNotice("Alle händischen Abstände wurden auf Standard zurückgesetzt");
    setTimeout(() => setSavedNotice(null), 2800);
  };

  const pushUndoSnapshot = () => {
    if (!worksheet) return;
    setUndoStack((prev) => [
      ...prev.slice(-24),
      { worksheet, insertedObjects, floatingStickers },
    ]);
    setRedoStack([]);
  };

  const fitToOnePage = () => {
    if (!worksheet) return;
    pushUndoSnapshot();
    const alreadyCompact = compactMode;
    setCompactMode(true);
    setSpacingMode("eng");
    setFontSizeMode("klein");

    const hasLinesAboveOne = worksheet.aufgaben.some((a) => a.schreiblinien > 1);
    const nextAufgaben = worksheet.aufgaben.map((a) => {
      if (a.schreiblinien <= 1) return a;
      if (!alreadyCompact) {
        const drop = a.schreiblinien >= 5 ? 2 : 1;
        return { ...a, schreiblinien: Math.max(1, a.schreiblinien - drop) };
      }
      return { ...a, schreiblinien: Math.max(1, a.schreiblinien - 1) };
    });

    setWorksheet({
      ...worksheet,
      aufgaben: nextAufgaben,
      ...(worksheet.partnerB
        ? {
            partnerB: {
              ...worksheet.partnerB,
              aufgaben: (worksheet.partnerB.aufgaben || []).map((a) =>
                a.schreiblinien > 1
                  ? { ...a, schreiblinien: Math.max(1, a.schreiblinien - 1) }
                  : a
              ),
            },
          }
        : {}),
    });

    setSavedNotice(
      alreadyCompact && !hasLinesAboveOne
        ? "Bereits maximal kompakt – einzelne Aufgaben lassen sich per Ziehen noch weiter hochrücken"
        : "Kompakt-Modus aktiv – Abstände, Schrift & Zeilen für 1 Seite verdichtet"
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleUndo = () => {
    if (!worksheet || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev.slice(-24), { worksheet, insertedObjects, floatingStickers }]);
    setUndoStack((prev) => prev.slice(0, -1));
    setWorksheet(previous.worksheet);
    setInsertedObjects(previous.insertedObjects);
    setFloatingStickers(previous.floatingStickers);
  };

  const handleRedo = () => {
    if (!worksheet || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev.slice(-24), { worksheet, insertedObjects, floatingStickers }]);
    setRedoStack((prev) => prev.slice(0, -1));
    setWorksheet(next.worksheet);
    setInsertedObjects(next.insertedObjects);
    setFloatingStickers(next.floatingStickers);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement | null;
      const inEditable = Boolean(
        target && (target.isContentEditable || target.closest("[contenteditable='true']"))
      );
      const inFormField = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT")
      );

      // Tastatur-Feinsteuerung für ausgewählte Figuren / Icons / Formen
      if (selectedStickerId && !inEditable && !inFormField) {
        if (e.key === "Escape") {
          setSelectedStickerId(null);
          return;
        }
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          removeFloatingSticker(selectedStickerId);
          return;
        }
        if ((e.metaKey || e.ctrlKey) && key === "d") {
          const st = floatingStickers.find((item) => item.id === selectedStickerId);
          if (st) {
            e.preventDefault();
            duplicateFloatingSticker(st);
            return;
          }
        }
        if (
          e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight"
        ) {
          const st = floatingStickers.find((item) => item.id === selectedStickerId);
          if (st) {
            e.preventDefault();
            const stepMm = e.shiftKey ? 5 : 1;
            const stepXPct = e.shiftKey ? 2.5 : 0.6;
            const multiSheet = Boolean(worksheet?.isPartnerarbeit || worksheet?.isGruppenarbeit);
            const maxYMm = multiSheet ? 268 : 535;
            const curYMm = typeof st.yMm === "number" ? st.yMm : (st.y / 100) * 269;
            let nextX = st.x;
            let nextYMm = curYMm;
            if (e.key === "ArrowLeft") nextX = Math.max(2, +(st.x - stepXPct).toFixed(2));
            if (e.key === "ArrowRight") nextX = Math.min(98, +(st.x + stepXPct).toFixed(2));
            if (e.key === "ArrowUp") nextYMm = Math.max(4, +(curYMm - stepMm).toFixed(2));
            if (e.key === "ArrowDown") nextYMm = Math.min(maxYMm, +(curYMm + stepMm).toFixed(2));
            updateFloatingSticker(st.id, {
              x: nextX,
              yMm: nextYMm,
              y: (nextYMm / 269) * 100,
            });
            return;
          }
        }
      }

      if (!(e.metaKey || e.ctrlKey)) return;

      // Textformatierung direkt per Strg/Cmd + B / I / U / Umschalt+X im Arbeitsblatt
      if (inEditable) {
        if (key === "b") {
          e.preventDefault();
          document.execCommand("bold", false);
          return;
        }
        if (key === "i") {
          e.preventDefault();
          document.execCommand("italic", false);
          return;
        }
        if (key === "u") {
          e.preventDefault();
          document.execCommand("underline", false);
          return;
        }
        if (key === "x" && e.shiftKey) {
          e.preventDefault();
          document.execCommand("strikeThrough", false);
          return;
        }
        return;
      }

      if (key !== "z") return;
      if (inFormField) {
        return;
      }
      e.preventDefault();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Lokaler Entwurf (Autosave gegen versehentliches Neuladen)
  useEffect(() => {
    if (draftLoadedRef.current) return;
    draftLoadedRef.current = true;
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        if (params.get("demo") === "1" || params.get("thema")?.trim()) {
          return;
        }
      }
      const raw = localStorage.getItem("lehrreich_draft_v1");
      if (!raw) return;
      const parsed = JSON.parse(raw) as WorksheetData;
      if (parsed && parsed.titel && Array.isArray(parsed.aufgaben)) {
        setWorksheet(parsed);
        if (parsed.studioState) applyStudioState(parsed.studioState);
        syncSidebarFormatFromWorksheet(parsed);
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  useEffect(() => {
    if (!draftLoadedRef.current || !worksheet) return;
    try {
      const draft: WorksheetData = {
        ...worksheet,
        studioState: captureStudioState(),
      };
      localStorage.setItem("lehrreich_draft_v1", JSON.stringify(draft));
    } catch {
      // ignore storage quota exceeded (z. B. sehr großes Bild)
    }
  }, [
    worksheet,
    insertedObjects,
    floatingStickers,
    layoutTemplate,
    accentKey,
    customAccentHex,
    compactMode,
    spacingMode,
    lineHeightMode,
    paperColorKey,
    textColorKey,
    fontStyle,
    fontSizeMode,
    answerStyle,
    showCuteShapes,
    showAfb,
    syllableColors,
    pageBorderStyle,
  ]);

  // Letzte Auswahl (Bundesland, Schulform, Fach, Klasse) merken – Erstbesucher starten neutral mit "Bitte wählen"
  const prefsLoadedRef = useRef(false);
  useEffect(() => {
    if (prefsLoadedRef.current) return;
    prefsLoadedRef.current = true;
    try {
      const raw = localStorage.getItem("lehrreich_prefs_v1");
      if (!raw) return;
      const p = JSON.parse(raw) as {
        regionId?: string;
        schulform?: string;
        fach?: string;
        klassenstufe?: string;
      };
      if (!p.regionId) return;
      const reg = REGIONS.find((r) => r.id === p.regionId);
      if (!reg) return;
      setRegionId(reg.id);
      const validSf = p.schulform && reg.schulformen.includes(p.schulform) ? p.schulform : "";
      if (validSf) {
        setSchulform(validSf);
        const grades = getAvailableGrades(reg, validSf);
        const validGrade =
          p.klassenstufe && grades.some((g) => g.label === p.klassenstufe) ? p.klassenstufe : "";
        if (validGrade) setKlassenstufe(validGrade);
        const subjects = getSubjectsForContext(
          reg,
          validSf,
          validGrade || grades[0]?.label || "Klasse 7"
        );
        const validFach = p.fach && subjects.includes(p.fach) ? p.fach : "";
        if (validFach) setFach(validFach);
        if (validFach && validGrade) {
          const topics = getCurriculumTopicsForRegion(reg, validSf, validFach, validGrade);
          setThema(topics[0] || "");
          // Wenn bereits ein gespeicherter Entwurf geladen wurde, visuelle Blatt-Einstellungen (wie AFB aus) NICHT überschreiben!
          const hasDraft = Boolean(localStorage.getItem("lehrreich_draft_v1"));
          applySmartDefaults(validFach, validGrade, hasDraft);
        }
      }
    } catch {
      // ignore corrupted prefs
    }
  }, []);

  useEffect(() => {
    if (!prefsLoadedRef.current) return;
    if (!regionId && !schulform && !fach && !klassenstufe) return;
    try {
      localStorage.setItem(
        "lehrreich_prefs_v1",
        JSON.stringify({ regionId, schulform, fach, klassenstufe })
      );
    } catch {
      // ignore storage errors
    }
  }, [regionId, schulform, fach, klassenstufe]);

  // Schul-Kopfzeile & eigenes Schullogo (einmal einrichten, dauerhaft in localStorage gespeichert)
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>({
    enabled: false,
    schoolName: "",
    teacherShort: "",
    logoDataUrl: null,
  });
  const schoolProfileLoadedRef = useRef(false);
  const [loadingExtras, setLoadingExtras] = useState<"tippkarten" | "stundenverlauf" | null>(null);
  const [printTippKarten, setPrintTippKarten] = useState<boolean>(true);
  const [printStundenverlauf, setPrintStundenverlauf] = useState<boolean>(false);

  useEffect(() => {
    if (schoolProfileLoadedRef.current) return;
    schoolProfileLoadedRef.current = true;
    try {
      const raw = localStorage.getItem("lehrreich_school_profile_v1");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SchoolProfile>;
      setSchoolProfile({
        enabled: Boolean(parsed.enabled),
        schoolName: String(parsed.schoolName || ""),
        teacherShort: String(parsed.teacherShort || ""),
        logoDataUrl: typeof parsed.logoDataUrl === "string" ? parsed.logoDataUrl : null,
      });
    } catch {
      // ignore corrupted school profile
    }
  }, []);

  useEffect(() => {
    if (!schoolProfileLoadedRef.current) return;
    try {
      localStorage.setItem("lehrreich_school_profile_v1", JSON.stringify(schoolProfile));
    } catch {
      // ignore storage quota errors
    }
  }, [schoolProfile]);

  const handleUploadSchoolLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError("Das Schullogo ist größer als 3 MB. Bitte wähle eine kleinere Bilddatei.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 400;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 100) * scale));
        const h = Math.max(1, Math.round((img.height || 100) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const resized = canvas.toDataURL("image/png");
          setSchoolProfile((prev) => ({ ...prev, enabled: true, logoDataUrl: resized }));
        } else {
          setSchoolProfile((prev) => ({ ...prev, enabled: true, logoDataUrl: dataUrl }));
        }
      };
      img.onerror = () => {
        setSchoolProfile((prev) => ({ ...prev, enabled: true, logoDataUrl: dataUrl }));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleGenerateTippKarten = async () => {
    if (!worksheet || loadingExtras) return;
    setLoadingExtras("tippkarten");
    setError(null);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/lesson-extras", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "tippkarten",
          worksheet,
          fach: worksheet.meta?.fach || fach,
          klassenstufe: worksheet.meta?.klassenstufe || klassenstufe,
          schulform,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        openUpgradeModal("limit", data?.error || null);
        fetchBillingStatus();
        return;
      }
      if (!res.ok) throw new Error(data?.error || "Tipp-Karten konnten nicht erstellt werden.");
      pushUndoSnapshot();
      setWorksheet({
        ...worksheet,
        tippKarten: Array.isArray(data.karten) ? data.karten : [],
      });
      fetchBillingStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Erstellen der Tipp-Karten.");
    } finally {
      setLoadingExtras(null);
    }
  };

  const handleGenerateStundenverlauf = async (dauerMinuten: 45 | 60 | 90) => {
    if (!worksheet || loadingExtras) return;
    setLoadingExtras("stundenverlauf");
    setError(null);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/lesson-extras", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mode: "stundenverlauf",
          worksheet,
          fach: worksheet.meta?.fach || fach,
          klassenstufe: worksheet.meta?.klassenstufe || klassenstufe,
          schulform,
          dauerMinuten,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        openUpgradeModal("limit", data?.error || null);
        fetchBillingStatus();
        return;
      }
      if (!res.ok) throw new Error(data?.error || "Stundenverlauf konnte nicht erstellt werden.");
      pushUndoSnapshot();
      setWorksheet({
        ...worksheet,
        stundenverlauf: data as StundenverlaufData,
      });
      fetchBillingStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Erstellen des Stundenverlaufs.");
    } finally {
      setLoadingExtras(null);
    }
  };

  // Supabase Auth & Sammlung
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPasswordMode, setAuthPasswordMode] = useState<
    "login" | "register" | "forgot" | "set_new"
  >("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfoMsg, setAuthInfoMsg] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [savedList, setSavedList] = useState<SavedWorksheet[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [currentSavedId, setCurrentSavedId] = useState<string | null>(null);
  const [sammlungSearch, setSammlungSearch] = useState("");
  const [sammlungSubject, setSammlungSubject] = useState("alle");
  const [sammlungFolder, setSammlungFolder] = useState("alle");
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [sammlungError, setSammlungError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [pendingSaveAfterLogin, setPendingSaveAfterLogin] = useState(false);
  const previewSectionRef = useRef<HTMLElement | null>(null);
  const skipNextAutoSaveRef = useRef(false);

  // Stripe Billing & Free-Tier Quota
  const [billing, setBilling] = useState<BillingClientState | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<UpgradeTriggerReason>("general");
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const [upgradeInitialInterval, setUpgradeInitialInterval] = useState<"monthly" | "yearly">("yearly");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [checkoutBanner, setCheckoutBanner] = useState<string | null>(null);

  const isProLocked = Boolean(billing?.billingLive && billing.plan !== "pro");

  const getAuthHeaders = async (includeJson = true): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (includeJson) headers["Content-Type"] = "application/json";
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (token) headers["Authorization"] = `Bearer ${token}`;
      } catch {
        // proceed without bearer token
      }
    }
    return headers;
  };

  const fetchBillingStatus = async () => {
    try {
      const headers = await getAuthHeaders(false);
      const res = await fetch("/api/billing/status", { headers, cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as BillingClientState;
        setBilling(data);
      }
    } catch {
      // ignore transient billing fetch errors
    }
  };

  const openUpgradeModal = (
    reason: UpgradeTriggerReason = "general",
    customMsg: string | null = null,
    interval?: "monthly" | "yearly"
  ) => {
    setUpgradeReason(reason);
    setUpgradeMessage(customMsg);
    if (interval) setUpgradeInitialInterval(interval);
    setBillingError(null);
    setUpgradeModalOpen(true);
  };

  const handleStartCheckout = async (interval: "monthly" | "yearly" = "monthly") => {
    setCheckoutLoading(true);
    setBillingError(null);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === "AUTH_REQUIRED") {
          setUpgradeModalOpen(false);
          setAuthModalOpen(true);
          return;
        }
        throw new Error(data?.error || "Checkout konnte nicht gestartet werden.");
      }
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Fehler beim Starten des Checkouts.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleOpenBillingPortal = async () => {
    setPortalLoading(true);
    setBillingError(null);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Kundenportal konnte nicht geöffnet werden.");
      }
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : "Fehler beim Öffnen des Kundenportals.");
    } finally {
      setPortalLoading(false);
    }
  };

  const handleRedeemPromoCode = async (
    code: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/billing/redeem", {
        method: "POST",
        headers,
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.code === "AUTH_REQUIRED") {
          return {
            ok: false,
            message:
              data?.error ||
              "Bitte melde dich zuerst kostenlos an, um deinen Gutschein-Code einzulösen.",
          };
        }
        return {
          ok: false,
          message: data?.error || "Gutschein-Code konnte nicht eingelöst werden.",
        };
      }
      await fetchBillingStatus();
      const successMessage =
        data?.message || "Dein Pro-Freimonat wurde aktiviert! Alle Pro-Funktionen sind sofort frei.";
      setSavedNotice("Pro-Freimonat aktiviert!");
      setTimeout(() => setSavedNotice(null), 5000);
      return { ok: true, message: successMessage };
    } catch {
      return {
        ok: false,
        message: "Netzwerkfehler beim Einlösen des Gutschein-Codes. Bitte kurz erneut versuchen.",
      };
    }
  };

  const loadInteractiveDemoWorksheet = () => {
    const demoWorksheet: WorksheetData = {
      titel: "Die Teilung Berlins und der Mauerbau 1961",
      untertitel: "Arbeitsblatt · Geschichte · Klasse 10 · Quellen- & Sachanalyse",
      materialTyp: "text",
      einstiegstext:
        "Am frühen Morgen des 13. August 1961 begannen Einsatzkräfte der DDR damit, die Sektorengrenze zwischen Ost- und West-Berlin mit Stacheldraht und kurz darauf mit Betonmauern abzuriegeln. Zuvor hatten über 2,6 Millionen Menschen die DDR über die offene Grenze in Berlin verlassen, darunter viele junge Fachkräfte. Die SED-Führung begründete den Bau offiziell als Schutzmaßnahme, während Familien und Nachbarschaften über Nacht getrennt wurden.",
      wortliste: [
        "Sektorengrenze = Grenze zwischen den vier Besatzungszonen Berlins",
        "SED = Sozialistische Einheitspartei Deutschlands (Staatspartei der DDR)",
        "Abwanderung = dauerhafter Wegzug vieler Menschen aus einem Land",
      ],
      aufgaben: [
        {
          nummer: 1,
          anforderungsbereich: "AFB I",
          typ: "Sachtext auswerten",
          text: "Nenne anhand des Textes zwei konkrete Gründe, warum die DDR-Führung am 13. August 1961 die Grenze in Berlin abriegeln ließ.",
          schreiblinien: 2,
        },
        {
          nummer: 2,
          anforderungsbereich: "AFB II",
          typ: "Strukturieren",
          text: "Vervollständige die Tabelle unten: Ordne die politischen, wirtschaftlichen und alltäglichen Folgen des Mauerbaus jeweils einem passenden Beispiel zu.",
          schreiblinien: 0,
        },
        {
          nummer: 3,
          anforderungsbereich: "AFB III",
          typ: "Beurteilen",
          text: "Bewerte, warum die offizielle Bezeichnung der DDR-Führung den historischen Tatsachen widerspricht. Begründe dein Urteil mit zwei Argumenten.",
          schreiblinien: 2,
        },
      ],
      musterloesung: [
        {
          nummer: 1,
          loesung:
            "1. Bis 1961 verließen über 2,6 Millionen Menschen (vor allem junge Fachkräfte) die DDR über die offene Grenze in Berlin. 2. Die SED-Führung wollte diese wirtschaftlich und politisch bedrohliche Abwanderung stoppen.",
        },
        {
          nummer: 2,
          loesung:
            "Politisch: Festigung der SED-Herrschaft und Verhärtung des Kalten Krieges. Wirtschaftlich: Stopp der Fachkräfte-Abwanderung, aber zunehmende Isolation. Alltag: Trennung von Familien, Freunden und Arbeitswegen zwischen Ost- und West-Berlin.",
        },
        {
          nummer: 3,
          loesung:
            "Die Sperranlagen waren nach innen gesichert und sollten vor allem die eigene Bevölkerung an der Flucht hindern, nicht Angriffe von außen abwehren. Zudem wurden Grundrechte wie die Freizügigkeit massiv eingeschränkt.",
        },
      ],
      meta: {
        fach: "Geschichte",
        klassenstufe: "Klasse 10",
        regionLabel: "Beispielblatt",
        isExam: false,
        headerBadge: "Geschichte · Klasse 10",
        fieldRight1: "Name:",
        fieldRight2: "Datum:",
      },
    };

    const demoTable: InsertedObject = {
      id: "demo-table-1961",
      type: "tabelle",
      title: "Folgen des Mauerbaus (Tabelle direkt anklicken & bearbeiten)",
      afterTask: 1,
      tableHasHeader: true,
      tableTallRows: false,
      tableHeaders: ["Bereich", "Auswirkung ab August 1961", "Konkretes Beispiel"],
      tableRows: [
        ["Politik", "Verhärtung der Teilung", ""],
        ["Wirtschaft", "Stopp der Abwanderung", ""],
        ["Alltag", "Trennung von Familien", ""],
      ],
    };

    setActiveTab("generator");
    setError(null);
    setWorksheet(demoWorksheet);
    setInsertedObjects([demoTable]);
    setFloatingStickers([]);
    setCurrentSavedId(null);
    setLayoutTemplate("modern");
    setAccentKey("petrol");
    setPaperColorKey("weiss");
    setTextColorKey("schwarz");
    setFontStyle("sans");
    setAnswerStyle("linien");
    setCompactMode(true);
    setSpacingMode("eng");
    setShowAfb(true);
    setSyllableColors(false);
    setShowSolutions(false);
    setSavedNotice("Beispielblatt geladen – klicke direkt in Texte, Tabelle oder die Werkzeugleiste oben!");
    setTimeout(() => setSavedNotice(null), 5000);
  };

  const theme =
    accentKey === "custom"
      ? {
          name: "Eigene Farbe",
          hex: customAccentHex || "#0F4C5C",
          badgeBg: "bg-slate-100",
          badgeText: "text-slate-900",
          border: "border-slate-400",
          softBg: "bg-slate-50/70",
        }
      : ACCENT_THEMES[accentKey] || ACCENT_THEMES.petrol;
  const activePaper = PAPER_COLORS[paperColorKey] || PAPER_COLORS.weiss;
  const activeText = TEXT_COLORS[textColorKey] || TEXT_COLORS.schwarz;

  useEffect(() => {
    fetchBillingStatus();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const checkoutState = params.get("checkout");
      const upgradeParam = params.get("upgrade");
      const intervalParam = params.get("interval");
      const themaParam = params.get("thema")?.trim();
      const demoParam = params.get("demo");

      if (checkoutState === "success") {
        setCheckoutBanner(
          "Willkommen bei LehrReich Studio Pro! Dein Abo wird aktiviert – alle Pro-Funktionen stehen dir sofort zur Verfügung."
        );
        window.history.replaceState({}, "", window.location.pathname);
        setTimeout(() => fetchBillingStatus(), 2500);
      } else if (checkoutState === "cancel") {
        setCheckoutBanner(
          "Der Bezahlvorgang wurde abgebrochen. Du nutzt LehrReich Studio weiterhin kostenlos im Basis-Tarif."
        );
        window.history.replaceState({}, "", window.location.pathname);
      } else if (upgradeParam === "pro") {
        const chosenInterval = intervalParam === "monthly" ? "monthly" : "yearly";
        openUpgradeModal("general", null, chosenInterval);
        window.history.replaceState({}, "", window.location.pathname);
      } else if (demoParam === "1") {
        loadInteractiveDemoWorksheet();
        window.history.replaceState({}, "", window.location.pathname);
      } else if (themaParam) {
        setActiveTab("generator");
        setModus("frei");
        setFreiesThema(themaParam);
        setThema(themaParam);
        setWorksheet(null);
        setSavedNotice(`Thema „${themaParam}“ übernommen – links kurz Fach & Klasse wählen und Blatt erstellen.`);
        setTimeout(() => setSavedNotice(null), 6000);
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUser({ id: data.session.user.id, email: data.session.user.email });
      }
      fetchBillingStatus();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        if (session?.user) {
          setUser({ id: session.user.id, email: session.user.email });
        }
        setAuthPasswordMode("set_new");
        setAuthError(null);
        setAuthInfoMsg("Bitte vergib jetzt dein neues Passwort.");
        setAuthModalOpen(true);
      } else if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email });
        setAuthModalOpen(false);
      } else {
        setUser(null);
        setSavedList([]);
        setCurrentSavedId(null);
      }
      fetchBillingStatus();
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // Gespeicherte benutzerdefinierte Ordner aus localStorage laden
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("lehrreich_folders_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCustomFolders(
            parsed.filter((f): f is string => typeof f === "string" && f.trim().length > 0)
          );
        }
      }
    } catch {
      // ignore localStorage read errors
    }
  }, []);

  const persistCustomFolders = (next: string[]) => {
    const clean = Array.from(new Set(next.map((f) => f.trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, "de")
    );
    setCustomFolders(clean);
    try {
      window.localStorage.setItem("lehrreich_folders_v1", JSON.stringify(clean));
    } catch {
      // ignore storage quota errors
    }
  };

  // Beim Login sofort Saved-Liste laden (damit Zähler im Header sofort stimmt) + beim Tab-Wechsel aktualisieren
  useEffect(() => {
    if (user?.id) {
      fetchSavedWorksheets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, activeTab === "sammlung"]);

  const fetchSavedWorksheets = async () => {
    if (!supabase || !user) return;
    setLoadingSaved(true);
    setSammlungError(null);
    const { data, error: fetchErr } = await supabase
      .from("worksheets")
      .select("*")
      .order("created_at", { ascending: false });
    if (fetchErr) {
      setSammlungError(
        `„Meine Blätter“ konnte nicht geladen werden: ${fetchErr.message}`
      );
    } else if (data) {
      setSavedList(data as SavedWorksheet[]);
    }
    setLoadingSaved(false);
  };

  const saveWorksheetToCloud = async (
    ws: WorksheetData,
    forceNew = false,
    silent = false,
    studioOverrides?: Partial<StudioStateSnapshot>
  ) => {
    if (!supabase) {
      if (!silent) {
        setSaveStatus("error");
        setError("Cloud-Speicherung ist derzeit nicht mit Supabase verbunden.");
      }
      return;
    }
    if (!user) {
      if (!silent) {
        setPendingSaveAfterLogin(true);
        setAuthError(null);
        setAuthInfoMsg(
          "Melde dich kurz kostenlos an – dein aktuelles Arbeitsblatt bleibt erhalten und wird danach direkt in „Meine Blätter“ gespeichert."
        );
        setAuthModalOpen(true);
      }
      return;
    }

    setSaveStatus("saving");
    const payloadData: WorksheetData = {
      ...ws,
      studioState: {
        ...captureStudioState(),
        ...(studioOverrides || {}),
      },
    };
    const row = {
      title: ws.titel || "Arbeitsblatt",
      subject: ws.meta?.fach || fach || "",
      grade: ws.meta?.klassenstufe || klassenstufe || "",
      region: ws.meta?.regionLabel || regionObj.label || "",
      data: payloadData,
    };

    if (currentSavedId && !forceNew) {
      const { data: updated, error: updateErr } = await supabase
        .from("worksheets")
        .update(row)
        .eq("id", currentSavedId)
        .select("*")
        .maybeSingle();

      if (updateErr) {
        setSaveStatus("error");
        if (!silent) {
          setError(
            `Speichern fehlgeschlagen: ${updateErr.message} (Prüfe ggf. die worksheets-Tabelle & Policies in Supabase.)`
          );
        }
        return;
      }

      if (updated) {
        setSavedList((prev) => {
          const exists = prev.some((item) => item.id === updated.id);
          return exists
            ? prev.map((item) => (item.id === updated.id ? (updated as SavedWorksheet) : item))
            : [updated as SavedWorksheet, ...prev];
        });
      }
      setSaveStatus("saved");
      if (!silent) {
        setSavedNotice("Änderungen in „Meine Blätter“ gespeichert");
        setTimeout(() => setSavedNotice(null), 3500);
      }
      return;
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("worksheets")
      .insert({ user_id: user.id, ...row })
      .select("*")
      .single();

    if (insertErr) {
      setSaveStatus("error");
      if (!silent) {
        setError(
          `Speichern in „Meine Blätter“ fehlgeschlagen: ${insertErr.message} (Falls die worksheets-Tabelle in Supabase noch fehlt, bitte 2026_worksheets.sql im SQL Editor ausführen.)`
        );
      }
      return;
    }

    if (inserted) {
      const savedItem = inserted as SavedWorksheet;
      skipNextAutoSaveRef.current = true;
      setCurrentSavedId(savedItem.id);
      setSavedList((prev) => [savedItem, ...prev.filter((i) => i.id !== savedItem.id)]);
    }
    setSaveStatus("saved");
    if (!silent) {
      setSavedNotice("In „Meine Blätter“ gespeichert");
      setTimeout(() => setSavedNotice(null), 3500);
    }
  };

  // Wenn Gast auf „Speichern“ geklickt hat, nach erfolgreichem Login automatisch speichern
  useEffect(() => {
    if (pendingSaveAfterLogin && user && worksheet) {
      setPendingSaveAfterLogin(false);
      saveWorksheetToCloud(worksheet, !currentSavedId, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSaveAfterLogin, user?.id]);

  // Automatisches Zwischenspeichern (Auto-Save) ~2,2 Sekunden nach Bearbeitungen am Blatt
  useEffect(() => {
    if (!user || !worksheet || !currentSavedId) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    setSaveStatus("idle");
    const timer = setTimeout(() => {
      saveWorksheetToCloud(worksheet, false, true);
    }, 2200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    worksheet,
    insertedObjects,
    floatingStickers,
    layoutTemplate,
    accentKey,
    paperColorKey,
    textColorKey,
    fontStyle,
    fontSizeMode,
    answerStyle,
    showCuteShapes,
    showAfb,
    syllableColors,
    pageBorderStyle,
    currentFolder,
  ]);

  const openSavedWorksheet = (item: SavedWorksheet) => {
    skipNextAutoSaveRef.current = true;
    setWorksheet(item.data);
    setCurrentSavedId(item.id);
    setSaveStatus("saved");
    setLevelVariants(null);
    setUndoStack([]);
    setRedoStack([]);
    applyStudioState(item.data.studioState);
    syncSidebarFormatFromWorksheet(item.data);
    setActiveTab("generator");
  };

  const handleCreateFolder = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    persistCustomFolders([...customFolders, trimmed]);
    setSammlungFolder(trimmed);
    setNewFolderName("");
    setShowNewFolderInput(false);
    setSavedNotice(`Ordner „${trimmed}“ erstellt`);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const moveSavedWorksheetToFolder = async (item: SavedWorksheet, folderName: string) => {
    if (!supabase || !user) return;
    const cleanFolder = folderName.trim();
    const existingState = item.data?.studioState;
    const nextStudioState: StudioStateSnapshot = {
      insertedObjects: existingState?.insertedObjects || [],
      floatingStickers: existingState?.floatingStickers || [],
      layoutTemplate: existingState?.layoutTemplate || "modern",
      accentKey: existingState?.accentKey || "kobalt",
      paperColorKey: existingState?.paperColorKey || "weiss",
      textColorKey: existingState?.textColorKey || "schwarz",
      fontStyle: existingState?.fontStyle || "sans",
      fontSizeMode: existingState?.fontSizeMode || "standard",
      answerStyle: existingState?.answerStyle || "linien",
      showCuteShapes: existingState?.showCuteShapes ?? false,
      ...(existingState || {}),
      folder: cleanFolder || undefined,
    };
    const nextData: WorksheetData = {
      ...item.data,
      studioState: nextStudioState,
    };

    const { error: moveErr } = await supabase
      .from("worksheets")
      .update({ data: nextData })
      .eq("id", item.id);

    if (moveErr) {
      setSammlungError(`Ordner konnte nicht aktualisiert werden: ${moveErr.message}`);
      return;
    }

    setSammlungError(null);
    setSavedList((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, data: nextData } : w))
    );
    if (currentSavedId === item.id) {
      skipNextAutoSaveRef.current = true;
      setCurrentFolder(cleanFolder);
    }
    if (cleanFolder && !customFolders.includes(cleanFolder)) {
      persistCustomFolders([...customFolders, cleanFolder]);
    }
    setSavedNotice(
      cleanFolder ? `In Ordner „${cleanFolder}“ verschoben` : "Aus Ordner entfernt"
    );
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const renameSavedWorksheet = async (item: SavedWorksheet, rawNewTitle: string) => {
    const cleanTitle = rawNewTitle.trim();
    setRenamingId(null);
    setRenameDraft("");
    if (!cleanTitle || cleanTitle === item.title || !supabase || !user) return;

    const nextData: WorksheetData = { ...item.data, titel: cleanTitle };
    const { error: renameErr } = await supabase
      .from("worksheets")
      .update({ title: cleanTitle, data: nextData })
      .eq("id", item.id);

    if (renameErr) {
      setSammlungError(`Umbenennen fehlgeschlagen: ${renameErr.message}`);
      return;
    }

    setSammlungError(null);
    setSavedList((prev) =>
      prev.map((w) => (w.id === item.id ? { ...w, title: cleanTitle, data: nextData } : w))
    );
    if (currentSavedId === item.id && worksheet) {
      skipNextAutoSaveRef.current = true;
      setWorksheet({ ...worksheet, titel: cleanTitle });
    }
    setSavedNotice(`Umbenannt in „${cleanTitle}“`);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const duplicateSavedWorksheet = async (item: SavedWorksheet) => {
    if (!supabase || !user) return;
    const copyTitle = `${item.title} (Kopie)`;
    const copyData: WorksheetData = { ...item.data, titel: copyTitle };
    const { data: inserted, error: insertErr } = await supabase
      .from("worksheets")
      .insert({
        user_id: user.id,
        title: copyTitle,
        subject: item.subject,
        grade: item.grade,
        region: item.region,
        data: copyData,
      })
      .select("*")
      .single();
    if (insertErr) {
      setSammlungError(`Kopie konnte nicht erstellt werden: ${insertErr.message}`);
      return;
    }
    if (inserted) {
      setSavedList((prev) => [inserted as SavedWorksheet, ...prev]);
      setSavedNotice("Kopie erstellt");
      setTimeout(() => setSavedNotice(null), 3000);
    }
  };

  const deleteSavedWorksheet = async (id: string) => {
    if (!supabase) return;
    const { error: delErr } = await supabase.from("worksheets").delete().eq("id", id);
    if (delErr) {
      setSammlungError(`Löschen fehlgeschlagen: ${delErr.message}`);
      return;
    }
    setSammlungError(null);
    setConfirmDeleteId(null);
    setSavedList((prev) => prev.filter((item) => item.id !== id));
    if (currentSavedId === id) {
      setCurrentSavedId(null);
      setSaveStatus("idle");
    }
    setSavedNotice("Arbeitsblatt gelöscht");
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfoMsg(null);
    if (!supabase) {
      setAuthError("Supabase ist in Vercel noch nicht verknüpft.");
      return;
    }

    const email = authEmail.trim();

    if (authPasswordMode === "set_new") {
      if (authPassword.length < 6) {
        setAuthError("Bitte wähle ein Passwort mit mindestens 6 Zeichen.");
        return;
      }
      setAuthLoading(true);
      try {
        const { error: updateErr } = await supabase.auth.updateUser({
          password: authPassword,
        });
        if (updateErr) {
          setAuthError(updateErr.message);
          return;
        }
        setAuthPassword("");
        setAuthPasswordMode("login");
        setAuthModalOpen(false);
        setSavedNotice("Neues Passwort gespeichert");
        setTimeout(() => setSavedNotice(null), 4000);
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (authPasswordMode === "forgot") {
      if (!email) return;
      setAuthLoading(true);
      try {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/app`,
        });
        if (resetErr) {
          setAuthError(resetErr.message);
          return;
        }
        setAuthInfoMsg(
          `Wir haben dir einen Link zum Festlegen eines neuen Passworts an ${email} geschickt (ggf. Spam-Ordner prüfen).`
        );
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (!email || !authPassword) return;
    if (authPasswordMode === "register" && authPassword.length < 6) {
      setAuthError("Bitte wähle ein Passwort mit mindestens 6 Zeichen.");
      return;
    }

    setAuthLoading(true);
    try {
      if (authPasswordMode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password: authPassword,
        });
        if (signInErr) {
          const msg = signInErr.message.toLowerCase();
          if (msg.includes("invalid login credentials")) {
            setAuthError(
              "E-Mail oder Passwort stimmt nicht. Falls du dein Passwort vergessen oder noch keines festgelegt hast, klicke unten auf „Passwort vergessen?“."
            );
          } else if (msg.includes("email not confirmed")) {
            setAuthError(
              "Bitte bestätige zuerst deine E-Mail-Adresse über den Link in deinem Postfach (ggf. Spam-Ordner prüfen)."
            );
          } else {
            setAuthError(signInErr.message);
          }
          return;
        }
        setAuthModalOpen(false);
        setAuthPassword("");
        setSavedNotice("Erfolgreich angemeldet");
        setTimeout(() => setSavedNotice(null), 3500);
      } else {
        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email,
          password: authPassword,
          options: { emailRedirectTo: `${window.location.origin}/app` },
        });
        if (signUpErr) {
          const msg = signUpErr.message.toLowerCase();
          if (msg.includes("already registered")) {
            setAuthError("Diese E-Mail ist bereits registriert – wechsle einfach auf „Anmelden“.");
          } else {
            setAuthError(signUpErr.message);
          }
          return;
        }
        if (
          signUpData.user &&
          Array.isArray(signUpData.user.identities) &&
          signUpData.user.identities.length === 0
        ) {
          setAuthError(
            "Für diese E-Mail existiert bereits ein Konto. Melde dich an oder nutze „Passwort vergessen?“, um ein neues Passwort festzulegen."
          );
          return;
        }
        if (signUpData.session) {
          setAuthModalOpen(false);
          setAuthPassword("");
          setSavedNotice("Konto erstellt & angemeldet");
          setTimeout(() => setSavedNotice(null), 3500);
        } else {
          setAuthInfoMsg(
            "Konto angelegt! Bitte bestätige kurz den Link in deinem E-Mail-Postfach (ggf. Spam-Ordner prüfen) – danach kannst du dich jederzeit mit Passwort anmelden."
          );
          setAuthPassword("");
        }
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const pendingVisualDefaultsRef = useRef<{ fach: string; klasse: string } | null>(null);

  const applyVisualSmartDefaults = (
    targetFach: string,
    targetKlasse: string
  ): Partial<StudioStateSnapshot> => {
    const isPrimary = /Klasse [1-4]\b/.test(targetKlasse);
    const isEarlyPrimary = /Klasse [1-2]\b/.test(targetKlasse);
    const isMathOrScience = ["Mathematik", "Physik", "Chemie"].includes(targetFach);

    if (isPrimary) {
      const nextBorder: PageBorderStyle = isEarlyPrimary ? "dots" : "none";
      const nextAnswer: AnswerStyle = isMathOrScience
        ? "karo"
        : isEarlyPrimary
        ? "grundschule_lineatur"
        : "linien";
      setLayoutTemplate("grundschule");
      setShowCuteShapes(true);
      setShowAfb(false);
      setPageBorderStyle(nextBorder);
      setAnswerStyle(nextAnswer);
      return {
        layoutTemplate: "grundschule",
        showCuteShapes: true,
        showAfb: false,
        pageBorderStyle: nextBorder,
        answerStyle: nextAnswer,
      };
    }

    const nextLayout: LayoutTemplateType =
      layoutTemplate === "grundschule" ? "modern" : layoutTemplate;
    const nextBorder: PageBorderStyle =
      pageBorderStyle === "dots" || pageBorderStyle === "stars" ? "none" : pageBorderStyle;
    const nextAnswer: AnswerStyle = isMathOrScience
      ? "karo"
      : answerStyle === "karo" || answerStyle === "grundschule_lineatur"
      ? "linien"
      : answerStyle;

    if (nextLayout !== layoutTemplate) setLayoutTemplate(nextLayout);
    setShowAfb(true);
    setPageBorderStyle(nextBorder);
    setSyllableColors(false);
    setAnswerStyle(nextAnswer);

    return {
      layoutTemplate: nextLayout,
      showAfb: true,
      pageBorderStyle: nextBorder,
      syllableColors: false,
      answerStyle: nextAnswer,
    };
  };

  const applySmartDefaults = (
    targetFach: string,
    targetKlasse: string,
    skipVisualDefaults = false
  ) => {
    const isPrimary = /Klasse [1-4]\b/.test(targetKlasse);
    const isMath = targetFach.toLowerCase().includes("mathe");
    const isMathOrScience = ["Mathematik", "Physik", "Chemie"].includes(targetFach);

    // Konfigurator-Defaults (gelten immer für das nächste zu generierende Blatt)
    const allowedTypes = getAufgabentypenForFach(targetFach);
    setSelectedTypes((prev) => {
      const stillValid = prev.filter((t) => allowedTypes.includes(t));
      return stillValid.length > 0 ? stillValid : getDefaultAufgabentypenForFach(targetFach);
    });

    if (isPrimary) {
      if (isMath) {
        setMaterialFormat("none");
      } else if (materialFormat === "none") {
        setMaterialFormat("text");
      }
    } else if (isMathOrScience) {
      setMaterialFormat("none");
    } else if (materialFormat === "none") {
      setMaterialFormat("text");
    }

    // Visuelle Blatt-Formatierung (Karo/Linien, AFB, Schrift) NICHT auf ein bereits offenes/geladenes Blatt anwenden!
    if (skipVisualDefaults) {
      pendingVisualDefaultsRef.current = null;
      return;
    }
    if (!worksheet) {
      pendingVisualDefaultsRef.current = null;
      applyVisualSmartDefaults(targetFach, targetKlasse);
    } else {
      pendingVisualDefaultsRef.current = { fach: targetFach, klasse: targetKlasse };
    }
  };

  const handleRegionChange = (newRegionId: string) => {
    setRegionId(newRegionId);
    if (!newRegionId) {
      setSchulform("");
      setKlassenstufe("");
      setFach("");
      setThema("");
      return;
    }
    const found = REGIONS.find((r) => r.id === newRegionId);
    if (!found) return;

    // Versuchen, eine möglichst passende Schulform im neuen Bundesland zu behalten
    const lowerCur = schulform.toLowerCase();
    const matchedSchulform = lowerCur
      ? found.schulformen.find((sf) => sf.toLowerCase() === lowerCur) ||
        (lowerCur.includes("gymnasium")
          ? found.schulformen.find((sf) => sf.toLowerCase().includes("gymnasium"))
          : lowerCur.includes("grundschule")
          ? found.schulformen.find((sf) => sf.toLowerCase().includes("grundschule"))
          : lowerCur.includes("gesamt") ||
            lowerCur.includes("gemeinschaft") ||
            lowerCur.includes("sekundar") ||
            lowerCur.includes("ober") ||
            lowerCur.includes("stadtteil")
          ? found.schulformen.find((sf) =>
              /gesamt|gemeinschaft|sekundar|ober|stadtteil|real/i.test(sf)
            )
          : "") ||
        (activeTab === "katalog" ? found.schulformen[0] || "" : "")
      : activeTab === "katalog"
      ? found.schulformen[0] || ""
      : "";

    setSchulform(matchedSchulform);
    if (!matchedSchulform) {
      setKlassenstufe("");
      setFach("");
      setThema("");
      return;
    }

    const nextGrade = klassenstufe
      ? clampGradeForSchulform(klassenstufe, found, matchedSchulform).label
      : "";
    setKlassenstufe(nextGrade);

    const validSubjects = getSubjectsForContext(
      found,
      matchedSchulform,
      nextGrade || getAvailableGrades(found, matchedSchulform)[0]?.label || "Klasse 7"
    );
    const nextFach = fach && validSubjects.includes(fach) ? fach : "";
    setFach(nextFach);

    if (nextFach && nextGrade) {
      const aktiveThemen = getCurriculumTopicsForRegion(
        found,
        matchedSchulform,
        nextFach,
        nextGrade
      );
      setThema(aktiveThemen[0] || "");
      applySmartDefaults(nextFach, nextGrade);
    } else {
      setThema("");
    }
  };

  const handleSchulformChange = (neueSchulform: string) => {
    setSchulform(neueSchulform);
    if (!neueSchulform || !selectedRegionObj) {
      setKlassenstufe("");
      setFach("");
      setThema("");
      return;
    }
    const grades = getAvailableGrades(selectedRegionObj, neueSchulform);
    const nextGrade =
      klassenstufe && grades.some((g) => g.label === klassenstufe) ? klassenstufe : "";
    setKlassenstufe(nextGrade);

    const validSubjects = getSubjectsForContext(
      selectedRegionObj,
      neueSchulform,
      nextGrade || grades[0]?.label || "Klasse 7"
    );
    const nextFach = fach && validSubjects.includes(fach) ? fach : "";
    setFach(nextFach);

    if (nextFach && nextGrade) {
      const aktiveThemen = getCurriculumTopicsForRegion(
        selectedRegionObj,
        neueSchulform,
        nextFach,
        nextGrade
      );
      setThema(aktiveThemen[0] || "");
      applySmartDefaults(nextFach, nextGrade);
    } else {
      setThema("");
    }
  };

  const handleFachChange = (neuesFach: string) => {
    setFach(neuesFach);
    if (!neuesFach) {
      setThema("");
      return;
    }
    if (selectedRegionObj && schulform && klassenstufe) {
      const aktiveThemen = getCurriculumTopicsForRegion(
        selectedRegionObj,
        schulform,
        neuesFach,
        klassenstufe
      );
      setThema(aktiveThemen[0] || "");
      applySmartDefaults(neuesFach, klassenstufe);
    } else {
      applySmartDefaults(neuesFach, klassenstufe || "Klasse 7");
    }
  };

  const handleKlassenstufeChange = (neueKlasse: string) => {
    setKlassenstufe(neueKlasse);
    if (!neueKlasse || !selectedRegionObj || !schulform) {
      setThema("");
      return;
    }
    const validSubjects = getSubjectsForContext(selectedRegionObj, schulform, neueKlasse);
    const nextFach = fach && validSubjects.includes(fach) ? fach : "";
    if (nextFach !== fach) setFach(nextFach);

    if (nextFach) {
      const aktiveThemen = getCurriculumTopicsForRegion(
        selectedRegionObj,
        schulform,
        nextFach,
        neueKlasse
      );
      setThema(aktiveThemen[0] || "");
      applySmartDefaults(nextFach, neueKlasse);
    } else {
      setThema("");
    }
  };

  const handleSheetFormatChange = (fmt: SheetFormatType) => {
    setSheetFormat(fmt);
    setIsExam(fmt === "klassenarbeit");
    if (fmt === "gruppenarbeit") {
      if (anzahlAufgaben > 4 || anzahlAufgaben < 2) setAnzahlAufgaben(3);
    } else if (fmt === "partnerarbeit" && anzahlAufgaben > 6) {
      setAnzahlAufgaben(4);
    } else if (fmt !== "partnerarbeit" && (anzahlAufgaben === 3 || anzahlAufgaben === 4)) {
      setAnzahlAufgaben(5);
    }
  };

  const handleExamToggle = (checked: boolean) => {
    setIsExam(checked);
    if (checked && layoutTemplate === "modern") {
      setLayoutTemplate("klassisch");
    }
  };

  const toggleType = (typ: string) => {
    setSelectedTypes((prev) =>
      prev.includes(typ) ? prev.filter((t) => t !== typ) : [...prev, typ]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (isProLocked) {
      openUpgradeModal("upload");
      return;
    }

    const isImage = file.type.startsWith("image/");
    if (isImage) {
      if (file.size > 20 * 1024 * 1024) {
        setError("Das Foto ist größer als 20 MB. Bitte wähle eine kleinere Bilddatei.");
        return;
      }
      try {
        const compressed = await compressImageFile(file, {
          maxDim: 1600,
          quality: 0.82,
          preservePng: false,
        });
        const base64 = compressed.dataUrl.split(",")[1] || "";
        setUploadedFile({
          name: file.name,
          mimeType: compressed.mimeType,
          base64,
        });
        setError(null);
      } catch {
        setError("Das Foto konnte nicht verarbeitet werden. Bitte nutze JPG oder PNG.");
      }
      return;
    }

    if (file.size > 3.2 * 1024 * 1024) {
      setError(
        "Das PDF ist größer als 3,2 MB. Tipp: Exportiere einzelne Seiten oder lade ein Foto der Seite hoch."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      setUploadedFile({ name: file.name, mimeType: file.type, base64 });
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const attachSnapshotMeta = (raw: WorksheetData): WorksheetData => ({
    ...raw,
    infoboxTitel: raw.infoboxTitel || "Merkkasten & Übersicht",
    meta: {
      fach,
      klassenstufe,
      regionLabel: regionObj.label,
      isExam,
      headerBadge: isExam ? "Klassenarbeit / Test" : "Arbeitsblatt",
      fieldRight1: "Name: ______________________",
      fieldRight2: raw.isPartnerarbeit ? "Partner/in: ________________" : "Datum: ____________",
    },
  });

  const requestWorksheet = async (
    targetNiveau: string,
    isDifferentiationSet = false
  ): Promise<WorksheetData | null> => {
    const headers = await getAuthHeaders(true);
    const payload = JSON.stringify({
      modus,
      regionLabel: regionObj.label,
      lehrplanName: regionObj.lehrplanName,
      fach,
      schulform,
      klassenstufe,
      thema: themaFokus.trim() ? `${thema} (Konkreter Schwerpunkt: ${themaFokus.trim()})` : thema,
      freiesThema,
      eigenerText,
      fileData: uploadedFile,
      niveau: targetNiveau,
      sprachniveau,
      materialFormat,
      aufgabentypen: selectedTypes,
      anzahlAufgaben,
      afbStufen,
      dauer,
      isExam,
      zusatzwuensche,
      partnerarbeit: sheetFormat === "partnerarbeit",
      partnerModus,
      gruppenarbeit: sheetFormat === "gruppenarbeit",
      gruppenAnzahl,
      gruppenModus,
      isDifferentiationSet,
    });

    const maxAttempts = 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let res: Response;
      try {
        res = await fetch("/api/generate", {
          method: "POST",
          headers,
          body: payload,
        });
      } catch {
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1600 + Math.floor(Math.random() * 600)));
          continue;
        }
        throw new Error(
          "Verbindung zum Server kurz unterbrochen. Bitte klicke gleich noch einmal auf Generieren."
        );
      }

      let data: Record<string, unknown> | null = null;
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        // Typischerweise ein Vercel 504/502-HTML-Timeout -> einmal still erneut versuchen
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1800 + Math.floor(Math.random() * 700)));
          continue;
        }
        throw new Error(
          "Die KI braucht gerade etwas länger als üblich (Zeitüberschreitung). Bitte klicke noch einmal auf Generieren."
        );
      }

      if (res.status === 402) {
        const feature = typeof data?.feature === "string" ? data.feature : "";
        const reason: UpgradeTriggerReason =
          feature === "upload" ? "upload" : feature === "diff_set" ? "diff_set" : "limit";
        openUpgradeModal(reason, typeof data?.error === "string" ? data.error : null);
        fetchBillingStatus();
        return null;
      }

      const isTransient =
        res.status === 502 ||
        res.status === 503 ||
        res.status === 504 ||
        res.status === 429 ||
        Boolean(data?.retryable);

      if (!res.ok) {
        if (isTransient && attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 1800 + Math.floor(Math.random() * 700)));
          continue;
        }
        throw new Error(
          typeof data?.error === "string" ? data.error : "Generierung fehlgeschlagen"
        );
      }

      return attachSnapshotMeta(data as unknown as WorksheetData);
    }

    throw new Error("Der KI-Dienst ist momentan kurz überlastet. Bitte versuche es gleich erneut.");
  };

  const validateRequiredSelections = (): boolean => {
    const missing: string[] = [];
    if (!regionId) missing.push("Bundesland");
    if (!schulform) missing.push("Schulform");
    if (!fach) missing.push("Fach");
    if (!klassenstufe) missing.push("Klassenstufe");
    if (missing.length > 0) {
      setShowValidationErrors(true);
      setError(`Bitte wähle zuerst ${missing.join(", ")} aus.`);
      return false;
    }
    setShowValidationErrors(false);
    return true;
  };

  const handleGenerateSingle = async () => {
    if (!validateRequiredSelections()) return;
    setLoading(true);
    setError(null);
    setLevelVariants(null);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setTimeout(() => {
        previewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
    try {
      const data = await requestWorksheet(niveau, false);
      if (!data) return;
      skipNextAutoSaveRef.current = true;
      let visualOverrides: Partial<StudioStateSnapshot> = {};
      if (pendingVisualDefaultsRef.current) {
        visualOverrides = applyVisualSmartDefaults(
          pendingVisualDefaultsRef.current.fach,
          pendingVisualDefaultsRef.current.klasse
        );
        pendingVisualDefaultsRef.current = null;
      }
      setWorksheet(data);
      setCurrentSavedId(null);
      setCurrentFolder("");
      setCompactMode(false);
      setSpacingMode("normal");
      setSaveStatus("idle");
      setUndoStack([]);
      setRedoStack([]);
      setInsertedObjects([]);
      setFloatingStickers([]);
      fetchBillingStatus();
      if (user) {
        saveWorksheetToCloud(data, true, false, {
          ...visualOverrides,
          compactMode: false,
          spacingMode: "normal",
          insertedObjects: [],
          floatingStickers: [],
          folder: undefined,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAllLevels = async () => {
    if (!validateRequiredSelections()) return;
    if (isProLocked) {
      openUpgradeModal("diff_set");
      return;
    }
    setLoadingAllLevels(true);
    setError(null);
    try {
      // Leicht versetzter Start (0ms / 450ms / 900ms), um gleichzeitige RPM-Spitzen bei Gemini abzufangen
      const delayed = (ms: number, target: string) =>
        new Promise<WorksheetData | null>((resolve, reject) => {
          setTimeout(() => {
            requestWorksheet(target, true).then(resolve).catch(reject);
          }, ms);
        });
      const [basis, standard, erweitert] = await Promise.all([
        delayed(0, NIVEAUSTUFEN[0].label),
        delayed(450, NIVEAUSTUFEN[1].label),
        delayed(900, NIVEAUSTUFEN[2].label),
      ]);
      if (!basis || !standard || !erweitert) return;
      skipNextAutoSaveRef.current = true;
      let visualOverrides: Partial<StudioStateSnapshot> = {};
      if (pendingVisualDefaultsRef.current) {
        visualOverrides = applyVisualSmartDefaults(
          pendingVisualDefaultsRef.current.fach,
          pendingVisualDefaultsRef.current.klasse
        );
        pendingVisualDefaultsRef.current = null;
      }
      const variants = { basis, standard, erweitert };
      setLevelVariants(variants);
      setActiveVariantKey("standard");
      setWorksheet(standard);
      setCurrentSavedId(null);
      setCurrentFolder("");
      setCompactMode(false);
      setSpacingMode("normal");
      setSaveStatus("idle");
      setUndoStack([]);
      setRedoStack([]);
      setInsertedObjects([]);
      setFloatingStickers([]);
      fetchBillingStatus();
      if (user) {
        saveWorksheetToCloud(standard, true, false, {
          ...visualOverrides,
          compactMode: false,
          spacingMode: "normal",
          insertedObjects: [],
          floatingStickers: [],
          folder: undefined,
        });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Fehler bei der 3-fach-Differenzierung");
    } finally {
      setLoadingAllLevels(false);
    }
  };

  const switchVariant = (key: string) => {
    if (!levelVariants || !levelVariants[key]) return;
    setActiveVariantKey(key);
    setWorksheet(levelVariants[key]);
  };

  // EINZELAUFGABEN-VERFEINERUNG & MANIPULATION DIREKT AM BLATT
  const handleRefineTask = async (idx: number, action: string) => {
    if (!worksheet) return;
    const task = worksheet.aufgaben[idx];
    const sol = worksheet.musterloesung.find((m) => m.nummer === task.nummer);
    setRefiningTaskIdx(idx);
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/refine-task", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action,
          taskText: task.text,
          currentSolution: sol?.loesung || "",
          contextText: worksheet.einstiegstext || "",
          fach: worksheet.meta?.fach || fach,
          klassenstufe: worksheet.meta?.klassenstufe || klassenstufe,
          titel: worksheet.titel,
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        openUpgradeModal("limit", data?.error || null);
        fetchBillingStatus();
        return;
      }
      if (!res.ok) throw new Error(data.error || "Fehler bei Anpassung");

      pushUndoSnapshot();
      const updatedAufgaben = [...worksheet.aufgaben];
      updatedAufgaben[idx] = {
        ...task,
        text: data.text,
        anforderungsbereich: data.anforderungsbereich || task.anforderungsbereich,
      };

      const hasMatchingSol = worksheet.musterloesung.some((m) => m.nummer === task.nummer);
      const updatedSolutions = hasMatchingSol
        ? worksheet.musterloesung.map((m) =>
            m.nummer === task.nummer ? { ...m, loesung: data.loesung } : m
          )
        : [...worksheet.musterloesung, { nummer: task.nummer, loesung: data.loesung }];

      setWorksheet({
        ...worksheet,
        aufgaben: updatedAufgaben,
        musterloesung: updatedSolutions,
      });
      fetchBillingStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler bei Aufgaben-Anpassung");
    } finally {
      setRefiningTaskIdx(null);
    }
  };

  const handleAddNewTask = async () => {
    if (!worksheet) return;
    setRefiningTaskIdx("new");
    try {
      const headers = await getAuthHeaders(true);
      const res = await fetch("/api/refine-task", {
        method: "POST",
        headers,
        body: JSON.stringify({
          action: "new_task",
          contextText: worksheet.einstiegstext || "",
          fach: worksheet.meta?.fach || fach,
          klassenstufe: worksheet.meta?.klassenstufe || klassenstufe,
          titel: worksheet.titel,
          customPrompt: newTaskWish.trim() || undefined,
          existingTasks: worksheet.aufgaben.map((a) => a.text),
        }),
      });
      const data = await res.json();
      if (res.status === 402) {
        openUpgradeModal("limit", data?.error || null);
        fetchBillingStatus();
        return;
      }
      if (!res.ok) throw new Error(data.error || "Fehler beim Ergänzen");

      pushUndoSnapshot();
      const nextNum = worksheet.aufgaben.length + 1;
      setWorksheet({
        ...worksheet,
        aufgaben: [
          ...worksheet.aufgaben,
          {
            nummer: nextNum,
            anforderungsbereich: data.anforderungsbereich || "AFB II",
            typ: "Zusatzaufgabe",
            punkte: 6,
            text: data.text,
            schreiblinien: 4,
          },
        ],
        musterloesung: [
          ...worksheet.musterloesung,
          { nummer: nextNum, loesung: data.loesung },
        ],
      });
      setNewTaskWish("");
      setSavedNotice(`Aufgabe ${nextNum} ergänzt`);
      setTimeout(() => setSavedNotice(null), 3000);
      fetchBillingStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Ergänzen");
    } finally {
      setRefiningTaskIdx(null);
    }
  };

  const addManualTask = () => {
    if (!worksheet) return;
    pushUndoSnapshot();
    const nextNum = worksheet.aufgaben.length + 1;
    setWorksheet({
      ...worksheet,
      aufgaben: [
        ...worksheet.aufgaben,
        {
          nummer: nextNum,
          anforderungsbereich: "AFB II",
          typ: "Eigene Aufgabe",
          punkte: 4,
          text: "**Bearbeite** die Aufgabe (hier klicken zum Schreiben)...",
          schreiblinien: 3,
        },
      ],
      musterloesung: [
        ...worksheet.musterloesung,
        { nummer: nextNum, loesung: "Eigene Musterlösung hier eintragen..." },
      ],
    });
  };

  const adjustPartnerBLines = (idx: number, delta: number) => {
    if (!worksheet?.partnerB) return;
    pushUndoSnapshot();
    const updated = [...worksheet.partnerB.aufgaben];
    updated[idx] = {
      ...updated[idx],
      schreiblinien: Math.max(0, Math.min(12, updated[idx].schreiblinien + delta)),
    };
    setWorksheet({ ...worksheet, partnerB: { ...worksheet.partnerB, aufgaben: updated } });
  };

  const updatePartnerBAufgabeText = (idx: number, newText: string) => {
    if (!worksheet?.partnerB) return;
    const cleaned = newText.replace(/\\n/g, "\n").replace(/^\s*\d+\.\s*/, "").trim();
    if (cleaned === worksheet.partnerB.aufgaben[idx]?.text) return;
    pushUndoSnapshot();
    const updated = [...worksheet.partnerB.aufgaben];
    updated[idx] = { ...updated[idx], text: cleaned };
    setWorksheet({ ...worksheet, partnerB: { ...worksheet.partnerB, aufgaben: updated } });
  };

  const adjustLines = (idx: number, delta: number) => {
    if (!worksheet) return;
    pushUndoSnapshot();
    const updated = [...worksheet.aufgaben];
    updated[idx] = {
      ...updated[idx],
      schreiblinien: Math.max(0, Math.min(12, updated[idx].schreiblinien + delta)),
    };
    setWorksheet({ ...worksheet, aufgaben: updated });
  };

  const adjustPoints = (idx: number, delta: number) => {
    if (!worksheet) return;
    pushUndoSnapshot();
    const updated = [...worksheet.aufgaben];
    const currentPts = updated[idx].punkte || 4;
    updated[idx] = {
      ...updated[idx],
      punkte: Math.max(1, Math.min(50, currentPts + delta)),
    };
    setWorksheet({ ...worksheet, aufgaben: updated });
  };

  const reorderTask = (fromIdx: number, toIdx: number) => {
    if (!worksheet) return;
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= worksheet.aufgaben.length ||
      toIdx >= worksheet.aufgaben.length
    ) {
      return;
    }
    pushUndoSnapshot();

    const oldTasks = worksheet.aufgaben;
    const solByNum = new Map(worksheet.musterloesung.map((m) => [m.nummer, m.loesung]));
    const paired = oldTasks.map((t, i) => ({
      task: t,
      loesung: solByNum.get(t.nummer) ?? worksheet.musterloesung[i]?.loesung ?? "",
    }));

    const [removed] = paired.splice(fromIdx, 1);
    paired.splice(toIdx, 0, removed);

    const renumberedTasks = paired.map((p, i) => ({ ...p.task, nummer: i + 1 }));
    const renumberedSols = paired.map((p, i) => ({ nummer: i + 1, loesung: p.loesung }));

    setWorksheet({
      ...worksheet,
      aufgaben: renumberedTasks,
      musterloesung: renumberedSols,
    });
  };

  const moveTask = (idx: number, direction: -1 | 1) => {
    reorderTask(idx, idx + direction);
  };

  const deleteTask = (idx: number) => {
    if (!worksheet || worksheet.aufgaben.length <= 1) return;
    pushUndoSnapshot();

    const oldTasks = worksheet.aufgaben;
    const solByNum = new Map(worksheet.musterloesung.map((m) => [m.nummer, m.loesung]));
    const remaining = oldTasks
      .map((t, i) => ({
        task: t,
        loesung: solByNum.get(t.nummer) ?? worksheet.musterloesung[i]?.loesung ?? "",
      }))
      .filter((_, i) => i !== idx);

    const renumberedTasks = remaining.map((p, i) => ({ ...p.task, nummer: i + 1 }));
    const renumberedSols = remaining.map((p, i) => ({ nummer: i + 1, loesung: p.loesung }));

    setWorksheet({
      ...worksheet,
      aufgaben: renumberedTasks,
      musterloesung: renumberedSols,
    });
  };

  const updateMetaField = (key: keyof NonNullable<WorksheetData["meta"]>, val: string) => {
    if (!worksheet) return;
    const currentMeta = worksheet.meta || {
      fach,
      klassenstufe,
      regionLabel: regionObj.label,
      isExam,
      headerBadge: isExam ? "Klassenarbeit / Test" : "Arbeitsblatt",
      fieldRight1: "Name: ______________________",
      fieldRight2: worksheet.isPartnerarbeit ? "Partner/in: ________________" : "Datum: ____________",
    };
    setWorksheet({
      ...worksheet,
      meta: { ...currentMeta, [key]: val },
    });
  };

  const updateAufgabeText = (idx: number, newText: string) => {
    if (!worksheet) return;
    const cleaned = newText.replace(/\\n/g, "\n").replace(/^\s*\d+\.\s*/, "").trim();
    if (cleaned === worksheet.aufgaben[idx]?.text) return;
    pushUndoSnapshot();
    const updated = [...worksheet.aufgaben];
    updated[idx] = { ...updated[idx], text: cleaned };
    setWorksheet({ ...worksheet, aufgaben: updated });
  };

  const updateTableCell = (rIdx: number, cIdx: number, val: string) => {
    if (!worksheet?.tabelle) return;
    const newRows = worksheet.tabelle.zeilen.map((r, ri) =>
      ri === rIdx ? r.map((c, ci) => (ci === cIdx ? val : c)) : r
    );
    setWorksheet({
      ...worksheet,
      tabelle: { ...worksheet.tabelle, zeilen: newRows },
    });
  };

  // Word (.docx) Export nutzt die eingefrorenen Snapshot-Metadaten, fette Operatoren, echte Zeilenumbrüche & eingefügte Objekte
  const handleDownloadDocx = async () => {
    if (!worksheet) return;
    if (isProLocked) {
      openUpgradeModal("word");
      return;
    }

    const sheetFach = worksheet.meta?.fach || fach;
    const sheetKlasse = worksheet.meta?.klassenstufe || klassenstufe;
    const sheetIsExam = worksheet.meta?.isExam ?? isExam;
    const accentHex = (theme.hex || "#0F4C5C").replace("#", "");
    const totalPts = worksheet.aufgaben.reduce((sum, a) => sum + (a.punkte || 0), 0);

    const docxFontName =
      fontStyle === "serif"
        ? "Georgia"
        : fontStyle === "mono"
        ? "Consolas"
        : fontStyle === "grundschule"
        ? "Century Gothic"
        : fontStyle === "freundlich"
        ? "Verdana"
        : fontStyle === "hand"
        ? "Comic Sans MS"
        : "Calibri";

    const buildFormattedRuns = (rawText: string, size = 22, color?: string): TextRun[] => {
      const normalized = rawText
        .replace(/\\n/g, "\n")
        .replace(/\s+(?=[a-e]\)\s)/g, "\n")
        .replace(/\s+(?=□\s)/g, "\n")
        .replace(/\s+(?=Frage\s+[2-9]\d*:)/g, "\n");
      const lines = normalized.split("\n");
      const runs: TextRun[] = [];
      lines.forEach((line, lineIdx) => {
        const tokens = parseInlineTokens(line);
        tokens.forEach((tok, tokIdx) => {
          if (!tok.text) return;
          runs.push(
            new TextRun({
              text: tok.text,
              font: docxFontName,
              bold: Boolean(tok.bold),
              italics: Boolean(tok.italic),
              strike: Boolean(tok.strike),
              ...(tok.underline ? { underline: {} } : {}),
              size,
              ...(color ? { color } : {}),
              ...(lineIdx > 0 && tokIdx === 0 ? { break: 1 } : {}),
            })
          );
        });
      });
      return runs;
    };

    const appendAnswerArea = (target: (Paragraph | Table)[], linesCount: number) => {
      if (linesCount <= 0) return;
      if (answerStyle === "karo") {
        const rowsCount = Math.max(4, linesCount * 2);
        const colsCount = 26;
        const gridRows = Array.from({ length: rowsCount }).map(
          () =>
            new TableRow({
              children: Array.from({ length: colsCount }).map(
                () =>
                  new TableCell({
                    width: { size: Math.floor(100 / colsCount), type: WidthType.PERCENTAGE },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" },
                      bottom: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" },
                      left: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" },
                      right: { style: BorderStyle.SINGLE, size: 2, color: "CBD5E1" },
                    },
                    children: [new Paragraph({ children: [new TextRun({ text: " ", size: 14 })] })],
                  })
              ),
            })
        );
        target.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: gridRows }));
        target.push(new Paragraph({ text: "", spacing: { after: 140 } }));
      } else if (answerStyle === "linien" || answerStyle === "grundschule_lineatur") {
        for (let i = 0; i < linesCount; i++) {
          target.push(
            new Paragraph({
              border: { bottom: { color: "CBD5E1", space: 1, style: BorderStyle.SINGLE, size: 6 } },
              spacing: { after: 220 },
            })
          );
        }
      } else {
        target.push(new Paragraph({ text: "", spacing: { after: linesCount * 220 } }));
      }
    };

    const appendInsertedObject = async (target: (Paragraph | Table)[], obj: InsertedObject) => {
      if (obj.type === "bild" && obj.imageUrl?.startsWith("data:image/")) {
        const pct = getImageWidthPct(obj);
        const widthPx = Math.max(95, Math.min(540, Math.round((540 * pct) / 100)));
        const alignVal =
          obj.imageAlign === "left"
            ? AlignmentType.LEFT
            : obj.imageAlign === "right"
            ? AlignmentType.RIGHT
            : AlignmentType.CENTER;
        const prepared = await prepareDataUrlForDocx(obj.imageUrl, widthPx);
        if (prepared) {
          target.push(
            new Paragraph({
              alignment: alignVal,
              children: [
                new ImageRun({
                  type: prepared.imgType,
                  data: prepared.bytes,
                  transformation: { width: prepared.width, height: prepared.height },
                }),
              ],
              spacing: { before: 140, after: 80 },
            }),
            new Paragraph({
              alignment: alignVal,
              children: [new TextRun({ text: `Abb.: ${obj.title}`, italics: true, size: 18, color: "64748B" })],
              spacing: { after: 180 },
            })
          );
        }
      } else if (obj.type === "zeichenfeld") {
        target.push(
          new Paragraph({
            children: [new TextRun({ text: "Platz für deine Zeichnung / Skizze:", bold: true, size: 20 })],
            spacing: { before: 140, after: 80 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    borders: {
                      top: { style: BorderStyle.DASHED, size: 6, color: "94A3B8" },
                      bottom: { style: BorderStyle.DASHED, size: 6, color: "94A3B8" },
                      left: { style: BorderStyle.DASHED, size: 6, color: "94A3B8" },
                      right: { style: BorderStyle.DASHED, size: 6, color: "94A3B8" },
                    },
                    children: [new Paragraph({ text: "", spacing: { after: 1800 } })],
                  }),
                ],
              }),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 140 } })
        );
      } else if (obj.type === "tabelle") {
        const headers =
          Array.isArray(obj.tableHeaders) && obj.tableHeaders.length > 0
            ? obj.tableHeaders
            : ["Spalte 1", "Spalte 2", "Spalte 3"];
        const colCount = headers.length;
        const rows =
          Array.isArray(obj.tableRows) && obj.tableRows.length > 0
            ? obj.tableRows
            : [
                Array.from({ length: colCount }, () => ""),
                Array.from({ length: colCount }, () => ""),
                Array.from({ length: colCount }, () => ""),
              ];
        const hasHeader = obj.tableHasHeader !== false;
        const cellSpacingAfter = obj.tableTallRows ? 360 : 140;
        const colWidthPct = Math.max(10, Math.floor(100 / colCount));
        if (obj.title) {
          target.push(
            new Paragraph({
              children: [new TextRun({ text: obj.title, bold: true, size: 21, color: accentHex })],
              spacing: { before: 140, after: 80 },
            })
          );
        }
        target.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              ...(hasHeader
                ? [
                    new TableRow({
                      children: headers.map(
                        (h) =>
                          new TableCell({
                            width: { size: colWidthPct, type: WidthType.PERCENTAGE },
                            margins: { top: 80, bottom: 80, left: 100, right: 100 },
                            children: [
                              new Paragraph({
                                children: [new TextRun({ text: h || "", bold: true, size: 19, color: accentHex })],
                              }),
                            ],
                          })
                      ),
                    }),
                  ]
                : []),
              ...rows.map(
                (r) =>
                  new TableRow({
                    children: Array.from({ length: colCount }, (_, cIdx) => {
                      const val = r[cIdx] ?? "";
                      return new TableCell({
                        width: { size: colWidthPct, type: WidthType.PERCENTAGE },
                        margins: { top: 80, bottom: 80, left: 100, right: 100 },
                        children: [
                          new Paragraph({
                            children: [new TextRun({ text: val, size: 19, color: "1E293B" })],
                            spacing: { after: val ? 60 : cellSpacingAfter },
                          }),
                        ],
                      });
                    }),
                  })
              ),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 140 } })
        );
      } else if (obj.type === "prokontra") {
        target.push(
          new Paragraph({
            children: [new TextRun({ text: "Gegenüberstellung (Pro & Kontra):", bold: true, size: 20 })],
            spacing: { before: 140, after: 80 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [new Paragraph({ children: [new TextRun({ text: "+ Vorteile / Pro", bold: true, size: 20, color: "047857" })] })],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    children: [new Paragraph({ children: [new TextRun({ text: "− Nachteile / Kontra", bold: true, size: 20, color: "BE123C" })] })],
                  }),
                ],
              }),
              ...Array.from({ length: 3 }).map(
                () =>
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        children: [new Paragraph({ text: "", spacing: { after: 280 } })],
                      }),
                      new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        children: [new Paragraph({ text: "", spacing: { after: 280 } })],
                      }),
                    ],
                  })
              ),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 140 } })
        );
      } else if (obj.type === "zeitstrahl") {
        target.push(
          new Paragraph({
            children: [new TextRun({ text: "Zeitstrahl – Trage die wichtigsten Stationen ein:", bold: true, size: 20 })],
            spacing: { before: 140, after: 80 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [1, 2, 3, 4].map(
                  (n) =>
                    new TableCell({
                      width: { size: 25, type: WidthType.PERCENTAGE },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: `Station ${n} (Jahr/Datum)`, bold: true, size: 18, color: accentHex })],
                        }),
                        new Paragraph({ text: "", spacing: { after: 500 } }),
                      ],
                    })
                ),
              }),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 140 } })
        );
      } else if (obj.type === "merksatz" || obj.type === "sprechblase") {
        target.push(
          new Paragraph({
            border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 18 } },
            children: [
              new TextRun({
                text: obj.type === "merksatz" ? "Merke dir: " : "Tipp: ",
                bold: true,
                size: 20,
                color: accentHex,
              }),
              new TextRun({ text: obj.title || "Wichtiger Hinweis", size: 20 }),
            ],
            spacing: { before: 140, after: 180 },
          })
        );
      } else if (obj.type === "qrcode") {
        const qrTargetUrl = obj.qrUrl || "https://lehrreich-studio.de";
        const qrBytes = await generateQrCodePngBytes(qrTargetUrl, 160);
        const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" };
        if (qrBytes) {
          target.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  cantSplit: true,
                  children: [
                    new TableCell({
                      width: { size: 22, type: WidthType.PERCENTAGE },
                      borders: { top: thinBorder, bottom: thinBorder, left: thinBorder, right: noBorder },
                      margins: { top: 100, bottom: 100, left: 120, right: 80 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [
                            new ImageRun({
                              type: "png",
                              data: qrBytes,
                              transformation: { width: 92, height: 92 },
                            }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      width: { size: 78, type: WidthType.PERCENTAGE },
                      borders: { top: thinBorder, bottom: thinBorder, left: noBorder, right: thinBorder },
                      margins: { top: 120, bottom: 120, left: 80, right: 120 },
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: obj.title || "Digitales Zusatzmaterial (QR-Code)",
                              bold: true,
                              size: 21,
                              color: accentHex,
                            }),
                          ],
                          spacing: { after: 60 },
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: "Scanne den QR-Code oder öffne den Link:",
                              size: 18,
                              color: "64748B",
                            }),
                          ],
                          spacing: { after: 40 },
                        }),
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: qrTargetUrl,
                              size: 18,
                              color: "1E293B",
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            new Paragraph({ text: "", spacing: { after: 140 } })
          );
        } else {
          target.push(
            new Paragraph({
              border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 16 } },
              children: [
                new TextRun({
                  text: `${obj.title || "Digitales Zusatzmaterial (QR-Code)"}: `,
                  bold: true,
                  size: 20,
                  color: accentHex,
                }),
                new TextRun({ text: qrTargetUrl, size: 19, color: "1E293B" }),
              ],
              spacing: { before: 140, after: 180 },
            })
          );
        }
      } else if (obj.type === "rechenmauer") {
        const brickBorder = { style: BorderStyle.SINGLE, size: 8, color: "334155" };
        const noneBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const makeBrick = (text: string, visible: boolean) =>
          new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            borders: visible
              ? { top: brickBorder, bottom: brickBorder, left: brickBorder, right: brickBorder }
              : { top: noneBorder, bottom: noneBorder, left: noneBorder, right: noneBorder },
            margins: { top: 100, bottom: 100, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: text || " ", bold: true, size: 22 })],
              }),
            ],
          });

        target.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "Rechenmauer – Addiere immer zwei nebeneinanderliegende Steine:",
                bold: true,
                size: 20,
                color: accentHex,
              }),
            ],
            spacing: { before: 140, after: 100 },
          }),
          new Table({
            width: { size: 70, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [makeBrick("", false), makeBrick("", true), makeBrick("", false)],
              }),
              new TableRow({
                children: [makeBrick("", true), makeBrick("", true), makeBrick("", false)],
              }),
              new TableRow({
                children: [makeBrick("4", true), makeBrick("3", true), makeBrick("5", true)],
              }),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 160 } })
        );
      } else if (obj.type === "zahlenstrahl") {
        const ticks = ["0", "2", "4", "___", "8", "10", "___", "14", "16", "___", "20"];
        const topLine = { style: BorderStyle.SINGLE, size: 12, color: "1E293B" };
        const noB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
        const tickB = { style: BorderStyle.SINGLE, size: 6, color: "64748B" };
        target.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "Zahlenstrahl – Trage die fehlenden Zahlen ein:",
                bold: true,
                size: 20,
                color: accentHex,
              }),
            ],
            spacing: { before: 140, after: 100 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ticks.map(
                  (t) =>
                    new TableCell({
                      width: { size: 9, type: WidthType.PERCENTAGE },
                      borders: { top: topLine, bottom: noB, left: tickB, right: noB },
                      margins: { top: 80, bottom: 80, left: 20, right: 20 },
                      children: [
                        new Paragraph({
                          alignment: AlignmentType.CENTER,
                          children: [new TextRun({ text: t, bold: true, size: 19 })],
                        }),
                      ],
                    })
                ),
              }),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 160 } })
        );
      } else if (obj.type === "zwanzigerfeld") {
        const filled = new Set(obj.dotsFilled || []);
        const gridBorder = { style: BorderStyle.SINGLE, size: 6, color: "334155" };
        const makeRow = (rowIdx: number) =>
          new TableRow({
            children: Array.from({ length: 10 }).map((_, colIdx) => {
              const dotIdx = rowIdx * 10 + colIdx;
              const isMarked = filled.has(dotIdx);
              return new TableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                borders: { top: gridBorder, bottom: gridBorder, left: gridBorder, right: gridBorder },
                margins: { top: 80, bottom: 80, left: 40, right: 40 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new TextRun({
                        text: isMarked ? "●" : "○",
                        bold: true,
                        size: 26,
                        color: isMarked ? accentHex : "64748B",
                      }),
                    ],
                  }),
                ],
              });
            }),
          });

        target.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "Zwanzigerfeld – Male passende Plättchen aus:",
                bold: true,
                size: 20,
                color: accentHex,
              }),
            ],
            spacing: { before: 140, after: 100 },
          }),
          new Table({
            width: { size: 80, type: WidthType.PERCENTAGE },
            rows: [makeRow(0), makeRow(1)],
          }),
          new Paragraph({ text: "", spacing: { after: 160 } })
        );
      }
    };

    const schoolHeaderBlocks: (Paragraph | Table)[] = [];
    if (
      schoolProfile.enabled &&
      (schoolProfile.schoolName.trim() ||
        schoolProfile.teacherShort.trim() ||
        schoolProfile.logoDataUrl)
    ) {
      const headerRuns: (TextRun | ImageRun)[] = [];
      if (schoolProfile.logoDataUrl && schoolProfile.logoDataUrl.startsWith("data:image/")) {
        try {
          const logoB64 = schoolProfile.logoDataUrl.split(",")[1];
          const bin = atob(logoB64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const isPng = schoolProfile.logoDataUrl.includes("image/png");
          headerRuns.push(
            new ImageRun({
              type: isPng ? "png" : "jpg",
              data: bytes,
              transformation: { width: 32, height: 32 },
            }),
            new TextRun({ text: "   ", size: 18 })
          );
        } catch {
          // ignore logo conversion error
        }
      }
      if (schoolProfile.schoolName.trim()) {
        headerRuns.push(
          new TextRun({
            text: schoolProfile.schoolName.trim(),
            bold: true,
            size: 20,
            color: "1E293B",
          })
        );
      }
      if (schoolProfile.teacherShort.trim()) {
        headerRuns.push(
          new TextRun({
            text: `${schoolProfile.schoolName.trim() ? "  ·  " : ""}${schoolProfile.teacherShort.trim()}`,
            size: 18,
            color: "64748B",
          })
        );
      }
      if (headerRuns.length > 0) {
        schoolHeaderBlocks.push(
          new Paragraph({
            children: headerRuns,
            spacing: { after: 120 },
          })
        );
      }
    }

    if (worksheet.isGruppenarbeit && Array.isArray(worksheet.gruppen) && worksheet.gruppen.length > 0) {
      const groupChildren: (Paragraph | Table)[] = [];
      const totalGroups = worksheet.gruppen.length;
      const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: "94A3B8" };
      const tblBorders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };

      worksheet.gruppen.forEach((group, gIdx) => {
        groupChildren.push(
          new Paragraph({
            border: { bottom: { color: accentHex, space: 4, style: BorderStyle.SINGLE, size: 10 } },
            pageBreakBefore: gIdx > 0,
            children: [
              new TextRun({
                text: `${sheetFach} · ${sheetKlasse} · Gruppe ${group.nummer} von ${totalGroups}`,
                bold: true,
                size: 20,
                color: accentHex,
              }),
              new TextRun({
                text: `       ${worksheet.meta?.fieldRight1 || "Name: ______________________"}   ${worksheet.meta?.fieldRight2 || "Datum: ____________"}`,
                size: 19,
                color: "64748B",
              }),
            ],
            spacing: { after: 180 },
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: group.gruppenName || `Gruppe ${group.nummer}`,
                bold: true,
                size: 21,
                color: accentHex,
              }),
            ],
            spacing: { after: 60 },
          }),
          new Paragraph({
            children: [new TextRun({ text: worksheet.titel, bold: true, size: 30, color: "0F172A" })],
            spacing: { after: 140 },
          })
        );

        if (!group.hideAuftrag && (group.rolleOderAuftrag || worksheet.ablaufHinweis)) {
          const auftragHeading = group.auftragTitel ?? "Euer Gruppenauftrag";
          groupChildren.push(
            new Paragraph({
              border: { left: { color: accentHex, space: 8, style: BorderStyle.SINGLE, size: 14 } },
              children: [
                ...(auftragHeading
                  ? [new TextRun({ text: `${auftragHeading}: `, bold: true, size: 20, color: accentHex })]
                  : []),
                new TextRun({ text: group.rolleOderAuftrag || worksheet.ablaufHinweis || "", size: 20 }),
              ],
              spacing: { after: 180 },
            })
          );
        }

        if (group.materialText) {
          groupChildren.push(
            new Paragraph({
              border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 18 } },
              children: [
                ...(group.textTitel
                  ? [
                      new TextRun({ text: group.textTitel, bold: true, size: 22, color: "0F172A" }),
                      new TextRun({ text: "", break: 1 }),
                    ]
                  : []),
                ...buildFormattedRuns(group.materialText, 21),
              ],
              spacing: { after: 200 },
            })
          );
        }

        if (group.wortliste && group.wortliste.length > 0) {
          groupChildren.push(
            new Paragraph({
              children: [
                new TextRun({ text: "Worterklärung: ", bold: true, size: 19 }),
                new TextRun({ text: group.wortliste.join("  •  "), size: 19 }),
              ],
              spacing: { after: 180 },
            })
          );
        }

        (group.aufgaben || []).forEach((aufg) => {
          const cleanBody = aufg.text.replace(/^\s*\d+\.\s*/, "");
          groupChildren.push(
            new Paragraph({
              children: [
                new TextRun({ text: `${aufg.nummer}. `, bold: true, size: 22 }),
                ...buildFormattedRuns(cleanBody, 22),
                ...(showAfb && aufg.anforderungsbereich
                  ? [new TextRun({ text: `   [${aufg.anforderungsbereich}]`, size: 18, color: "64748B" })]
                  : []),
              ],
              spacing: { before: 120, after: 100 },
            })
          );
          appendAnswerArea(groupChildren, aufg.schreiblinien);
        });

        groupChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text: "Unsere 2–3 wichtigsten Stichpunkte für die Tafel / Präsentation:",
                bold: true,
                size: 20,
              }),
            ],
            spacing: { before: 160, after: 100 },
          })
        );
        appendAnswerArea(groupChildren, 3);
      });

      // GEMEINSAMES SICHERUNGSBLATT (SCHÜLERKOPIE)
      if (worksheet.sicherung) {
        const spalten = worksheet.sicherung.spalten?.length
          ? worksheet.sicherung.spalten
          : ["Gruppe & Teilthema", "Wichtigste Ergebnisse", "Beispiel / Fazit"];
        groupChildren.push(
          new Paragraph({
            pageBreakBefore: true,
            border: { bottom: { color: accentHex, space: 4, style: BorderStyle.SINGLE, size: 10 } },
            children: [
              new TextRun({
                text: `${sheetFach} · ${sheetKlasse} · Gemeinsame Sicherung`,
                bold: true,
                size: 20,
                color: accentHex,
              }),
            ],
            spacing: { after: 180 },
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: worksheet.sicherung.titel || `${worksheet.titel} – Gemeinsame Sicherung`,
                bold: true,
                size: 30,
                color: "0F172A",
              }),
            ],
            spacing: { after: 100 },
          }),
          new Paragraph({
            children: [new TextRun({ text: worksheet.sicherung.arbeitsauftrag || "", size: 20, color: "475569" })],
            spacing: { after: 200 },
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: spalten.map(
                  (col, cIdx) =>
                    new TableCell({
                      width: { size: cIdx === 0 ? 26 : cIdx === 1 ? 44 : 30, type: WidthType.PERCENTAGE },
                      borders: tblBorders,
                      shading: { fill: "F1F5F9" },
                      margins: { top: 100, bottom: 100, left: 100, right: 100 },
                      children: [new Paragraph({ children: [new TextRun({ text: col, bold: true, size: 20 })] })],
                    })
                ),
              }),
              ...worksheet.gruppen.map(
                (group) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      new TableCell({
                        width: { size: 26, type: WidthType.PERCENTAGE },
                        borders: tblBorders,
                        margins: { top: 100, bottom: 100, left: 100, right: 100 },
                        children: [
                          new Paragraph({
                            children: [
                              new TextRun({
                                text: group.gruppenName || `Gruppe ${group.nummer}`,
                                bold: true,
                                size: 19,
                              }),
                            ],
                          }),
                        ],
                      }),
                      new TableCell({
                        width: { size: 44, type: WidthType.PERCENTAGE },
                        borders: tblBorders,
                        children: [new Paragraph({ text: "", spacing: { after: 900 } })],
                      }),
                      new TableCell({
                        width: { size: 30, type: WidthType.PERCENTAGE },
                        borders: tblBorders,
                        children: [new Paragraph({ text: "", spacing: { after: 900 } })],
                      }),
                    ],
                  })
              ),
            ],
          })
        );
      }

      // LEHRERKOPIE: AUSGEFÜLLTES TAFELBILD + LÖSUNGEN
      groupChildren.push(
        new Paragraph({
          pageBreakBefore: true,
          children: [
            new TextRun({
              text: "Tafelbild & Musterlösung (Lehrerkopie)",
              bold: true,
              size: 26,
              color: accentHex,
            }),
          ],
          spacing: { after: 180 },
        })
      );

      if (worksheet.sicherung?.zeilenMusterloesung?.length) {
        const spalten = worksheet.sicherung.spalten?.length
          ? worksheet.sicherung.spalten
          : ["Gruppe & Teilthema", "Wichtigste Ergebnisse", "Beispiel / Fazit"];
        groupChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: spalten.map(
                  (col, cIdx) =>
                    new TableCell({
                      width: { size: cIdx === 0 ? 26 : cIdx === 1 ? 44 : 30, type: WidthType.PERCENTAGE },
                      borders: tblBorders,
                      shading: { fill: "EEF2FF" },
                      margins: { top: 90, bottom: 90, left: 100, right: 100 },
                      children: [new Paragraph({ children: [new TextRun({ text: col, bold: true, size: 19 })] })],
                    })
                ),
              }),
              ...worksheet.sicherung.zeilenMusterloesung.map(
                (row) =>
                  new TableRow({
                    cantSplit: true,
                    children: [0, 1, 2].map(
                      (cIdx) =>
                        new TableCell({
                          width: { size: cIdx === 0 ? 26 : cIdx === 1 ? 44 : 30, type: WidthType.PERCENTAGE },
                          borders: tblBorders,
                          margins: { top: 90, bottom: 90, left: 100, right: 100 },
                          children: [
                            new Paragraph({
                              children: [
                                new TextRun({
                                  text: row[cIdx] || "",
                                  bold: cIdx === 0,
                                  size: 19,
                                }),
                              ],
                            }),
                          ],
                        })
                    ),
                  })
              ),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 200 } })
        );
      }

      worksheet.musterloesung.forEach((sol) => {
        groupChildren.push(
          new Paragraph({
            children: [
              new TextRun({ text: `Gruppe ${sol.nummer}: `, bold: true, size: 20 }),
              ...buildFormattedRuns(sol.loesung, 20),
            ],
            spacing: { after: 140 },
          })
        );
      });

      const groupDoc = new Document({ sections: [{ children: groupChildren }] });
      const groupBlob = await Packer.toBlob(groupDoc);
      const groupUrl = URL.createObjectURL(groupBlob);
      const groupLink = document.createElement("a");
      groupLink.href = groupUrl;
      groupLink.download = `Gruppenarbeit_${worksheet.titel.replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, "_")}.docx`;
      groupLink.click();
      URL.revokeObjectURL(groupUrl);
      return;
    }

    const docxChildren: (Paragraph | Table)[] = [
      ...schoolHeaderBlocks,
      new Paragraph({
        border: { bottom: { color: accentHex, space: 4, style: BorderStyle.SINGLE, size: 10 } },
        children: [
          new TextRun({ text: `${sheetFach} · ${sheetKlasse}`, bold: true, size: 20, color: accentHex }),
          new TextRun({
            text: `          ${sheetFieldRight1}   ${sheetFieldRight2}`,
            size: 20,
            color: "64748B",
          }),
        ],
        spacing: { after: 200 },
      }),
      new Paragraph({
        alignment:
          worksheet.titleAlign === "center"
            ? AlignmentType.CENTER
            : worksheet.titleAlign === "right"
            ? AlignmentType.RIGHT
            : worksheet.titleAlign === "justify"
            ? AlignmentType.JUSTIFIED
            : AlignmentType.LEFT,
        children: buildFormattedRuns(worksheet.titel, 32, "0F172A").map((r) => r),
        spacing: { after: 80 },
      }),
      new Paragraph({
        alignment:
          worksheet.subtitleAlign === "center"
            ? AlignmentType.CENTER
            : worksheet.subtitleAlign === "right"
            ? AlignmentType.RIGHT
            : worksheet.subtitleAlign === "justify"
            ? AlignmentType.JUSTIFIED
            : AlignmentType.LEFT,
        children: [
          new TextRun({
            text: sheetIsExam
              ? `${worksheet.untertitel} · Gesamtpunktzahl: ____ / ${totalPts} Punkte · Note: ______`
              : worksheet.untertitel,
            italics: true,
            size: 20,
            color: "475569",
          }),
        ],
        spacing: { after: 240 },
      }),
    ];

    const toDocxAlign = (al?: TextAlignMode) =>
      al === "center"
        ? AlignmentType.CENTER
        : al === "right"
        ? AlignmentType.RIGHT
        : al === "justify"
        ? AlignmentType.JUSTIFIED
        : AlignmentType.LEFT;

    const docxLineSpacing =
      lineHeightMode === "eng"
        ? 280
        : lineHeightMode === "weit"
        ? 410
        : lineHeightMode === "sehr_weit"
        ? 470
        : 340;

    if (worksheet.isPartnerarbeit && worksheet.ablaufHinweis) {
      const ablaufHeadingA = worksheet.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt A)";
      docxChildren.push(
        new Paragraph({
          alignment: toDocxAlign(worksheet.ablaufAlign),
          border: { left: { color: accentHex, space: 8, style: BorderStyle.SINGLE, size: 16 } },
          children: [
            ...(ablaufHeadingA
              ? [new TextRun({ text: `${ablaufHeadingA}: `, bold: true, size: 20, color: accentHex })]
              : []),
            ...buildFormattedRuns(worksheet.ablaufHinweis, 20),
          ],
          spacing: { after: 200, line: docxLineSpacing },
        })
      );
    }

    // Eingefügte Objekte ganz oben (über Einführungstext / Material)
    const aboveMaterialObjects = insertedObjects.filter(
      (o) => typeof o.afterTask === "number" && o.afterTask < 0
    );
    for (const obj of aboveMaterialObjects) {
      await appendInsertedObject(docxChildren, obj);
    }

    const baseBeforeTwips =
      spacingMode === "eng" ? 80 : spacingMode === "luftig" ? 240 : 140;
    const baseAfterTwips =
      spacingMode === "eng" ? 120 : spacingMode === "luftig" ? 280 : 200;
    const toTwips = (base: number, offsetPx?: number) =>
      Math.max(0, Math.min(3600, base + Math.round((offsetPx ?? 0) * 15)));

    if (worksheet.materialTyp !== "none" && worksheet.einstiegstext) {
      const matBefore = toTwips(0, worksheet.materialSpacingTop);
      if (worksheet.materialTyp === "infobox") {
        docxChildren.push(
          new Paragraph({
            alignment: toDocxAlign(worksheet.materialAlign),
            border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 18 } },
            children: [
              new TextRun({ text: `${worksheet.infoboxTitel || "Merkkasten"}`, bold: true, size: 22, color: accentHex }),
              new TextRun({ text: "", break: 1 }),
              ...buildFormattedRuns(worksheet.einstiegstext, 21),
            ],
            spacing: { before: matBefore, after: baseAfterTwips, line: docxLineSpacing },
          })
        );
      } else {
        docxChildren.push(
          new Paragraph({
            alignment: toDocxAlign(worksheet.materialAlign),
            border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 16 } },
            children: buildFormattedRuns(worksheet.einstiegstext, 21),
            spacing: { before: matBefore, after: baseAfterTwips, line: docxLineSpacing },
          })
        );
      }
    }

    if (worksheet.materialTyp === "tabelle" && worksheet.tabelle?.spalten?.length) {
      const colCount = worksheet.tabelle.spalten.length;
      const headerRow = new TableRow({
        children: worksheet.tabelle.spalten.map(
          (col) =>
            new TableCell({
              width: { size: Math.floor(100 / colCount), type: WidthType.PERCENTAGE },
              children: [new Paragraph({ children: [new TextRun({ text: col, bold: true, size: 20 })] })],
            })
        ),
      });
      const bodyRows = (worksheet.tabelle.zeilen || []).map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell) =>
                new TableCell({
                  width: { size: Math.floor(100 / colCount), type: WidthType.PERCENTAGE },
                  children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20 })] })],
                })
            ),
          })
      );
      docxChildren.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        })
      );
      docxChildren.push(new Paragraph({ text: "", spacing: { after: 180 } }));
    }

    if (worksheet.wortliste && worksheet.wortliste.length > 0) {
      docxChildren.push(
        new Paragraph({
          alignment: toDocxAlign(worksheet.wortlisteAlign),
          children: [
            new TextRun({ text: "Worterklärung: ", bold: true, size: 20 }),
            new TextRun({ text: worksheet.wortliste.join("  •  "), size: 20 }),
          ],
          spacing: {
            before: toTwips(0, worksheet.wortlisteSpacingTop),
            after: baseAfterTwips,
            line: docxLineSpacing,
          },
        })
      );
    }

    // Eingefügte Objekte vor Aufgabe 1
    const topInsertedObjects = insertedObjects.filter(
      (o) =>
        (typeof o.afterTask === "number"
          ? o.afterTask
          : o.placement === "top"
          ? 0
          : worksheet.aufgaben.length) === 0
    );
    for (const obj of topInsertedObjects) {
      await appendInsertedObject(docxChildren, obj);
    }

    const maxTasks = worksheet.aufgaben.length;
    for (const aufg of worksheet.aufgaben) {
      const cleanBody = aufg.text.replace(/^\s*\d+\.\s*/, "");
      const suffix =
        sheetIsExam && aufg.punkte
          ? `   (${aufg.punkte} Punkte)`
          : showAfb
          ? `   [${aufg.anforderungsbereich}]`
          : "";

      docxChildren.push(
        new Paragraph({
          alignment: toDocxAlign(aufg.textAlign),
          children: [
            new TextRun({ text: `${aufg.nummer}. `, bold: true, size: 22 }),
            ...buildFormattedRuns(cleanBody, 22),
            ...(suffix ? [new TextRun({ text: suffix, size: 18, color: "64748B" })] : []),
          ],
          spacing: {
            before: toTwips(baseBeforeTwips, aufg.spacingTop),
            after: spacingMode === "eng" ? 80 : 120,
            line: docxLineSpacing,
          },
        })
      );

      appendAnswerArea(docxChildren, aufg.schreiblinien);

      // Eingefügte Objekte nach dieser Aufgabe
      const afterTaskObjects = insertedObjects.filter((o) => {
        const rawPos = typeof o.afterTask === "number" ? o.afterTask : 0;
        const clamped = Math.min(maxTasks, Math.max(1, rawPos));
        return rawPos > 0 && clamped === aufg.nummer;
      });
      for (const obj of afterTaskObjects) {
        await appendInsertedObject(docxChildren, obj);
      }
    }

    if (worksheet.isPartnerarbeit && worksheet.partnerB) {
      const pb = worksheet.partnerB;
      docxChildren.push(
        new Paragraph({
          border: { bottom: { color: accentHex, space: 4, style: BorderStyle.SINGLE, size: 10 } },
          children: [
            new TextRun({ text: `${sheetFach} · ${sheetKlasse} · Partner B`, bold: true, size: 20, color: accentHex }),
            new TextRun({
              text: `          ${sheetFieldRight1}   ${sheetFieldRight2}`,
              size: 20,
              color: "64748B",
            }),
          ],
          pageBreakBefore: true,
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [new TextRun({ text: `${worksheet.titel} (Partner B)`, bold: true, size: 32, color: "0F172A" })],
          spacing: { after: 80 },
        }),
        new Paragraph({
          children: [new TextRun({ text: pb.untertitel || worksheet.untertitel, italics: true, size: 20, color: "475569" })],
          spacing: { after: 240 },
        })
      );

      const ablaufTextB = pb.ablaufHinweis !== undefined ? pb.ablaufHinweis : worksheet.ablaufHinweis;
      if (ablaufTextB) {
        const ablaufHeadingB = pb.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt B)";
        docxChildren.push(
          new Paragraph({
            alignment: toDocxAlign(pb.ablaufAlign || worksheet.ablaufAlign),
            border: { left: { color: accentHex, space: 8, style: BorderStyle.SINGLE, size: 16 } },
            children: [
              ...(ablaufHeadingB
                ? [new TextRun({ text: `${ablaufHeadingB}: `, bold: true, size: 20, color: accentHex })]
                : []),
              ...buildFormattedRuns(ablaufTextB, 20),
            ],
            spacing: { after: 200, line: docxLineSpacing },
          })
        );
      }

      if (pb.materialTyp !== "none" && pb.einstiegstext) {
        docxChildren.push(
          new Paragraph({
            border: { left: { color: accentHex, space: 10, style: BorderStyle.SINGLE, size: 16 } },
            children: [
              ...(pb.materialTyp === "infobox"
                ? [new TextRun({ text: `${pb.infoboxTitel || "Rollenkarte / Material B"}`, bold: true, size: 22, color: accentHex }), new TextRun({ text: "", break: 1 })]
                : []),
              ...buildFormattedRuns(pb.einstiegstext, 21),
            ],
            spacing: { after: 220 },
          })
        );
      }

      if (pb.materialTyp === "tabelle" && pb.tabelle?.spalten?.length) {
        const colCountB = pb.tabelle.spalten.length;
        docxChildren.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: pb.tabelle.spalten.map(
                  (col) =>
                    new TableCell({
                      width: { size: Math.floor(100 / colCountB), type: WidthType.PERCENTAGE },
                      children: [new Paragraph({ children: [new TextRun({ text: col, bold: true, size: 20 })] })],
                    })
                ),
              }),
              ...(pb.tabelle.zeilen || []).map(
                (row) =>
                  new TableRow({
                    children: row.map(
                      (cell) =>
                        new TableCell({
                          width: { size: Math.floor(100 / colCountB), type: WidthType.PERCENTAGE },
                          children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20 })] })],
                        })
                    ),
                  })
              ),
            ],
          }),
          new Paragraph({ text: "", spacing: { after: 180 } })
        );
      }

      (pb.aufgaben || []).forEach((aufg) => {
        const cleanBody = aufg.text.replace(/^\s*\d+\.\s*/, "");
        docxChildren.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${aufg.nummer}. `, bold: true, size: 22 }),
              ...buildFormattedRuns(cleanBody, 22),
              ...(showAfb
                ? [new TextRun({ text: `   [${aufg.anforderungsbereich}]`, size: 18, color: "64748B" })]
                : []),
            ],
            spacing: { before: 140, after: 120 },
          })
        );
        appendAnswerArea(docxChildren, aufg.schreiblinien);
      });
    }

    if (sheetIsExam && totalPts > 0) {
      const scale = getGradeScale(totalPts);
      docxChildren.push(
        new Paragraph({
          children: [new TextRun({ text: `Bewertungsschlüssel / Notenspiegel (${totalPts} Punkte gesamt)`, bold: true, size: 22 })],
          spacing: { before: 300, after: 120 },
        })
      );
      const table = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: scale.map(
              (s) =>
                new TableCell({
                  width: { size: 16, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: s.note, bold: true, size: 18 })],
                    }),
                  ],
                })
            ),
          }),
          new TableRow({
            children: scale.map(
              (s) =>
                new TableCell({
                  width: { size: 16, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: `${s.min}–${s.max} P.`, size: 18 })],
                    }),
                  ],
                })
            ),
          }),
        ],
      });
      docxChildren.push(table);
    }

    docxChildren.push(
      new Paragraph({
        children: [new TextRun({ text: "Erwartungshorizont / Musterlösung (Lehrerkopie)", bold: true, size: 26, color: accentHex })],
        pageBreakBefore: true,
        spacing: { after: 200 },
      })
    );

    worksheet.musterloesung.forEach((sol) => {
      docxChildren.push(
        new Paragraph({
          children: [
            new TextRun({ text: `Aufgabe ${sol.nummer}: `, bold: true, size: 21 }),
            ...buildFormattedRuns(sol.loesung, 21),
          ],
          spacing: { after: 160 },
        })
      );
    });

    const doc = new Document({ sections: [{ children: docxChildren }] });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${worksheet.titel.replace(/[^a-zA-Z0-9äöüÄÖÜß_-]/g, "_")}.docx`;
    a.click();
    URL.revokeObjectURL(url);
    if (floatingStickers.length > 0) {
      setSavedNotice(
        "Word-Datei (.docx) geladen · Hinweis: Freie Sticker erscheinen nur im PDF/Druck."
      );
      setTimeout(() => setSavedNotice(null), 4500);
    }
  };

  const fontClass =
    fontStyle === "grundschule"
      ? "sheet-font-grundschule"
      : fontStyle === "freundlich"
      ? "sheet-font-freundlich"
      : fontStyle === "serif"
      ? "sheet-font-serif"
      : fontStyle === "hand"
      ? "sheet-font-hand"
      : fontStyle === "mono"
      ? "sheet-font-mono"
      : "sheet-font-sans";
  const baseBlockGap = spacingMode === "eng" ? 12 : spacingMode === "luftig" ? 28 : 20;
  const totalPoints = worksheet ? worksheet.aufgaben.reduce((sum, a) => sum + (a.punkte || 0), 0) : 0;

  // Aktive Snapshot-Werte für das rechte Blatt (entkoppelt von der linken Formular-Sidebar)
  const sheetFach = worksheet?.meta?.fach || fach;
  const sheetKlasse = worksheet?.meta?.klassenstufe || klassenstufe;
  const sheetRegion = worksheet?.meta?.regionLabel || regionObj.label;
  const sheetIsExam = worksheet?.meta?.isExam ?? isExam;
  const sheetHeaderBadge =
    worksheet?.meta?.headerBadge || (sheetIsExam ? "Klassenarbeit / Test" : "Arbeitsblatt");
  const sheetFieldRight1 = worksheet?.meta?.fieldRight1 || "Name: ______________________";
  const sheetFieldRight2 =
    worksheet?.meta?.fieldRight2 ||
    (worksheet?.isPartnerarbeit ? "Partner/in: ________________" : "Datum: ____________");

  return (
    <div className="print-root min-h-screen bg-[#F3F0E9] text-[#141A1D] flex flex-col">
      {/* TOP NAVIGATION – KLAR & REDUZIERT */}
      <header className="bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E0D5] px-3 sm:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-40 no-print">
        <div className="flex items-center gap-4 sm:gap-7 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img src="/logo.svg" alt="LehrReich Studio Logo" className="w-7 h-7 object-contain" />
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className="font-bold text-base tracking-[-0.025em] text-[#141A1D]">
                Lehr<span className="text-[#0F4C5C]">Reich</span>
              </span>
              <span className="text-[10.5px] font-medium tracking-wide text-[#788388]">
                Studio
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 bg-[#EFECE4] p-1 rounded-xl text-xs font-semibold shrink-0 border border-[#E5E0D5]/80">
            <button
              onClick={() => setActiveTab("generator")}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === "generator"
                  ? "bg-white text-[#141A1D] shadow-2xs"
                  : "text-[#556066] hover:text-[#141A1D]"
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
              Studio
            </button>
            <button
              onClick={() => setActiveTab("katalog")}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === "katalog"
                  ? "bg-white text-[#141A1D] shadow-2xs"
                  : "text-[#556066] hover:text-[#141A1D]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
              Lehrpläne
            </button>
            <button
              onClick={() => setActiveTab("sammlung")}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === "sammlung"
                  ? "bg-white text-[#141A1D] shadow-2xs"
                  : "text-[#556066] hover:text-[#141A1D]"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
              Meine Blätter
              {savedList.length > 0 && (
                <span className="bg-[#E8F2F4] text-[#0F4C5C] px-1.5 py-0.2 rounded-full text-[10px]">
                  {savedList.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* RECHTS: TARIF & KONTO */}
        <div className="flex items-center gap-2 shrink-0">
          {billing && (
            billing.plan === "pro" ? (
              <button
                type="button"
                onClick={() => openUpgradeModal("general")}
                title="LehrReich Pro aktiv – Abo & Rechnungen verwalten"
                className="flex items-center gap-1.5 text-xs font-semibold bg-[#FBF3E2] hover:bg-[#F5E7C8] text-[#8A5B10] border border-[#EAD6A6] px-2.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5 text-[#C68B2C]" />
                <span>{billing.status === "promo" ? "Freimonat" : "Pro"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openUpgradeModal("general")}
                title={`Auf LehrReich Pro (aktuell ${SITE_CONFIG.proPriceMonthly}/Monat statt ${SITE_CONFIG.proPriceRegular}) upgraden oder Gutschein-Code einlösen`}
                className="flex items-center gap-1.5 text-xs font-semibold bg-[#FBF3E2] hover:bg-[#F5E7C8] text-[#8A5B10] border border-[#EAD6A6] px-2.5 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                <Crown className="w-3.5 h-3.5 text-[#C68B2C]" />
                {billing.billingLive && billing.usage.limit !== null ? (
                  <span>
                    <span className="hidden sm:inline">{billing.usage.remaining}/{billing.usage.limit} frei · </span>Pro
                  </span>
                ) : (
                  <span>
                    Pro<span className="hidden sm:inline"> · {SITE_CONFIG.proPriceMonthly}</span>
                  </span>
                )}
              </button>
            )
          )}

          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="hidden lg:inline-block text-xs font-medium bg-[#E8F2F4] text-[#0F4C5C] px-2.5 py-1.5 rounded-xl border border-[#C3DCE2] max-w-[180px] truncate">
                {user.email}
              </span>
              <button
                onClick={handleLogout}
                title="Abmelden"
                className="p-1.5 text-[#556066] hover:text-[#141A1D] rounded-xl border border-[#E5E0D5] bg-white hover:bg-[#FAF9F6] transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setAuthPasswordMode("login");
                setAuthModalOpen(true);
                setAuthError(null);
                setAuthInfoMsg(null);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold bg-[#141A1D] hover:bg-[#242D32] text-white px-3 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              Anmelden
            </button>
          )}
        </div>
      </header>

      {/* MOBILE NAVIGATION TABS */}
      <nav
        aria-label="Mobile Navigation"
        className="flex md:hidden items-center gap-1 bg-white border-b border-slate-200 px-3 py-2 text-xs font-semibold no-print"
      >
        <button
          type="button"
          onClick={() => setActiveTab("generator")}
          className={`flex-1 py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "generator"
              ? "bg-[#E8F2F4] text-[#0F4C5C] border border-[#C3DCE2]"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Studio</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("katalog")}
          className={`flex-1 py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "katalog"
              ? "bg-[#E8F2F4] text-[#0F4C5C] border border-[#C3DCE2]"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Lehrplan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("sammlung")}
          className={`flex-1 py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "sammlung"
              ? "bg-[#E8F2F4] text-[#0F4C5C] border border-[#C3DCE2]"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 shrink-0" />
          <span>Blätter</span>
          {savedList.length > 0 && (
            <span className="bg-[#DCECEF] text-[#0F4C5C] px-1.5 rounded-full text-[10px]">
              {savedList.length}
            </span>
          )}
        </button>
      </nav>

      {/* STRIPE CHECKOUT RÜCKMELDUNG */}
      {checkoutBanner && (
        <div className="no-print bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-3">
          <span className="font-semibold flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
            {checkoutBanner}
          </span>
          <button
            type="button"
            onClick={() => setCheckoutBanner(null)}
            className="text-emerald-700 hover:text-emerald-950 p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* UPGRADE / ABO MODAL */}
      <UpgradeModal
        open={upgradeModalOpen}
        reason={upgradeReason}
        customMessage={upgradeMessage}
        initialInterval={upgradeInitialInterval}
        billing={billing}
        checkoutLoading={checkoutLoading}
        portalLoading={portalLoading}
        billingError={billingError}
        onClose={() => setUpgradeModalOpen(false)}
        onOpenAuth={() => {
          setAuthPasswordMode("login");
          setAuthModalOpen(true);
          setAuthError(null);
          setAuthInfoMsg(null);
        }}
        onStartCheckout={handleStartCheckout}
        onOpenPortal={handleOpenBillingPortal}
        onRedeemPromoCode={handleRedeemPromoCode}
      />

      {/* LOGIN MODAL (E-MAIL & PASSWORT) */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <img src="/logo.svg" alt="LehrReich Studio" className="w-7 h-7" />
                <h3 className="font-bold text-lg">
                  {authPasswordMode === "register"
                    ? "Kostenloses Konto erstellen"
                    : authPasswordMode === "forgot"
                    ? "Passwort zurücksetzen"
                    : authPasswordMode === "set_new"
                    ? "Neues Passwort festlegen"
                    : "Bei LehrReich Studio anmelden"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Schließen"
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* KLARER UMSCHALTER: ANMELDEN | KONTO ERSTELLEN */}
            {authPasswordMode !== "set_new" && (
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl mb-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthPasswordMode("login");
                    setAuthError(null);
                    setAuthInfoMsg(null);
                  }}
                  className={`py-2 px-3 rounded-lg transition cursor-pointer ${
                    authPasswordMode === "login" || authPasswordMode === "forgot"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Anmelden
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthPasswordMode("register");
                    setAuthError(null);
                    setAuthInfoMsg(null);
                  }}
                  className={`py-2 px-3 rounded-lg transition cursor-pointer ${
                    authPasswordMode === "register"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Konto erstellen
                </button>
              </div>
            )}

            {authError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
                {authError}
              </div>
            )}

            {authInfoMsg && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                {authInfoMsg}
              </div>
            )}

            <form onSubmit={handlePasswordAuth} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {authPasswordMode === "login"
                  ? "Melde dich mit deiner E-Mail-Adresse und deinem Passwort an."
                  : authPasswordMode === "register"
                  ? "Erstelle dein kostenloses Konto mit E-Mail und Passwort, um Arbeitsblätter dauerhaft zu speichern."
                  : authPasswordMode === "forgot"
                  ? "Gib deine E-Mail-Adresse ein – wir senden dir einen Link zum Zurücksetzen oder Festlegen deines Passworts."
                  : "Vergib jetzt ein neues Passwort für dein Konto."}
              </p>

              {authPasswordMode !== "set_new" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    E-Mail-Adresse
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="name@schule.de"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F4C5C] focus:outline-none"
                  />
                </div>
              )}

              {authPasswordMode !== "forgot" && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {authPasswordMode === "set_new" ? "Neues Passwort" : "Passwort"}{" "}
                      {(authPasswordMode === "register" || authPasswordMode === "set_new") && (
                        <span className="text-slate-400 font-normal">(mind. 6 Zeichen)</span>
                      )}
                    </label>
                    {authPasswordMode === "login" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthPasswordMode("forgot");
                          setAuthError(null);
                          setAuthInfoMsg(null);
                        }}
                        className="text-[11px] font-semibold text-slate-500 hover:text-[#0F4C5C] cursor-pointer"
                      >
                        Passwort vergessen?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={authPasswordMode === "login" ? "current-password" : "new-password"}
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0F4C5C] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#0F4C5C] hover:opacity-95 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authPasswordMode === "login"
                  ? "Anmelden"
                  : authPasswordMode === "register"
                  ? "Kostenloses Konto erstellen"
                  : authPasswordMode === "forgot"
                  ? "Passwort-Link senden"
                  : "Neues Passwort speichern"}
              </button>

              {authPasswordMode === "forgot" && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthPasswordMode("login");
                      setAuthError(null);
                      setAuthInfoMsg(null);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    ← Zurück zur Anmeldung
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB: MEINE BLÄTTER */}
      {activeTab === "sammlung" && (
        <div className="max-w-5xl mx-auto w-full p-4 sm:p-8">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Meine gespeicherten Arbeitsblätter</h2>
              <p className="text-sm text-slate-500 mt-1">
                Deine Cloud-Bibliothek – sortiere nach Klassen/Ordnern, öffne Blätter jederzeit wieder oder lösche alte Entwürfe.
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={fetchSavedWorksheets}
                className="text-xs font-semibold bg-white border border-slate-300 px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Aktualisieren
              </button>
            )}
          </div>

          {sammlungError && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3">
              <span>{sammlungError}</span>
              <button
                type="button"
                onClick={() => setSammlungError(null)}
                className="text-red-600 hover:text-red-900 p-0.5 cursor-pointer"
                aria-label="Fehlermeldung schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!user ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center max-w-lg mx-auto">
              <Cloud className="w-10 h-10 text-[#0F4C5C] mx-auto mb-3" />
              <h3 className="font-bold text-lg">Melde dich an, um Blätter dauerhaft zu speichern</h3>
              <p className="text-xs text-slate-500 mt-1.5 mb-5">
                Mit deinem kostenlosen Konto werden alle erstellten Arbeitsblätter automatisch gesichert und lassen sich in Ordnern sortieren.
              </p>
              <button
                type="button"
                onClick={() => {
                  setAuthPasswordMode("login");
                  setAuthModalOpen(true);
                  setAuthError(null);
                  setAuthInfoMsg(null);
                }}
                className="bg-[#0F4C5C] hover:opacity-95 text-white text-xs font-semibold px-5 py-2.5 rounded-lg cursor-pointer transition"
              >
                Jetzt kostenlos anmelden
              </button>
            </div>
          ) : loadingSaved ? (
            <div className="text-center py-12 text-slate-500 text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Lade gespeicherte Blätter...
            </div>
          ) : savedList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center">
              <p className="text-sm text-slate-600">Du hast noch keine Arbeitsblätter gespeichert.</p>
              <p className="text-xs text-slate-400 mt-1">
                Neue Arbeitsblätter werden nach dem Erstellen automatisch hier gesichert – oder jederzeit per Klick auf „Speichern“.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("generator")}
                className="mt-4 bg-[#0F4C5C] hover:opacity-95 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition"
              >
                Erstes Arbeitsblatt erstellen
              </button>
            </div>
          ) : (
            (() => {
              const uniqueSubjects = Array.from(
                new Set(savedList.map((item) => item.subject).filter(Boolean))
              ).sort((a, b) => a.localeCompare(b, "de"));

              const worksheetFolders = savedList
                .map((item) => item.data?.studioState?.folder?.trim() || "")
                .filter(Boolean);
              const allFolders = Array.from(new Set([...customFolders, ...worksheetFolders])).sort(
                (a, b) => a.localeCompare(b, "de")
              );
              const uncategorizedCount = savedList.filter(
                (item) => !(item.data?.studioState?.folder || "").trim()
              ).length;

              const q = sammlungSearch.trim().toLowerCase();
              const filteredList = savedList.filter((item) => {
                const itemFolder = (item.data?.studioState?.folder || "").trim();
                if (sammlungFolder === "__none__" && itemFolder !== "") return false;
                if (
                  sammlungFolder !== "alle" &&
                  sammlungFolder !== "__none__" &&
                  itemFolder !== sammlungFolder
                ) {
                  return false;
                }
                if (sammlungSubject !== "alle" && item.subject !== sammlungSubject) return false;
                if (!q) return true;
                return (
                  item.title.toLowerCase().includes(q) ||
                  item.subject.toLowerCase().includes(q) ||
                  item.grade.toLowerCase().includes(q) ||
                  item.region.toLowerCase().includes(q) ||
                  itemFolder.toLowerCase().includes(q)
                );
              });

              return (
                <div className="space-y-4">
                  {/* ORDNER-LEISTE */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSammlungFolder("alle")}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          sammlungFolder === "alle"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Alle ({savedList.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => setSammlungFolder("__none__")}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                          sammlungFolder === "__none__"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        Ohne Ordner ({uncategorizedCount})
                      </button>

                      {allFolders.map((folder) => {
                        const count = savedList.filter(
                          (item) => (item.data?.studioState?.folder || "").trim() === folder
                        ).length;
                        return (
                          <button
                            key={folder}
                            type="button"
                            onClick={() => setSammlungFolder(folder)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                              sammlungFolder === folder
                                ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                : "bg-[#E8F2F4]/60 text-[#0F4C5C] border-[#C3DCE2] hover:bg-[#DCECEF]/70"
                            }`}
                          >
                            <Folder className="w-3.5 h-3.5" />
                            <span>{folder}</span>
                            <span className="opacity-75 text-[10px]">({count})</span>
                          </button>
                        );
                      })}

                      {!showNewFolderInput ? (
                        <button
                          type="button"
                          onClick={() => setShowNewFolderInput(true)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 text-slate-600 hover:border-[#0F4C5C] hover:text-[#0F4C5C] transition cursor-pointer"
                        >
                          <FolderPlus className="w-3.5 h-3.5" />
                          Neuer Ordner
                        </button>
                      ) : (
                        <form onSubmit={handleCreateFolder} className="inline-flex items-center gap-1.5">
                          <input
                            type="text"
                            autoFocus
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="z. B. Klasse 3a / Praxissemester"
                            className="rounded-lg border border-[#0F4C5C] bg-white px-2.5 py-1 text-xs focus:outline-none w-48"
                          />
                          <button
                            type="submit"
                            className="bg-[#0F4C5C] text-white text-xs font-semibold px-2.5 py-1 rounded-lg hover:opacity-95 cursor-pointer"
                          >
                            Anlegen
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNewFolderInput(false);
                              setNewFolderName("");
                            }}
                            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                            aria-label="Abbrechen"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* SUCH- & FILTERLEISTE */}
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center bg-white border border-slate-200 rounded-xl p-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={sammlungSearch}
                        onChange={(e) => setSammlungSearch(e.target.value)}
                        placeholder="Nach Titel, Fach, Klasse, Ordner oder Bundesland suchen..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F4C5C] focus:outline-none transition"
                      />
                    </div>
                    <select
                      value={sammlungSubject}
                      onChange={(e) => setSammlungSubject(e.target.value)}
                      className="text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:bg-white focus:border-[#0F4C5C] focus:outline-none"
                    >
                      <option value="alle">Alle Fächer ({savedList.length})</option>
                      {uniqueSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>

                  {filteredList.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                      <p className="text-sm text-slate-600">
                        {sammlungFolder !== "alle" && sammlungFolder !== "__none__"
                          ? `Im Ordner „${sammlungFolder}“ liegen noch keine Arbeitsblätter.`
                          : "Keine Arbeitsblätter für deine aktuelle Suche gefunden."}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Du kannst jedes Blatt über das Ordner-Menü unten auf der Karte verschieben.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSammlungSearch("");
                          setSammlungSubject("alle");
                          setSammlungFolder("alle");
                        }}
                        className="mt-3 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
                      >
                        Alle Blätter anzeigen
                      </button>
                    </div>
                  ) : (
                    <div className="grid md:grid-cols-2 gap-4">
                      {filteredList.map((item) => {
                        const objCount = item.data?.studioState?.insertedObjects?.length ?? 0;
                        const stickerCount = item.data?.studioState?.floatingStickers?.length ?? 0;
                        const extraCount = objCount + stickerCount;
                        const itemFolder = (item.data?.studioState?.folder || "").trim();
                        const isConfirmingDelete = confirmDeleteId === item.id;
                        const isRenaming = renamingId === item.id;

                        return (
                          <div
                            key={item.id}
                            className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition"
                          >
                            <div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 gap-2">
                                <span className="font-bold text-[#0F4C5C]">
                                  {item.subject} · {item.grade}
                                </span>
                                <span>{new Date(item.created_at).toLocaleDateString("de-DE")}</span>
                              </div>
                              {isRenaming ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    renameSavedWorksheet(item, renameDraft);
                                  }}
                                  className="flex items-center gap-1.5"
                                >
                                  <input
                                    type="text"
                                    autoFocus
                                    value={renameDraft}
                                    onChange={(e) => setRenameDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Escape") {
                                        setRenamingId(null);
                                        setRenameDraft("");
                                      }
                                    }}
                                    aria-label="Neuer Titel"
                                    className="flex-1 min-w-0 rounded-lg border border-[#0F4C5C] bg-white px-2.5 py-1 text-sm font-bold text-slate-900 focus:outline-none"
                                  />
                                  <button
                                    type="submit"
                                    title="Titel speichern"
                                    className="p-1.5 rounded-lg bg-[#0F4C5C] text-white hover:opacity-95 transition cursor-pointer shrink-0"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenamingId(null);
                                      setRenameDraft("");
                                    }}
                                    title="Abbrechen"
                                    className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </form>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="font-bold text-base text-slate-900 leading-snug break-words">
                                    {item.title}
                                  </h3>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenamingId(item.id);
                                      setRenameDraft(item.title);
                                    }}
                                    title="Titel umbenennen"
                                    aria-label={`${item.title} umbenennen`}
                                    className="p-1 rounded-lg text-slate-400 hover:text-[#0F4C5C] hover:bg-[#E8F2F4] transition cursor-pointer shrink-0"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <p className="text-xs text-slate-500">{item.region}</p>
                                {itemFolder && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                    <Folder className="w-2.5 h-2.5" />
                                    {itemFolder}
                                  </span>
                                )}
                                {extraCount > 0 && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E8F2F4] text-[#0F4C5C]">
                                    +{extraCount} Studio-{extraCount === 1 ? "Element" : "Elemente"}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                              {/* ORDNER-ZUWEISUNG */}
                              <div className="flex items-center gap-2">
                                <Folder className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <select
                                  aria-label={`Ordner für ${item.title}`}
                                  value={itemFolder}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === "__create_new__") {
                                      const created = window.prompt(
                                        "Name des neuen Ordners (z. B. Klasse 7b oder Praxissemester):"
                                      );
                                      if (created && created.trim()) {
                                        moveSavedWorksheetToFolder(item, created.trim());
                                      }
                                      return;
                                    }
                                    moveSavedWorksheetToFolder(item, val);
                                  }}
                                  className="flex-1 text-[11px] font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2 py-1 text-slate-700 focus:border-[#0F4C5C] focus:outline-none cursor-pointer"
                                >
                                  <option value="">Ohne Ordner</option>
                                  {allFolders.map((folder) => (
                                    <option key={folder} value={folder}>
                                      Ordner: {folder}
                                    </option>
                                  ))}
                                  <option value="__create_new__">+ Neuen Ordner anlegen…</option>
                                </select>
                              </div>

                              {/* AKTIONEN: ÖFFNEN · KOPIE · LÖSCHEN */}
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => openSavedWorksheet(item)}
                                  className="text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
                                >
                                  Im Studio öffnen →
                                </button>

                                {isConfirmingDelete ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => deleteSavedWorksheet(item.id)}
                                      className="text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 rounded-lg transition cursor-pointer"
                                    >
                                      Wirklich löschen
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-1 rounded-lg transition cursor-pointer"
                                    >
                                      Abbrechen
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => duplicateSavedWorksheet(item)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0F4C5C] px-2 py-1 rounded-lg hover:bg-[#E8F2F4] transition cursor-pointer"
                                      title="Als Kopie duplizieren"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Kopie</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition cursor-pointer"
                                      title="Arbeitsblatt löschen"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Löschen</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* TAB: LEHRPLAN-KATALOG */}
      {activeTab === "katalog" && (
        <div className="max-w-5xl mx-auto w-full p-4 sm:p-8">
          <div className="mb-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="min-w-0 flex-1 md:min-h-[92px]">
              {selectedRegionObj && schulformObj ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F4C5C] bg-[#E8F2F4] px-2.5 py-1 rounded-full mb-2">
                    {selectedRegionObj.label} · {schulform} ({schulformObj.badge})
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold leading-snug">
                    {selectedRegionObj.lehrplanName}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Zeigt ausschließlich die gültigen Jahrgangsstufen ({schulformObj.badge}). Klicke auf ein Themenfeld, um es direkt im Studio zu öffnen.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-xl sm:text-2xl font-bold leading-snug">Lehrplan-Katalog</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Wähle rechts zuerst dein Bundesland und deine Schulform, um die passenden Lehrplan-Themen anzuzeigen.
                  </p>
                </>
              )}
            </div>
            <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-white border border-slate-200 rounded-xl p-2 shadow-2xs">
              <select
                aria-label="Bundesland im Katalog wählen"
                value={regionId}
                onChange={(e) => handleRegionChange(e.target.value)}
                className={`w-full sm:w-[190px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:border-[#0F4C5C] focus:outline-none cursor-pointer truncate ${
                  !regionId
                    ? "border-rose-400 bg-rose-50/40 text-rose-700"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                <option value="">Bundesland wählen...</option>
                {REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Schulform im Katalog wählen"
                value={schulform}
                disabled={!selectedRegionObj}
                onChange={(e) => handleSchulformChange(e.target.value)}
                className={`w-full sm:w-[235px] rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:border-[#0F4C5C] focus:outline-none truncate ${
                  !selectedRegionObj
                    ? "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"
                    : !schulform
                    ? "border-rose-400 bg-rose-50/40 text-rose-700 cursor-pointer"
                    : "border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                }`}
              >
                <option value="">
                  {selectedRegionObj ? "Schulform wählen..." : "Erst Bundesland..."}
                </option>
                {selectedRegionObj?.schulformDetails.map((sf) => (
                  <option key={sf.name} value={sf.name}>
                    {sf.name} ({sf.badge})
                  </option>
                ))}
              </select>
            </div>
          </div>
          {!selectedRegionObj || !schulformObj ? (
            <div className="bg-white rounded-2xl border border-dashed border-rose-300 bg-rose-50/20 p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Bitte wähle oben zuerst dein Bundesland und deine Schulform aus.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Danach siehst du sofort alle passenden Fächer, Klassenstufen und Lehrplan-Themenfelder.
              </p>
            </div>
          ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {Object.keys(CURRICULUM_SUBJECTS)
              .filter((subjectName) => {
                if (
                  subjectName === "Gesellschaftswissenschaften (5/6)" &&
                  selectedRegionObj.id !== "berlin" &&
                  selectedRegionObj.id !== "brandenburg"
                ) {
                  return false;
                }
                return verfuegbareKlassen.some(
                  (g) => getCurriculumTopicsForRegion(selectedRegionObj, schulform, subjectName, g.label).length > 0
                );
              })
              .map((subjectName) => (
                <div key={subjectName} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
                  <h3 className="font-bold text-base text-[#0F4C5C] mb-3">{subjectName}</h3>
                  <div className="space-y-3">
                    {verfuegbareKlassen.map((gradeOpt) => {
                      const themenListe = getCurriculumTopicsForRegion(
                        regionObj,
                        schulform,
                        subjectName,
                        gradeOpt.label
                      );
                      if (themenListe.length === 0) return null;
                      return (
                        <div key={gradeOpt.label}>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                            {gradeOpt.label}
                          </p>
                          <ul className="space-y-1">
                            {themenListe.map((t) => (
                              <li key={t}>
                                <button
                                  onClick={() => {
                                    setFach(subjectName);
                                    setKlassenstufe(gradeOpt.label);
                                    setThema(t);
                                    applySmartDefaults(subjectName, gradeOpt.label);
                                    setModus("lehrplan");
                                    setActiveTab("generator");
                                  }}
                                  className="text-left text-xs text-slate-700 hover:text-[#0F4C5C] hover:underline cursor-pointer"
                                >
                                  → {t}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
          )}
        </div>
      )}

      {/* TAB: ARBEITSBLATT-STUDIO */}
      {activeTab === "generator" && (
        <main className="flex-1 flex flex-col lg:flex-row">
          {/* LINKE SEITE: KLARER 2-SCHRITT-KONFIGURATOR + OPTIONALE FEINABSTIMMUNG */}
          <aside
            data-generator-sidebar="true"
            className={`${
              worksheet && sidebarCollapsed ? "hidden" : "flex"
            } w-full lg:w-[395px] lg:sticky lg:top-14 lg:self-start lg:max-h-[calc(100vh-56px)] bg-[#F7F5F0] border-b lg:border-b-0 lg:border-r border-[#E5E0D5] p-3.5 sm:p-4 overflow-y-auto no-print flex-col gap-3`}
          >
            <div className="space-y-3">
              {/* SCHRITT 1: FORMAT */}
              <div className="p-3.5 rounded-2xl border border-[#E5E0D5] bg-white shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#556066]">
                    1. Format
                  </span>
                  <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#E8F2F4] text-[#0F4C5C]">
                    {sheetFormat === "partnerarbeit"
                      ? "Blatt A & B"
                      : sheetFormat === "gruppenarbeit"
                      ? `${gruppenAnzahl} Gruppen + Tafel`
                      : sheetFormat === "klassenarbeit"
                      ? "Mit Notenspiegel"
                      : "Übungsblatt"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    {
                      id: "arbeitsblatt" as const,
                      title: "Arbeitsblatt",
                      sub: "Übung & Text",
                      Icon: FileText,
                    },
                    {
                      id: "klassenarbeit" as const,
                      title: "Klassenarbeit",
                      sub: "Mit Bewertung",
                      Icon: Award,
                    },
                    {
                      id: "partnerarbeit" as const,
                      title: "Partnerarbeit",
                      sub: "Blatt A & B",
                      Icon: Users,
                    },
                    {
                      id: "gruppenarbeit" as const,
                      title: "Gruppenarbeit",
                      sub: "3–5 Gruppen",
                      Icon: Layers,
                    },
                  ].map((item) => {
                    const active = sheetFormat === item.id;
                    const IconComp = item.Icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSheetFormatChange(item.id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center gap-2 ${
                          active
                            ? "bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-2xs"
                            : "bg-[#FAF9F6] text-[#141A1D] border-[#E5E0D5] hover:border-[#0F4C5C]/40 hover:bg-white"
                        }`}
                      >
                        <IconComp className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-[#0F4C5C]"}`} />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold leading-tight truncate">{item.title}</div>
                          <div className={`text-[10px] mt-0.5 leading-tight truncate ${active ? "text-white/75" : "text-[#788388]"}`}>
                            {item.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Partner-Methode direkt auswählbar, wenn Partnerarbeit aktiv */}
                {sheetFormat === "partnerarbeit" && (
                  <div className="pt-1 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-[#556066]">
                      Methode für Blatt A & B
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        {
                          id: "tandem" as const,
                          title: "Tandem / Informationslücke",
                          desc: "A & B erhalten unterschiedliche Infos und ergänzen sich gegenseitig",
                        },
                        {
                          id: "prokontra" as const,
                          title: "Pro & Kontra Diskussion",
                          desc: "Rollenkarte A (Pro) vs. Rollenkarte B (Kontra) mit Debatte",
                        },
                        {
                          id: "quiz" as const,
                          title: "Gegenseitiges Quiz",
                          desc: "Partner A & B fragen sich gegenseitig mit Kontroll-Lösung ab",
                        },
                      ].map((pm) => {
                        const selected = partnerModus === pm.id;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => setPartnerModus(pm.id)}
                            className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                              selected
                                ? "bg-[#E8F2F4]/80 border-[#0F4C5C] ring-1 ring-[#0F4C5C]/15"
                                : "bg-white border-[#E5E0D5] hover:bg-[#FAF9F6]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-[#0F4C5C]">{pm.title}</span>
                              {selected && <Check className="w-3.5 h-3.5 text-[#0F4C5C]" />}
                            </div>
                            <p className="text-[10px] text-[#6B757A] leading-snug mt-0.5">{pm.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Gruppenarbeit-Optionen direkt auswählbar, wenn Gruppenarbeit aktiv */}
                {sheetFormat === "gruppenarbeit" && (
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-[#556066]">
                        Anzahl Gruppen
                      </label>
                      <div className="flex items-center gap-1">
                        {([3, 4, 5] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setGruppenAnzahl(cnt)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                              gruppenAnzahl === cnt
                                ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                : "bg-[#FAF9F6] text-[#556066] border-[#E5E0D5] hover:bg-white"
                            }`}
                          >
                            {cnt} Gruppen
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-semibold text-[#556066]">
                        Gruppen-Methode
                      </label>
                      <div className="grid grid-cols-1 gap-1.5">
                        {[
                          {
                            id: "arbeitsteilig" as const,
                            title: "Arbeitsteilig + Tafelbild",
                            desc: "Eigener Text je Gruppe → gemeinsames Zusammentragen an der Tafel",
                          },
                          {
                            id: "gruppenpuzzle" as const,
                            title: "Gruppenpuzzle (Experten → Stamm)",
                            desc: "Jede Gruppe wird Experte und erklärt ihr Thema danach weiter",
                          },
                          {
                            id: "rollen" as const,
                            title: "Rollen & Perspektiven",
                            desc: "Unterschiedliche Sichtweisen für Diskussion oder Rollenspiel",
                          },
                        ].map((gm) => {
                          const selected = gruppenModus === gm.id;
                          return (
                            <button
                              key={gm.id}
                              type="button"
                              onClick={() => setGruppenModus(gm.id)}
                              className={`px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                                selected
                                  ? "bg-[#E8F2F4]/80 border-[#0F4C5C] ring-1 ring-[#0F4C5C]/15"
                                  : "bg-white border-[#E5E0D5] hover:bg-[#FAF9F6]"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-[#0F4C5C]">{gm.title}</span>
                                {selected && <Check className="w-3.5 h-3.5 text-[#0F4C5C]" />}
                              </div>
                              <p className="text-[10px] text-[#6B757A] leading-snug mt-0.5">{gm.desc}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* SCHRITT 2: THEMA & KLASSE */}
              <div className="p-3.5 rounded-2xl border border-[#E5E0D5] bg-white shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#556066]">
                    2. Thema & Klasse
                  </span>
                  {selectedRegionObj ? (
                    <span
                      className="text-[10px] font-medium truncate text-[#0F4C5C]"
                      title={selectedRegionObj.lehrplanName}
                    >
                      ✓ {selectedRegionObj.lehrplanName}
                    </span>
                  ) : showValidationErrors ? (
                    <span className="text-[10px] font-semibold text-red-600">
                      Bitte ausfüllen
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#788388]">
                      4 kurze Felder
                    </span>
                  )}
                </div>

                {/* Bundesland & Schulform */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#556066] mb-1">
                      Bundesland
                    </label>
                    <select
                      value={regionId}
                      onChange={(e) => handleRegionChange(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-1.5 text-xs font-medium focus:border-[#0F4C5C] focus:outline-none cursor-pointer transition ${
                        !regionId && showValidationErrors
                          ? "border-red-500 ring-2 ring-red-100 bg-red-50/40 text-red-700"
                          : "border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white text-[#141A1D]"
                      }`}
                    >
                      <option value="">Wählen...</option>
                      {REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#556066] mb-1 flex items-center justify-between">
                      <span>Schulform</span>
                      {schulformObj && (
                        <span className="text-[10px] font-semibold text-[#0F4C5C]">
                          {schulformObj.badge}
                        </span>
                      )}
                    </label>
                    <select
                      value={schulform}
                      disabled={!selectedRegionObj}
                      onChange={(e) => handleSchulformChange(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-1.5 text-xs font-medium focus:border-[#0F4C5C] focus:outline-none transition ${
                        !selectedRegionObj
                          ? "border-[#E5E0D5] bg-[#F3F0E9]/70 text-[#9AA3A8] cursor-not-allowed"
                          : !schulform && showValidationErrors
                          ? "border-red-500 ring-2 ring-red-100 bg-red-50/40 text-red-700 cursor-pointer"
                          : "border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white text-[#141A1D] cursor-pointer"
                      }`}
                    >
                      <option value="">
                        {selectedRegionObj ? "Wählen..." : "Erst Bundesland"}
                      </option>
                      {selectedRegionObj?.schulformDetails.map((sf) => (
                        <option key={sf.name} value={sf.name}>
                          {sf.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#556066] mb-1">Fach</label>
                    <select
                      value={fach}
                      disabled={!selectedRegionObj || !schulform}
                      onChange={(e) => handleFachChange(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-1.5 text-xs font-medium focus:border-[#0F4C5C] focus:outline-none transition ${
                        !selectedRegionObj || !schulform
                          ? "border-[#E5E0D5] bg-[#F3F0E9]/70 text-[#9AA3A8] cursor-not-allowed"
                          : !fach && showValidationErrors
                          ? "border-red-500 ring-2 ring-red-100 bg-red-50/40 text-red-700 cursor-pointer"
                          : "border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white text-[#141A1D] cursor-pointer"
                      }`}
                    >
                      <option value="">
                        {selectedRegionObj && schulform ? "Wählen..." : "Erst Schulform"}
                      </option>
                      {verfuegbareFaecher.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#556066] mb-1">
                      Klasse
                    </label>
                    <select
                      value={klassenstufe}
                      disabled={!selectedRegionObj || !schulform}
                      onChange={(e) => handleKlassenstufeChange(e.target.value)}
                      className={`w-full rounded-xl border px-2.5 py-1.5 text-xs font-medium focus:border-[#0F4C5C] focus:outline-none transition ${
                        !selectedRegionObj || !schulform
                          ? "border-[#E5E0D5] bg-[#F3F0E9]/70 text-[#9AA3A8] cursor-not-allowed"
                          : !klassenstufe && showValidationErrors
                          ? "border-red-500 ring-2 ring-red-100 bg-red-50/40 text-red-700 cursor-pointer"
                          : "border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white text-[#141A1D] cursor-pointer"
                      }`}
                    >
                      <option value="">
                        {selectedRegionObj && schulform ? "Wählen..." : "Erst Schulform"}
                      </option>
                      {verfuegbareKlassen.map((ks) => (
                        <option key={ks.label} value={ks.label}>
                          {ks.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quellen-Umschalter: Nach Lehrplan vs. Eigener Text / PDF */}
                <div className="grid grid-cols-2 bg-[#EFECE4] p-0.5 rounded-xl text-[11px] font-semibold border border-[#E5E0D5]/70">
                  <button
                    type="button"
                    onClick={() => setModus("lehrplan")}
                    className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      modus === "lehrplan" ? "bg-white text-[#141A1D] shadow-2xs" : "text-[#556066] hover:text-[#141A1D]"
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Nach Lehrplan
                  </button>
                  <button
                    type="button"
                    onClick={() => setModus("frei")}
                    className={`py-1.5 px-2 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      modus === "frei" ? "bg-white text-[#141A1D] shadow-2xs" : "text-[#556066] hover:text-[#141A1D]"
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Text / PDF-Upload
                  </button>
                </div>

                {modus === "lehrplan" ? (
                  <div>
                    {hasVerifiedCurriculum ? (
                      <>
                        <select
                          value={thema}
                          onChange={(e) => setThema(e.target.value)}
                          className="w-full rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white px-2.5 py-2 text-xs font-medium text-[#141A1D] focus:border-[#0F4C5C] focus:outline-none cursor-pointer"
                        >
                          {verfuegbareThemen.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Optionaler Schwerpunkt (z. B. nur Konjunktiv II)..."
                          value={themaFokus}
                          onChange={(e) => setThemaFokus(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-[#E5E0D5] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#141A1D] placeholder:text-[#8E989D] focus:bg-white focus:border-[#0F4C5C] focus:outline-none"
                        />
                      </>
                    ) : (
                      <input
                        type="text"
                        placeholder={
                          fach
                            ? `Stundenthema in ${fach} eingeben...`
                            : "Wähle oben Bundesland, Schulform, Fach & Klasse..."
                        }
                        value={thema}
                        onChange={(e) => setThema(e.target.value)}
                        className="w-full rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white px-2.5 py-2 text-xs text-[#141A1D] placeholder:text-[#8E989D] focus:border-[#0F4C5C] focus:outline-none"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Überschrift / Thema (z. B. Bruchrechnung)"
                      value={freiesThema}
                      onChange={(e) => setFreiesThema(e.target.value)}
                      className="w-full rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white px-2.5 py-1.5 text-xs focus:border-[#0F4C5C] focus:outline-none"
                    />

                    {!uploadedFile ? (
                      <label className="flex items-center justify-center gap-2 border border-dashed border-[#D8D3C8] bg-[#FAF9F6] rounded-xl p-2.5 cursor-pointer hover:border-[#0F4C5C] hover:bg-[#E8F2F4]/40 transition text-xs font-medium text-[#556066]">
                        <Upload className="w-3.5 h-3.5 text-[#0F4C5C]" />
                        PDF oder Schulbuchfoto hochladen
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg,image/webp"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="flex items-center justify-between bg-[#E8F2F4] border border-[#C3DCE2] rounded-xl px-2.5 py-1.5 text-xs">
                        <span className="font-medium text-[#0F4C5C] truncate max-w-[260px]">
                          📎 {uploadedFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploadedFile(null)}
                          className="text-[#556066] hover:text-red-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <textarea
                      rows={2}
                      placeholder="Optional: Quellentext oder Stichpunkte einfügen..."
                      value={eigenerText}
                      onChange={(e) => setEigenerText(e.target.value)}
                      className="w-full rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] focus:bg-white px-2.5 py-1.5 text-xs focus:border-[#0F4C5C] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* KARTE 3: AUFGABEN & NIVEAU (AKKORDEON) */}
              <div className="rounded-2xl border border-[#E5E0D5] bg-white shadow-2xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSections((s) => ({ ...s, didaktik: !s.didaktik }))}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#FAF9F6] transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    <span className="text-xs font-semibold text-[#141A1D]">Aufgaben & Niveau</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-[#556066] bg-[#F7F5F0] border border-[#E5E0D5] px-2 py-0.5 rounded-full">
                      {sheetFormat === "partnerarbeit"
                        ? `${partnerModus === "tandem" ? "Tandem" : partnerModus === "prokontra" ? "Pro & Kontra" : "Quiz"} · ${anzahlAufgaben} Aufg.`
                        : sheetFormat === "gruppenarbeit"
                        ? `${gruppenAnzahl} Gruppen · ${anzahlAufgaben} Aufg./Gr.`
                        : `${MATERIAL_LABELS[materialFormat]} · ${anzahlAufgaben} Aufg.`}
                      {sprachniveau !== "standardsprache" &&
                        ` · ${
                          SPRACHNIVEAU_STUFEN.find((s) => s.key === sprachniveau)?.shortLabel || ""
                        }`}
                    </span>
                    {openSections.didaktik ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {openSections.didaktik && (
                  <div className="p-3.5 pt-2 border-t border-slate-100 space-y-3">
                    {sheetFormat !== "partnerarbeit" && sheetFormat !== "gruppenarbeit" && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Einstiegsmaterial
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          {[
                            { id: "none", label: fach === "Mathematik" ? "Direkt Rechnen" : "Ohne Material" },
                            { id: "text", label: "Sachtext" },
                            { id: "infobox", label: fach === "Mathematik" ? "Regel- & Formelbox" : "Merkkasten" },
                            { id: "tabelle", label: fach === "Mathematik" ? "Wertetabelle" : "Tabelle" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setMaterialFormat(opt.id as MaterialFormatType)}
                              className={`py-1.5 px-2.5 rounded-lg border text-left font-medium transition cursor-pointer ${
                                materialFormat === opt.id
                                  ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* EINHEITLICHE NIVEAU-KARTE: Fachliches Niveau (3 Stufen) + Sprachniveau (5 Stufen) */}
                    {(() => {
                      const activeNiveauIdx = Math.max(
                        0,
                        NIVEAUSTUFEN.findIndex((n) => n.label === niveau)
                      );
                      const activeNiveau = NIVEAUSTUFEN[activeNiveauIdx] || NIVEAUSTUFEN[1];
                      const niveauShortLabels = ["Basis", "Standard", "Erweitert"] as const;
                      const niveauBadgeLabels = [
                        "1. Basisniveau",
                        "2. Standardniveau",
                        "3. Erweitertes Niveau",
                      ] as const;
                      const activeStage =
                        SPRACHNIVEAU_STUFEN.find((s) => s.key === sprachniveau) ||
                        SPRACHNIVEAU_STUFEN[2];

                      return (
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 space-y-3">
                          {/* 1. Fachliches Niveau (3 Stufen) */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor="fachniveau-slider"
                                className="text-[11px] font-semibold text-slate-700"
                              >
                                Fachliches Niveau
                              </label>
                              <span className="text-[10.5px] font-bold text-[#0F4C5C] bg-[#E8F2F4] border border-[#C3DCE2]/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                                {niveauBadgeLabels[activeNiveauIdx] || "2. Standardniveau"}
                              </span>
                            </div>
                            <input
                              id="fachniveau-slider"
                              type="range"
                              min={1}
                              max={3}
                              step={1}
                              value={activeNiveauIdx + 1}
                              onChange={(e) => {
                                const idx = Math.max(0, Math.min(2, Number(e.target.value) - 1));
                                setNiveau(NIVEAUSTUFEN[idx].label);
                              }}
                              aria-label="Fachliches Niveau von 1 Basis bis 3 Erweitert"
                              className="w-full accent-[#0F4C5C] cursor-pointer h-1.5"
                            />
                            <div className="grid grid-cols-3 gap-1">
                              {NIVEAUSTUFEN.map((n, nIdx) => {
                                const selected = nIdx === activeNiveauIdx;
                                return (
                                  <button
                                    key={n.id}
                                    type="button"
                                    onClick={() => setNiveau(n.label)}
                                    title={n.label}
                                    className={`py-1 px-1 rounded-md text-[10px] font-semibold transition cursor-pointer flex flex-col items-center leading-tight ${
                                      selected
                                        ? "bg-[#0F4C5C] text-white shadow-2xs"
                                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                                    }`}
                                  >
                                    <span className={`text-[9px] font-mono ${selected ? "text-white/75" : "text-slate-400"}`}>
                                      {nIdx + 1}
                                    </span>
                                    <span>{niveauShortLabels[nIdx]}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="text-[10px] text-slate-500 leading-snug">
                              {activeNiveau.description}
                            </p>
                          </div>

                          <div className="border-t border-slate-200/80" />

                          {/* 2. Sprachniveau (5 Stufen) */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor="sprachniveau-slider"
                                className="text-[11px] font-semibold text-slate-700"
                              >
                                Sprachniveau
                              </label>
                              <span className="text-[10.5px] font-bold text-[#0F4C5C] bg-[#E8F2F4] border border-[#C3DCE2]/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                                {activeStage.level}. {activeStage.label}
                              </span>
                            </div>
                            <input
                              id="sprachniveau-slider"
                              type="range"
                              min={1}
                              max={5}
                              step={1}
                              value={activeStage.level}
                              onChange={(e) => {
                                const lv = Number(e.target.value);
                                const match = SPRACHNIVEAU_STUFEN.find((s) => s.level === lv);
                                if (match) setSprachniveau(match.key);
                              }}
                              aria-label="Sprachniveau von 1 Leichte Sprache bis 5 Fachsprache"
                              className="w-full accent-[#0F4C5C] cursor-pointer h-1.5"
                            />
                            <div className="grid grid-cols-5 gap-1">
                              {SPRACHNIVEAU_STUFEN.map((st) => {
                                const selected = st.key === activeStage.key;
                                return (
                                  <button
                                    key={st.key}
                                    type="button"
                                    onClick={() => setSprachniveau(st.key)}
                                    title={`${st.level}. ${st.label}`}
                                    className={`py-1 px-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer flex flex-col items-center leading-tight ${
                                      selected
                                        ? "bg-[#0F4C5C] text-white shadow-2xs"
                                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                                    }`}
                                  >
                                    <span className={`text-[9px] font-mono ${selected ? "text-white/75" : "text-slate-400"}`}>
                                      {st.level}
                                    </span>
                                    <span className="truncate max-w-full">{st.shortLabel}</span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="text-[10px] text-slate-500 leading-snug">
                              {activeStage.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Aufgabenanzahl mit passenden Presets je Format */}
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-slate-600">
                        {sheetFormat === "gruppenarbeit"
                          ? "Fragen pro Gruppe"
                          : sheetFormat === "partnerarbeit"
                          ? "Aufgaben pro Blatt"
                          : "Aufgabenanzahl"}
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={sheetFormat === "gruppenarbeit" ? 2 : 1}
                          max={sheetFormat === "gruppenarbeit" ? 4 : sheetFormat === "partnerarbeit" ? 8 : 50}
                          value={anzahlAufgaben}
                          onChange={(e) =>
                            setAnzahlAufgaben(
                              Math.min(
                                sheetFormat === "gruppenarbeit" ? 4 : sheetFormat === "partnerarbeit" ? 8 : 50,
                                Math.max(sheetFormat === "gruppenarbeit" ? 2 : 1, Number(e.target.value) || 2)
                              )
                            )
                          }
                          className="w-12 rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-xs font-semibold text-center text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
                        />
                        {(sheetFormat === "gruppenarbeit"
                          ? [2, 3, 4]
                          : sheetFormat === "partnerarbeit"
                          ? [3, 4, 5]
                          : [5, 10, 20]
                        ).map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setAnzahlAufgaben(num)}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                              anzahlAufgaben === num
                                ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>

                    {sheetFormat !== "partnerarbeit" && sheetFormat !== "gruppenarbeit" && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-semibold text-slate-600">
                            Aufgabentypen
                          </label>
                          {fach === "Mathematik" && (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                              ✓ Rechenmodus
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {getAufgabentypenForFach(fach).map((typ) => {
                            const active = selectedTypes.includes(typ);
                            return (
                              <button
                                key={typ}
                                type="button"
                                onClick={() => toggleType(typ)}
                                className={`text-[11px] px-2.5 py-1 rounded-full border transition cursor-pointer ${
                                  active
                                    ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                {typ}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder={
                        sheetFormat === "partnerarbeit"
                          ? fach === "Mathematik"
                            ? "Zusatzwunsch (z. B. ohne Taschenrechner, nur ganze Zahlen)..."
                            : "Zusatzwunsch (z. B. Redemittel-Box auf Englisch, Alltagsbezug)..."
                          : fach === "Mathematik"
                          ? "Zusatzwunsch (z. B. mit Beispielrechnung, nur ganze Zahlen, ohne TR)..."
                          : "Zusatzwunsch (z. B. Beispielrechnung vorab, Sprachhilfen)..."
                      }
                      value={zusatzwuensche}
                      onChange={(e) => setZusatzwuensche(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0F4C5C] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* KARTE 4: BLATT-DESIGN */}
              <div className="rounded-2xl border border-[#E5E0D5] bg-white shadow-2xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSections((s) => ({ ...s, design: !s.design }))}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-[#FAF9F6] transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    <span className="text-xs font-semibold text-[#141A1D]">Blatt-Design</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-[#556066] bg-[#F7F5F0] border border-[#E5E0D5] px-2 py-0.5 rounded-full">
                      {showCuteShapes ? "Grundschule" : "Sachlich"} · {activePaper.name}
                    </span>
                    {openSections.design ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {openSections.design && (
                  <div className="p-3.5 pt-2 border-t border-slate-100 space-y-3">
                    {/* Blatt-Stil (Sachlich vs. Grundschule mit Formen) */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Blatt-Stil & Formen
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
                        {[
                          { id: "sachlich", label: "Sachlich", sub: "Klar & clean" },
                          { id: "grundschule", label: "Grundschule", sub: "Karten & Formen" },
                          { id: "kreativ", label: "Kreativ", sub: "Mit Deko & Sternen" },
                        ].map((st) => {
                          const isActive =
                            (st.id === "sachlich" && !showCuteShapes) ||
                            (st.id === "grundschule" && showCuteShapes && layoutTemplate === "grundschule") ||
                            (st.id === "kreativ" && showCuteShapes && layoutTemplate !== "grundschule");
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                if (st.id === "sachlich") {
                                  setLayoutTemplate("modern");
                                  setShowCuteShapes(false);
                                } else if (st.id === "grundschule") {
                                  setLayoutTemplate("grundschule");
                                  setShowCuteShapes(true);
                                } else {
                                  setLayoutTemplate("modern");
                                  setShowCuteShapes(true);
                                }
                              }}
                              className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                                isActive
                                  ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              <div className="leading-tight">{st.label}</div>
                              <div className={`text-[9px] font-normal mt-0.5 ${isActive ? "text-white/80" : "text-slate-400"}`}>
                                {st.sub}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Blattfarbe (Papier-Hintergrund) */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-700 block">Blattfarbe</span>
                        <span className="text-[10px] text-slate-400">{activePaper.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Object.entries(PAPER_COLORS).map(([key, val]) => (
                          <button
                            key={key}
                            type="button"
                            title={val.name}
                            onClick={() => setPaperColorKey(key)}
                            style={{ backgroundColor: val.swatch }}
                            className={`w-5 h-5 rounded-full border border-slate-300 transition cursor-pointer ${
                              paperColorKey === key
                                ? "ring-2 ring-offset-2 ring-[#0F4C5C] scale-110"
                                : "hover:scale-105"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Schriftfarbe */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-700 block">Schriftfarbe</span>
                        <span className="text-[10px] text-slate-400">{activeText.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Object.entries(TEXT_COLORS).map(([key, val]) => (
                          <button
                            key={key}
                            type="button"
                            title={val.name}
                            onClick={() => setTextColorKey(key)}
                            style={{ backgroundColor: val.hex }}
                            className={`w-5 h-5 rounded-full transition cursor-pointer ${
                              textColorKey === key
                                ? "ring-2 ring-offset-2 ring-slate-900 scale-110"
                                : "opacity-80 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Akzentfarbe */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-700 block">Akzentfarbe</span>
                        <span className="text-[10px] text-slate-400">{theme.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Object.entries(ACCENT_THEMES).map(([key, val]) => (
                          <button
                            key={key}
                            type="button"
                            title={val.name}
                            onClick={() => setAccentKey(key)}
                            style={{ backgroundColor: val.hex }}
                            className={`w-5 h-5 rounded-full transition cursor-pointer ${
                              accentKey === key
                                ? "ring-2 ring-offset-2 ring-slate-900 scale-110"
                                : "opacity-75 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Schriftart & Antwort-Papier */}
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Schriftart
                        </label>
                        <select
                          value={fontStyle}
                          onChange={(e) => setFontStyle(e.target.value as FontStyle)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
                        >
                          <option value="sans">Modern (Sans)</option>
                          <option value="grundschule">Schulschrift (GS)</option>
                          <option value="freundlich">Rund & Klar</option>
                          <option value="serif">Klassisch (Serif)</option>
                          <option value="hand">Handschrift</option>
                          <option value="mono">Schreibmaschine</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Antwort-Papier
                        </label>
                        <select
                          value={answerStyle}
                          onChange={(e) => setAnswerStyle(e.target.value as AnswerStyle)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-[#0F4C5C] focus:outline-none"
                        >
                          <option value="linien">Schreiblinien</option>
                          <option value="karo">Karopapier (Mathe)</option>
                          <option value="grundschule_lineatur">Lineatur Kl. 1–2</option>
                          <option value="blanko">Blanko-Box</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* STICKY ERSTELLEN-BUTTON */}
            <div className="sticky bottom-0 z-10 -mx-3.5 sm:-mx-4 -mb-3.5 sm:-mb-4 mt-auto px-3.5 sm:px-4 pt-3 pb-3 bg-[#F7F5F0]/95 backdrop-blur-sm border-t border-[#E5E0D5]">
              <button
                onClick={handleGenerateSingle}
                disabled={loading}
                className="w-full bg-[#0F4C5C] hover:bg-[#0B3A46] disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-xl shadow-xs flex items-center justify-center gap-2 transition cursor-pointer text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {sheetFormat === "partnerarbeit"
                      ? "Erstelle Blatt A & Blatt B..."
                      : sheetFormat === "gruppenarbeit"
                      ? `Erstelle ${gruppenAnzahl} Gruppenblätter...`
                      : sheetFormat === "klassenarbeit"
                      ? "Erstelle Klassenarbeit..."
                      : "Erstelle Arbeitsblatt..."}
                  </>
                ) : (
                  <>
                    {sheetFormat === "partnerarbeit"
                      ? "Partnerarbeit erstellen"
                      : sheetFormat === "gruppenarbeit"
                      ? `Gruppenarbeit (${gruppenAnzahl} Gruppen) erstellen`
                      : sheetFormat === "klassenarbeit"
                      ? "Klassenarbeit erstellen"
                      : worksheet
                      ? "Neues Arbeitsblatt erstellen"
                      : "Arbeitsblatt erstellen"}
                  </>
                )}
              </button>
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
                  `Feedback zu ${SITE_CONFIG.brandName}`
                )}&body=${encodeURIComponent(
                  `Hallo Paul & Zoe,\n\nhier mein kurzes Feedback / Wunsch zu ${SITE_CONFIG.brandName}:\n\n`
                )}`}
                className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#788388] hover:text-[#0F4C5C] transition"
              >
                <MessageSquare className="w-3 h-3 shrink-0" />
                <span>Feedback oder Wunsch senden</span>
              </a>
            </div>
          </aside>

          {/* RECHTE SEITE: VOLL EDITIERBARES DIN A4 BLATT */}
          <section
            ref={previewSectionRef}
            className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col items-center"
          >
            {error && (
              <div className="max-w-2xl w-full mb-5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
                <span>{error}</span>
                <button onClick={() => setError(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {!worksheet && !loading && !loadingAllLevels && (
              <div className="my-auto w-full max-w-2xl px-2 py-8">
                <div className="text-center max-w-lg mx-auto">
                  <img src="/logo.svg" alt="LehrReich" className="w-11 h-11 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#141A1D]">
                    Dein Arbeitsblatt in 3 Schritten
                  </h2>
                  <p className="text-sm text-[#556066] mt-2 leading-relaxed">
                    Wähle links Format und Thema oder starte direkt mit einer fertigen Vorlage.
                    Danach kannst du jeden Satz, jede Tabelle und jedes Layout live bearbeiten.
                  </p>
                </div>

                {/* KLARE 3-SCHRITT-ORIENTIERUNG */}
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { num: "01", title: "Format & Thema", desc: "Links Fach, Klasse & Inhalt wählen" },
                    { num: "02", title: "Blatt erstellen", desc: "Fertiges DIN-A4-Blatt in Sekunden" },
                    { num: "03", title: "Anpassen & drucken", desc: "Live editieren, PDF oder Word" },
                  ].map((st) => (
                    <div
                      key={st.num}
                      className="rounded-2xl bg-[#FAF9F6] border border-[#E5E0D5] px-4 py-3.5 text-left"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#0F4C5C] bg-[#E8F2F4] px-2 py-0.5 rounded-md">
                        {st.num}
                      </span>
                      <div className="text-xs font-bold text-[#141A1D] mt-2">{st.title}</div>
                      <div className="text-[11px] text-[#6B757A] mt-0.5 leading-snug">{st.desc}</div>
                    </div>
                  ))}
                </div>

                {/* 1-KLICK SOFORT-DEMO IM EDITOR */}
                <div className="mt-5">
                  <button
                    type="button"
                    data-open-demo-sheet="true"
                    onClick={loadInteractiveDemoWorksheet}
                    className="group w-full rounded-2xl bg-[#141A1D] hover:bg-[#0F4C5C] text-white px-5 py-4 flex items-center justify-between gap-4 text-left transition shadow-sm cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[#F5D9A6]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                          <span>Fertiges Beispielblatt sofort im Editor testen</span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/15 text-[#F5D9A6]">
                            Kostenlos · 0 Sekunden
                          </span>
                        </div>
                        <p className="text-xs text-white/75 mt-0.5">
                          Mit Sachtext, Aufgaben, Musterlösung &amp; editierbarer Tabelle, ohne Anmeldung und ohne Kontingent-Abzug.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#F5D9A6] shrink-0 hidden sm:inline group-hover:translate-x-0.5 transition">
                      Öffnen →
                    </span>
                  </button>
                </div>

                <div className="mt-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#788388] text-center mb-3">
                    Oder mit einem Klick eine Fach-Vorlage links vorbelegen
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      {
                        badge: "Grundschule · Kl. 2",
                        fach: "Deutsch",
                        klasse: "Klasse 2",
                        thema: "Leseflüssigkeit & kurze Tiergeschichten",
                        hint: "Mit Silbenschrift, Lineatur & Punkt-Rahmen",
                        preferGrundschule: true,
                        enableSyllables: true,
                      },
                      {
                        badge: "Grundschule · Kl. 3",
                        fach: "Mathematik",
                        klasse: "Klasse 3",
                        thema: "Halbschriftliches Addieren und Subtrahieren bis 1000",
                        hint: "Mit Karopapier & Grundschul-Layout ohne AFB",
                        preferGrundschule: true,
                        enableSyllables: false,
                      },
                      {
                        badge: "Sek I · Kl. 8",
                        fach: "Englisch",
                        klasse: "Klasse 8",
                        thema: "Simple Past vs. Present Perfect im Alltag",
                        hint: "Sprachkontext, Merkkasten & authentische Aufgaben",
                        preferGrundschule: false,
                        enableSyllables: false,
                      },
                      {
                        badge: "Sek I · Kl. 9",
                        fach: "Geschichte",
                        klasse: "Klasse 9",
                        thema: "Die Weimarer Republik: Chancen und Krisen",
                        hint: "Quellenarbeit mit AFB I–III & Musterlösung",
                        preferGrundschule: false,
                        enableSyllables: false,
                      },
                    ].map((ex) => (
                      <button
                        key={`${ex.fach}-${ex.klasse}`}
                        type="button"
                        onClick={() => {
                          const targetRegion = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
                          const matchingSf =
                            (ex.preferGrundschule
                              ? targetRegion.schulformen.find(
                                  (sf) =>
                                    sf.toLowerCase().includes("grundschule") &&
                                    getAvailableGrades(targetRegion, sf).some((g) => g.label === ex.klasse)
                                )
                              : targetRegion.schulformen.find(
                                  (sf) =>
                                    sf.toLowerCase().includes("gymnasium") &&
                                    getAvailableGrades(targetRegion, sf).some((g) => g.label === ex.klasse)
                                )) ||
                            targetRegion.schulformen.find((sf) =>
                              getAvailableGrades(targetRegion, sf).some((g) => g.label === ex.klasse)
                            ) ||
                            targetRegion.schulformen[0];
                          const topics = getCurriculumTopicsForRegion(
                            targetRegion,
                            matchingSf,
                            ex.fach,
                            ex.klasse
                          );
                          setRegionId(targetRegion.id);
                          setSchulform(matchingSf);
                          setKlassenstufe(ex.klasse);
                          setFach(ex.fach);
                          setThema(topics[0] || "");
                          setFreiesThema(ex.thema);
                          setShowValidationErrors(false);
                          applySmartDefaults(ex.fach, ex.klasse);
                          setSyllableColors(Boolean(ex.enableSyllables));
                          setSavedNotice("Vorlage geladen – jetzt links auf „Arbeitsblatt erstellen“ klicken");
                          setTimeout(() => setSavedNotice(null), 4000);
                        }}
                        className="group text-left rounded-2xl border border-[#E5E0D5] bg-white hover:border-[#0F4C5C] hover:shadow-xs p-4 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-[#F7F5F0] text-[#556066] border border-[#E5E0D5]">
                            {ex.badge}
                          </span>
                          <span className="text-[11px] font-semibold text-[#788388] group-hover:text-[#0F4C5C] transition">
                            {ex.fach} →
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#141A1D] leading-snug">
                          {ex.thema}
                        </div>
                        <div className="text-[11px] text-[#6B757A] mt-1">{ex.hint}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {worksheet && (
              <>
                {/* 3ER-DIFFERENZIERUNGS-SWITCHER */}
                {levelVariants && (
                  <div className="max-w-[210mm] w-full mb-3 bg-slate-900 text-white p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 no-print">
                    <span className="text-xs font-semibold px-2 text-slate-300">
                      3er-Differenzierungs-Set aktiv:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[
                        { key: "basis", label: "Niveau A · Basis" },
                        { key: "standard", label: "Niveau B · Standard" },
                        { key: "erweitert", label: "Niveau C · Experte" },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          onClick={() => switchVariant(tab.key)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                            activeVariantKey === tab.key
                              ? "bg-[#0F4C5C] text-white"
                              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* EINHEITLICHE STICKY WORD / CANVA-WERKZEUGLEISTE (RIBBON) */}
                <WorksheetRibbon
                  sidebarCollapsed={sidebarCollapsed}
                  onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
                  activeInsertTargetLabel={formatSheetTargetLabel(activeInsertTargetSheet)}
                  onSelectJumpTarget={(targetId) => {
                    const sheetMap: Record<string, string> = {
                      "partner-a": "A",
                      "partner-b": "B",
                      "sheet-a": "A",
                      sicherung: "sicherung",
                    };
                    const mapped = targetId.startsWith("group-") ? targetId : sheetMap[targetId];
                    if (mapped) {
                      setActiveInsertTargetSheet(mapped);
                      lastSheetClickRef.current = {
                        sheet: mapped,
                        xPct: 76,
                        yMm: 46,
                        seq: 0,
                      };
                    }
                  }}
                  pageJumpTargets={(() => {
                    const targets: PageJumpTarget[] = [];
                    if (
                      worksheet.isGruppenarbeit &&
                      Array.isArray(worksheet.gruppen) &&
                      worksheet.gruppen.length > 0
                    ) {
                      for (const g of worksheet.gruppen) {
                        targets.push({
                          id: `group-${g.nummer}`,
                          label: `Gr. ${g.nummer}`,
                          selector: `[data-print-section="group-${g.nummer}"]`,
                        });
                      }
                      if (worksheet.sicherung) {
                        targets.push({
                          id: "sicherung",
                          label: "Sicherung",
                          selector: `[data-print-section="sicherung"]`,
                        });
                      }
                    } else if (worksheet.isPartnerarbeit && worksheet.partnerB) {
                      targets.push(
                        { id: "partner-a", label: "Partner A", selector: `[data-sheet-inner="A"]` },
                        { id: "partner-b", label: "Partner B", selector: `[data-sheet-inner="B"]` }
                      );
                    } else {
                      targets.push({
                        id: "sheet-a",
                        label: "Arbeitsblatt",
                        selector: `[data-sheet-inner="A"]`,
                      });
                    }
                    if (showSolutions) {
                      targets.push({
                        id: "solutions",
                        label: "Lösung",
                        selector: `[data-print-section="solutions"]`,
                      });
                    }
                    if (worksheet.tippKarten && worksheet.tippKarten.length > 0) {
                      targets.push({
                        id: "tippkarten",
                        label: "Tipp-Karten",
                        selector: `[data-print-section="tippkarten"]`,
                      });
                    }
                    if (worksheet.stundenverlauf) {
                      targets.push({
                        id: "stundenverlauf",
                        label: "Stundenverlauf",
                        selector: `[data-print-section="stundenverlauf"]`,
                      });
                    }
                    return targets;
                  })()}
                  fontSizeMode={fontSizeMode}
                  onChangeFontSize={(sz) => {
                    setFontSizeMode(sz);
                    if (sz !== "klein") setCompactMode(false);
                  }}
                  fontStyle={fontStyle}
                  onChangeFontStyle={setFontStyle}
                  onFormatText={applyInlineFormat}
                  activeTextAlign={getAlignForTarget(focusedTextBlock)}
                  onChangeTextAlign={(al) => applyAlignToTarget(focusedTextBlock, al)}
                  lineHeightMode={lineHeightMode}
                  onChangeLineHeightMode={setLineHeightMode}
                  answerStyle={answerStyle}
                  onChangeAnswerStyle={setAnswerStyle}
                  paperColors={PAPER_COLORS}
                  paperColorKey={paperColorKey}
                  onChangePaperColor={setPaperColorKey}
                  accentThemes={ACCENT_THEMES}
                  accentKey={accentKey}
                  onChangeAccent={setAccentKey}
                  customAccentHex={customAccentHex}
                  onChangeCustomAccent={(hex) => {
                    setCustomAccentHex(hex);
                    setAccentKey("custom");
                  }}
                  isPartnerarbeit={Boolean(worksheet.isPartnerarbeit)}
                  totalPages={pageMetrics.totalPages}
                  showSolutions={showSolutions}
                  onToggleSolutions={() => setShowSolutions((s) => !s)}
                  printSolutions={printSolutions}
                  onTogglePrintSolutions={setPrintSolutions}
                  showAfb={showAfb}
                  onToggleShowAfb={setShowAfb}
                  syllableColors={syllableColors}
                  onToggleSyllableColors={setSyllableColors}
                  pageBorderStyle={pageBorderStyle}
                  onChangePageBorderStyle={setPageBorderStyle}
                  compactMode={compactMode}
                  spacingMode={spacingMode}
                  onChangeSpacingMode={handleChangeSpacingMode}
                  hasCustomSpacing={hasCustomSpacing}
                  onResetAllSpacing={resetAllSpacing}
                  onFitToOnePage={fitToOnePage}
                  onRegenerate={handleGenerateSingle}
                  isLoggedIn={Boolean(user)}
                  hasSavedId={Boolean(currentSavedId)}
                  saveStatus={saveStatus}
                  onSaveCloud={() => saveWorksheetToCloud(worksheet)}
                  canUndo={undoStack.length > 0}
                  canRedo={redoStack.length > 0}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onDownloadDocx={handleDownloadDocx}
                  onPrint={() => window.print()}
                  onInsertImageFile={handleInsertImageFile}
                  onAddSheetObject={addSheetObject}
                  onClickDecoItem={(item) => {
                    const target = resolveInsertTarget(true);
                    addFloatingSticker(item, target.sheet, target.xPct, target.yMm);
                  }}
                  editPrompt={editPrompt}
                  onChangeEditPrompt={setEditPrompt}
                  isEditingSheet={isEditingSheet}
                  onRunEditWorksheet={handleEditWorksheet}
                  isWordProLocked={isProLocked}
                  hasTippKarten={Boolean(worksheet.tippKarten && worksheet.tippKarten.length > 0)}
                  hasStundenverlauf={Boolean(worksheet.stundenverlauf)}
                  loadingExtras={loadingExtras}
                  onGenerateTippKarten={handleGenerateTippKarten}
                  onGenerateStundenverlauf={handleGenerateStundenverlauf}
                  schoolProfile={schoolProfile}
                  onChangeSchoolProfile={setSchoolProfile}
                  onUploadSchoolLogo={handleUploadSchoolLogo}
                />

                {/* GRUPPENARBEIT-SET ODER REGULÄRES DIN A4 BLATT */}
                {worksheet.isGruppenarbeit &&
                Array.isArray(worksheet.gruppen) &&
                worksheet.gruppen.length > 0 ? (
                  <GroupWorkPreview
                    titel={worksheet.titel}
                    untertitel={worksheet.untertitel}
                    ablaufHinweis={worksheet.ablaufHinweis}
                    gruppen={worksheet.gruppen}
                    sicherung={worksheet.sicherung}
                    sheetFach={sheetFach}
                    sheetKlasse={sheetKlasse}
                    sheetFieldRight1={sheetFieldRight1}
                    sheetFieldRight2={sheetFieldRight2}
                    theme={theme}
                    accentKey={accentKey}
                    activePaperHex={activePaper.hex}
                    activeTextHex={activeText.hex}
                    textColorKey={textColorKey}
                    fontClass={fontClass}
                    fontSizeMode={fontSizeMode}
                    answerStyle={answerStyle}
                    compactMode={compactMode}
                    showAfb={showAfb}
                    syllableColors={syllableColors}
                    renderFormattedText={renderFormattedText}
                    schoolProfile={schoolProfile}
                    onUpdateTitel={(nextTitel) => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, titel: nextTitel });
                    }}
                    onUpdateAblauf={(nextAblauf) => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, ablaufHinweis: nextAblauf });
                    }}
                    onUpdateGroup={(gIdx, patch) => {
                      if (!worksheet.gruppen) return;
                      pushUndoSnapshot();
                      const nextGruppen = worksheet.gruppen.map((g, i) =>
                        i === gIdx ? { ...g, ...patch } : g
                      );
                      setWorksheet({ ...worksheet, gruppen: nextGruppen });
                    }}
                    onUpdateGroupTaskText={(gIdx, tIdx, nextText) => {
                      if (!worksheet.gruppen) return;
                      pushUndoSnapshot();
                      const nextGruppen = worksheet.gruppen.map((g, i) => {
                        if (i !== gIdx) return g;
                        const nextAufg = g.aufgaben.map((a, j) =>
                          j === tIdx ? { ...a, text: nextText } : a
                        );
                        return { ...g, aufgaben: nextAufg };
                      });
                      setWorksheet({ ...worksheet, gruppen: nextGruppen });
                    }}
                    onAdjustGroupTaskLines={(gIdx, tIdx, delta) => {
                      if (!worksheet.gruppen) return;
                      pushUndoSnapshot();
                      const nextGruppen = worksheet.gruppen.map((g, i) => {
                        if (i !== gIdx) return g;
                        const nextAufg = g.aufgaben.map((a, j) =>
                          j === tIdx
                            ? {
                                ...a,
                                schreiblinien: Math.max(0, Math.min(12, (a.schreiblinien || 0) + delta)),
                              }
                            : a
                        );
                        return { ...g, aufgaben: nextAufg };
                      });
                      setWorksheet({ ...worksheet, gruppen: nextGruppen });
                    }}
                    onUpdateSicherung={(patch) => {
                      if (!worksheet.sicherung) return;
                      pushUndoSnapshot();
                      setWorksheet({
                        ...worksheet,
                        sicherung: { ...worksheet.sicherung, ...patch },
                      });
                    }}
                    onSheetPointerDown={recordSheetPointerDown}
                    onSheetDropDeco={handleDropDecoOnSheet}
                    renderSheetOverlays={(sheetKey) => (
                      <>
                        {renderClickPulse(sheetKey)}
                        {renderFloatingStickers(sheetKey)}
                        {renderFloatingImages(sheetKey)}
                      </>
                    )}
                    renderSheetInsertedObjects={renderGroupSheetInsertedObjects}
                  />
                ) : (
                  <>
                {/* DIN A4 BLATT (JEDES ELEMENT DIREKT EDITIERBAR) */}
                  <div
                  ref={sheetRef}
                  onPointerDown={(e) => recordSheetPointerDown(e, "A")}
                  onDragOver={(e) => {
                    if (e.dataTransfer.types.includes("application/lehrreich-deco")) {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "copy";
                    }
                  }}
                  onDrop={(e) => handleDropDecoOnSheet(e, "A")}
                  data-text-colored={textColorKey !== "schwarz" ? "true" : "false"}
                  data-font-size={fontSizeMode}
                  data-line-height={lineHeightMode}
                  style={{
                    backgroundColor: activePaper.hex,
                    ["--sheet-text" as string]: activeText.hex,
                  }}
                  className={`print-sheet relative w-full md:w-[210mm] md:shrink-0 min-h-[297mm] ${
                    compactMode
                      ? "p-3 sm:py-[11mm] sm:px-[14mm] leading-snug"
                      : "p-4 sm:py-[11mm] sm:px-[14mm] leading-relaxed"
                  } shadow-lg border border-slate-200 text-slate-900 ${fontClass}`}
                >
                  <div
                    ref={innerContentRefA}
                    data-sheet-inner="A"
                    className="print-inner-content relative w-full"
                  >
                  {!worksheet.isPartnerarbeit &&
                    pageMetrics.breakPositionsPx.map((breakY, pIdx) => (
                      <div
                        key={pIdx}
                        style={{ top: `${breakY}px` }}
                        className="no-print pointer-events-none absolute -left-[14mm] -right-[14mm] z-10 h-0 border-t border-dashed border-amber-400/80"
                      >
                        <span className="absolute right-1 -top-2.5 px-2 py-0.2 rounded-full bg-amber-50/90 border border-amber-300/90 text-[9.5px] font-bold text-amber-800 shadow-2xs">
                          ✂ Seite {pIdx + 2}
                        </span>
                      </div>
                    ))}

                  {renderClickPulse("A")}
                  {renderFloatingStickers("A")}
                  {renderFloatingImages()}

                  {showCuteShapes && (
                    <>
                      {/* Spielerische Vektor-Formen in den oberen Blattecken */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 120 120"
                        className="pointer-events-none absolute top-0 right-0 w-24 h-24 opacity-20"
                      >
                        <circle cx="92" cy="24" r="22" fill={theme.hex} />
                        <polygon points="48,14 58,34 38,34" fill="#F59E0B" />
                        <polygon
                          points="84,66 88,75 98,75 90,81 93,90 84,84 75,90 78,81 70,75 80,75"
                          fill={theme.hex}
                        />
                      </svg>
                      <div
                        className="mb-4 flex items-center justify-between rounded-2xl border-2 px-3.5 py-2 text-xs font-bold shadow-2xs"
                        style={{
                          borderColor: theme.hex + "44",
                          backgroundColor: "rgba(255,255,255,0.75)",
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span>🌟</span>
                          <span contentEditable suppressContentEditableWarning className="outline-none">
                            Entdecker- & Übungsblatt · Viel Spaß beim Lösen!
                          </span>
                        </span>
                        <span className="tracking-wider">✏️ 🔷 ⭐</span>
                      </div>
                    </>
                  )}

                  {schoolProfile.enabled &&
                    (schoolProfile.schoolName.trim() ||
                      schoolProfile.teacherShort.trim() ||
                      schoolProfile.logoDataUrl) && (
                      <div className="mb-3 pb-2 border-b border-slate-200/80 flex items-center justify-between gap-3">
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
                    )}

                  <div
                    style={{
                      ...(accentKey === "custom" ? { borderColor: theme.hex } : {}),
                      ...((worksheet.headerSpacingTop ?? 0) !== 0
                        ? { marginTop: `${worksheet.headerSpacingTop}px` }
                        : {}),
                    }}
                    className={`group relative border-b-2 ${theme.border} ${
                      spacingMode === "eng" ? "pb-2" : "pb-3"
                    } flex justify-between items-end text-xs text-slate-600 transition ${
                      activeSpacingDragId === "header-A" ? "ring-1 ring-[#0F4C5C]/50 rounded" : ""
                    }`}
                  >
                      {renderSpacingHandle(
                        "header-A",
                        worksheet.headerSpacingTop ?? 0,
                        -16,
                        120,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, headerSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-0 z-20"
                      )}
                      <div className="flex items-center gap-2">
                        <span
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateMetaField("fach", e.currentTarget.innerText)}
                          style={
                            accentKey === "custom"
                              ? { backgroundColor: `${theme.hex}1A`, color: theme.hex }
                              : undefined
                          }
                          className={`${theme.badgeBg} ${theme.badgeText} font-bold px-2.5 py-0.5 rounded-sm outline-none`}
                        >
                          {sheetFach}
                        </span>
                        <span
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateMetaField("klassenstufe", e.currentTarget.innerText)}
                          className="outline-none focus:bg-slate-100 px-1 rounded"
                        >
                          {sheetKlasse}
                        </span>
                        {worksheet.isPartnerarbeit && (
                          <span className="bg-slate-900 text-white font-bold px-2.5 py-0.5 rounded-sm">
                            Partner A
                          </span>
                        )}
                        {sheetIsExam && (
                          <span
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) => updateMetaField("headerBadge", e.currentTarget.innerText)}
                            className="bg-slate-900 text-white font-semibold px-2 py-0.5 rounded-sm outline-none"
                          >
                            {sheetHeaderBadge}
                          </span>
                        )}
                        {levelVariants && (
                          <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-sm">
                            {activeVariantKey === "basis"
                              ? "Niveau A · Basis"
                              : activeVariantKey === "standard"
                              ? "Niveau B · Standard"
                              : "Niveau C · Experte"}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-6">
                        <span
                          key={`meta-r1-a-${sheetFieldRight1}`}
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateMetaField("fieldRight1", e.currentTarget.innerText)}
                          className="outline-none focus:bg-slate-100 px-1 rounded"
                        >
                          {sheetFieldRight1}
                        </span>
                        <span
                          key={`meta-r2-a-${sheetFieldRight2}`}
                          contentEditable
                          suppressContentEditableWarning
                          onBlur={(e) => updateMetaField("fieldRight2", e.currentTarget.innerText)}
                          className="outline-none focus:bg-slate-100 px-1 rounded"
                        >
                          {sheetFieldRight2}
                        </span>
                      </div>
                    </div>
                  {/* SUB-ÜBERSCHRIFT (SEPARAT SCHIEBBAR, FORMATIERBAR & AUSRICHTBAR) */}
                  {worksheet.untertitel && (
                    <div
                      data-subtitle-block="A"
                      style={{ marginTop: `${baseBlockGap + (worksheet.subtitleSpacingTop ?? 0)}px` }}
                      className={`group relative rounded-md transition ${
                        activeSpacingDragId === "subtitle-A" ? "ring-1 ring-[#0F4C5C]/50 bg-[#E8F2F4]/20" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "subtitle-A",
                        worksheet.subtitleSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, subtitleSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-0 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "subtitle" }, "absolute -top-8 left-1/2 -translate-x-1/2 z-30")}
                      <button
                        type="button"
                        onClick={() => {
                          pushUndoSnapshot();
                          setWorksheet((prev) => (prev ? { ...prev, untertitel: "" } : prev));
                        }}
                        title="Kleine graue Überschrift entfernen (per Rückgängig wiederherstellbar)"
                        className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute -top-2.5 right-0 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/95 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full shadow-2xs transition cursor-pointer z-20"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Entfernen</span>
                      </button>
                      <p
                        key={`subA-${worksheet.untertitel}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "subtitle" })}
                        onBlur={(e) => {
                          const nextVal = domToFormattedMarkup(e.currentTarget);
                          setWorksheet((prev) => (prev ? { ...prev, untertitel: nextVal } : prev));
                        }}
                        className={`text-xs uppercase tracking-wider text-slate-500 font-semibold outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1 ${getTextAlignClass(
                          worksheet.subtitleAlign
                        )}`}
                      >
                        {renderFormattedText(worksheet.untertitel, false)}
                      </p>
                    </div>
                  )}

                  {/* HAUPT-ÜBERSCHRIFT / TITEL (SEPARAT SCHIEBBAR, FORMATIERBAR & AUSRICHTBAR) */}
                  <div
                    data-title-block="A"
                    style={{
                      marginTop: `${(worksheet.untertitel ? 4 : baseBlockGap) + (worksheet.titleSpacingTop ?? 0)}px`,
                    }}
                    className={`group relative flex items-start justify-between gap-4 rounded-lg transition ${
                      activeSpacingDragId === "title-A" ? "ring-1 ring-[#0F4C5C]/50 bg-[#E8F2F4]/20" : ""
                    }`}
                  >
                    {renderSpacingHandle(
                      "title-A",
                      worksheet.titleSpacingTop ?? 0,
                      -(baseBlockGap + 4),
                      180,
                      (nextPx) =>
                        setWorksheet((prev) =>
                          prev ? { ...prev, titleSpacingTop: nextPx } : prev
                        ),
                      "absolute -top-3.5 left-0 z-20"
                    )}
                    {renderInlineFormatBar({ kind: "title" }, "absolute -top-8 right-0 z-30")}
                    <div className="flex-1">
                      <h1
                        key={`titleA-${worksheet.titel}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "title" })}
                        onBlur={(e) => {
                          const nextVal = domToFormattedMarkup(e.currentTarget);
                          setWorksheet((prev) => (prev ? { ...prev, titel: nextVal } : prev));
                        }}
                        className={`font-bold text-slate-950 text-2xl outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1 ${getTextAlignClass(
                          worksheet.titleAlign
                        )}`}
                      >
                        {renderFormattedText(worksheet.titel, false)}
                      </h1>
                    </div>
                    {sheetIsExam && totalPoints > 0 && (
                      <div className="shrink-0 border border-slate-400 rounded-lg px-3 py-1.5 text-right text-xs">
                        <div className="font-bold text-slate-800">Punkte: ____ / {totalPoints}</div>
                        <div className="text-slate-500 mt-0.5">Note: ______</div>
                      </div>
                    )}
                  </div>

                  {worksheet.isPartnerarbeit && worksheet.ablaufHinweis && (
                    <div
                      data-ablauf-box="A"
                      style={{ marginTop: `${baseBlockGap + (worksheet.ablaufSpacingTop ?? 0)}px` }}
                      className={`group relative rounded-xl border border-[#C3DCE2] bg-[#E8F2F4]/70 px-4 py-2.5 text-xs text-slate-800 flex items-start gap-2.5 transition ${
                        activeSpacingDragId === "ablauf-A" ? "ring-2 ring-[#0F4C5C]/40" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "ablauf-A",
                        worksheet.ablaufSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, ablaufSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-2 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "ablauf" }, "absolute -top-8 right-2 z-30")}
                      <div className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute top-2 right-2 z-20 flex items-center gap-1">
                        <button
                          type="button"
                          data-ablauf-emoji-toggle="A"
                          onClick={() => {
                            pushUndoSnapshot();
                            setWorksheet((prev) =>
                              prev ? { ...prev, ablaufHideEmoji: !prev.ablaufHideEmoji } : prev
                            );
                          }}
                          title={
                            worksheet.ablaufHideEmoji
                              ? "Emoji wieder einblenden"
                              : "Emoji aus dieser Box entfernen"
                          }
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-600 hover:text-[#0F4C5C] hover:border-[#C3DCE2] hover:bg-[#E8F2F4]/70 transition cursor-pointer shadow-2xs"
                        >
                          {worksheet.ablaufHideEmoji ? "+ Emoji" : "Emoji aus"}
                        </button>
                        <button
                          type="button"
                          data-ablauf-remove="A"
                          onClick={() => {
                            pushUndoSnapshot();
                            setWorksheet((prev) => {
                              if (!prev) return prev;
                              return {
                                ...prev,
                                ablaufHinweis: "",
                                partnerB: prev.partnerB
                                  ? {
                                      ...prev.partnerB,
                                      ablaufHinweis:
                                        prev.partnerB.ablaufHinweis !== undefined
                                          ? prev.partnerB.ablaufHinweis
                                          : prev.ablaufHinweis,
                                    }
                                  : prev.partnerB,
                              };
                            });
                          }}
                          title="Ablauf-Box auf Blatt A entfernen (Strg+Z macht es rückgängig)"
                          className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition cursor-pointer shadow-2xs"
                        >
                          <Trash2 className="w-3 h-3" />
                          Entfernen
                        </button>
                      </div>
                      {!worksheet.ablaufHideEmoji && (
                        <button
                          type="button"
                          onClick={() => {
                            pushUndoSnapshot();
                            setWorksheet((prev) =>
                              prev ? { ...prev, ablaufHideEmoji: true } : prev
                            );
                          }}
                          title="Klicken, um das Emoji zu entfernen"
                          className="text-base leading-none mt-0.5 shrink-0 hover:opacity-50 transition cursor-pointer print:pointer-events-none"
                        >
                          🤝
                        </button>
                      )}
                      <div className="flex-1 min-w-0">
                        {(worksheet.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt A)") !== "" && (
                          <span
                            key={`ablaufA-titel-${worksheet.ablaufTitel ?? "default"}`}
                            data-ablauf-heading="A"
                            contentEditable
                            suppressContentEditableWarning
                            onFocus={() => setFocusedTextBlock({ kind: "ablauf" })}
                            onBlur={(e) => {
                              const nextTitel = e.currentTarget.innerText.trim();
                              const prevTitel =
                                worksheet.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt A)";
                              if (nextTitel === prevTitel) return;
                              pushUndoSnapshot();
                              setWorksheet((prev) =>
                                prev ? { ...prev, ablaufTitel: nextTitel } : prev
                              );
                            }}
                            style={{ color: theme.hex }}
                            className={`font-bold uppercase tracking-wide text-[10px] block mb-0.5 outline-none focus:bg-white/70 rounded px-1 -mx-1 pr-36 print:pr-0 ${getTextAlignClass(
                              worksheet.ablaufAlign
                            )}`}
                          >
                            {worksheet.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt A)"}
                          </span>
                        )}
                        <p
                          key={`ablaufA-${worksheet.ablaufHinweis}`}
                          data-ablauf-body="A"
                          contentEditable
                          suppressContentEditableWarning
                          onFocus={() => setFocusedTextBlock({ kind: "ablauf" })}
                          onBlur={(e) => {
                            const nextVal = domToFormattedMarkup(e.currentTarget).trim();
                            if (nextVal === (worksheet.ablaufHinweis || "").trim()) return;
                            pushUndoSnapshot();
                            setWorksheet((prev) => {
                              if (!prev) return prev;
                              return {
                                ...prev,
                                ablaufHinweis: nextVal,
                                partnerB: prev.partnerB
                                  ? {
                                      ...prev.partnerB,
                                      ablaufHinweis:
                                        prev.partnerB.ablaufHinweis !== undefined
                                          ? prev.partnerB.ablaufHinweis
                                          : prev.ablaufHinweis,
                                    }
                                  : prev.partnerB,
                              };
                            });
                          }}
                          className={`outline-none focus:bg-white/60 rounded px-1 -mx-1 leading-snug ${getTextAlignClass(
                            worksheet.ablaufAlign
                          )}`}
                        >
                          {renderFormattedText(worksheet.ablaufHinweis, false)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* EINGEFÜGTE OBJEKTE / BILDER GANZ OBEN (ÜBER EINFÜHRUNGSTEXT / MATERIAL) */}
                  {(() => {
                    const aboveMaterialObjs = insertedObjects.filter(
                      (o) =>
                        (o.sheet || "A") === "A" &&
                        !o.imageFloat &&
                        typeof o.afterTask === "number" &&
                        o.afterTask < 0
                    );
                    return aboveMaterialObjs.length > 0 ? (
                      <div
                        style={{ marginTop: `${baseBlockGap}px` }}
                        className={compactMode ? "space-y-2" : "space-y-2.5"}
                      >
                        {aboveMaterialObjs.map((obj, idx) =>
                          renderSingleInsertedObject(obj, idx, aboveMaterialObjs.length)
                        )}
                      </div>
                    ) : null;
                  })()}

                  {/* FLEXIBLES MATERIAL (VOLL EDITIERBAR INKL. MERKKASTEN & TABELLE) */}
                  {worksheet.materialTyp === "tabelle" && worksheet.tabelle?.spalten?.length ? (
                    <div
                      style={{ marginTop: `${baseBlockGap + (worksheet.materialSpacingTop ?? 0)}px` }}
                      className={`relative group rounded-lg transition ${
                        activeSpacingDragId === "material-A" ? "ring-2 ring-[#0F4C5C]/40" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "material-A",
                        worksheet.materialSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, materialSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-1 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "material" }, "absolute -top-8 left-1/2 -translate-x-1/2 z-30")}
                      <button
                        type="button"
                        onClick={() => {
                          pushUndoSnapshot();
                          setWorksheet({
                            ...worksheet,
                            materialTyp: "none",
                            einstiegstext: "",
                            infoboxTitel: "",
                            tabelle: undefined,
                          });
                        }}
                        title="Tabelle entfernen (per Rückgängig wiederherstellbar)"
                        className="no-print print:hidden absolute -top-2.5 right-0 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/95 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full shadow-2xs transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Entfernen</span>
                      </button>
                      {worksheet.einstiegstext && (
                        <p
                          key={`tblIntroA-${worksheet.einstiegstext}`}
                          contentEditable
                          suppressContentEditableWarning
                          onFocus={() => setFocusedTextBlock({ kind: "material" })}
                          onBlur={(e) => {
                            const nextVal = domToFormattedMarkup(e.currentTarget);
                            setWorksheet((prev) =>
                              prev ? { ...prev, einstiegstext: nextVal } : prev
                            );
                          }}
                          className={`text-sm text-slate-700 mb-2.5 font-medium outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1 pr-20 ${getTextAlignClass(
                            worksheet.materialAlign
                          )}`}
                        >
                          {renderFormattedText(worksheet.einstiegstext, syllableColors)}
                        </p>
                      )}
                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className={theme.softBg}>
                            {worksheet.tabelle.spalten.map((sp, i) => (
                              <th
                                key={`${i}-${sp}`}
                                contentEditable
                                suppressContentEditableWarning
                                onFocus={() => setFocusedTextBlock({ kind: "material" })}
                                onBlur={(e) => {
                                  if (!worksheet.tabelle) return;
                                  const nextSpalten = [...worksheet.tabelle.spalten];
                                  nextSpalten[i] = domToFormattedMarkup(e.currentTarget);
                                  setWorksheet({
                                    ...worksheet,
                                    tabelle: { ...worksheet.tabelle, spalten: nextSpalten },
                                  });
                                }}
                                className="border border-slate-300 px-3 py-2 text-left font-bold text-slate-900 outline-none"
                              >
                                {renderFormattedText(sp, false)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(worksheet.tabelle.zeilen || []).map((row, rIdx) => (
                            <tr key={rIdx} className="even:bg-slate-50/60">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={`${cIdx}-${cell}`}
                                  contentEditable
                                  suppressContentEditableWarning
                                  onFocus={() => setFocusedTextBlock({ kind: "material" })}
                                  onBlur={(e) => updateTableCell(rIdx, cIdx, domToFormattedMarkup(e.currentTarget))}
                                  className="border border-slate-300 px-3 py-2 text-slate-800 outline-none focus:bg-[#E8F2F4]/40"
                                >
                                  {renderFormattedText(cell, false)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : worksheet.materialTyp === "infobox" && worksheet.einstiegstext ? (
                    <div
                      style={{
                        ...(accentKey === "custom"
                          ? { borderColor: theme.hex, backgroundColor: `${theme.hex}12` }
                          : {}),
                        marginTop: `${baseBlockGap + (worksheet.materialSpacingTop ?? 0)}px`,
                      }}
                      className={`${
                        spacingMode === "eng" ? "p-3" : "p-4"
                      } rounded-xl border-2 ${theme.border} ${theme.softBg} text-sm text-slate-900 relative group transition ${
                        activeSpacingDragId === "material-A" ? "ring-2 ring-[#0F4C5C]/40" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "material-A",
                        worksheet.materialSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, materialSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-2 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "material" }, "absolute -top-8 left-1/2 -translate-x-1/2 z-30")}
                      <button
                        type="button"
                        onClick={() => {
                          pushUndoSnapshot();
                          setWorksheet({
                            ...worksheet,
                            materialTyp: "none",
                            einstiegstext: "",
                            infoboxTitel: "",
                          });
                        }}
                        title="Merkkasten entfernen (per Rückgängig wiederherstellbar)"
                        className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Entfernen</span>
                      </button>
                      <div
                        key={`infoTitleA-${worksheet.infoboxTitel || ""}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "material" })}
                        onBlur={(e) => {
                          const nextVal = domToFormattedMarkup(e.currentTarget);
                          setWorksheet((prev) =>
                            prev ? { ...prev, infoboxTitel: nextVal } : prev
                          );
                        }}
                        className={`text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 pr-20 outline-none focus:bg-white/70 rounded px-1 -mx-1 ${getTextAlignClass(
                          worksheet.materialAlign
                        )}`}
                      >
                        {renderFormattedText(worksheet.infoboxTitel || "Merkkasten & Übersicht", false)}
                      </div>
                      <div
                        key={`infoBodyA-${worksheet.einstiegstext}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "material" })}
                        onBlur={(e) => {
                          const nextVal = domToFormattedMarkup(e.currentTarget);
                          setWorksheet((prev) =>
                            prev ? { ...prev, einstiegstext: nextVal } : prev
                          );
                        }}
                        className={`whitespace-pre-line font-medium outline-none focus:bg-white/70 rounded px-1 -mx-1 ${getTextAlignClass(
                          worksheet.materialAlign
                        )}`}
                      >
                        {renderFormattedText(worksheet.einstiegstext, syllableColors)}
                      </div>
                    </div>
                  ) : worksheet.materialTyp !== "none" && worksheet.einstiegstext ? (
                    <div
                      style={{ marginTop: `${baseBlockGap + (worksheet.materialSpacingTop ?? 0)}px` }}
                      className={`relative group rounded-r-lg transition ${
                        activeSpacingDragId === "material-A" ? "ring-2 ring-[#0F4C5C]/40" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "material-A",
                        worksheet.materialSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, materialSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-2 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "material" }, "absolute -top-8 left-1/2 -translate-x-1/2 z-30")}
                      <button
                        type="button"
                        onClick={() => {
                          pushUndoSnapshot();
                          setWorksheet({
                            ...worksheet,
                            materialTyp: "none",
                            einstiegstext: "",
                          });
                        }}
                        title="Einstiegstext entfernen (per Rückgängig wiederherstellbar)"
                        className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Entfernen</span>
                      </button>
                      <div
                        key={`matBodyA-${worksheet.einstiegstext}`}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "material" })}
                        onBlur={(e) => {
                          const nextVal = domToFormattedMarkup(e.currentTarget);
                          setWorksheet((prev) =>
                            prev ? { ...prev, einstiegstext: nextVal } : prev
                          );
                        }}
                        style={
                          accentKey === "custom"
                            ? { borderColor: theme.hex, backgroundColor: `${theme.hex}12` }
                            : undefined
                        }
                        className={`${theme.softBg} border-l-4 ${theme.border} ${
                          compactMode ? "p-3" : "p-4"
                        } pr-24 rounded-r-lg text-sm text-slate-800 whitespace-pre-line outline-none focus:ring-2 focus:ring-[#9EC6D0] ${getTextAlignClass(
                          worksheet.materialAlign
                        )}`}
                      >
                        {renderFormattedText(worksheet.einstiegstext, syllableColors)}
                      </div>
                    </div>
                  ) : null}

                  {/* WORTLISTE */}
                  {worksheet.wortliste && worksheet.wortliste.length > 0 && (
                    <div
                      style={{ marginTop: `${baseBlockGap + (worksheet.wortlisteSpacingTop ?? 0)}px` }}
                      className={`p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs relative group transition ${
                        activeSpacingDragId === "wortliste-A" ? "ring-2 ring-[#0F4C5C]/40" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "wortliste-A",
                        worksheet.wortlisteSpacingTop ?? 0,
                        -(baseBlockGap + 4),
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, wortlisteSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-2 z-20"
                      )}
                      {renderInlineFormatBar({ kind: "wortliste" }, "absolute -top-8 left-1/2 -translate-x-1/2 z-30")}
                      <button
                        type="button"
                        onClick={() => {
                          pushUndoSnapshot();
                          setWorksheet({ ...worksheet, wortliste: [] });
                        }}
                        title="Wortliste entfernen (per Rückgängig wiederherstellbar)"
                        className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700/70 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-amber-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Entfernen</span>
                      </button>
                      <span
                        className={`font-bold text-amber-900 block mb-1 pr-20 ${getTextAlignClass(
                          worksheet.wortlisteAlign
                        )}`}
                      >
                        Worterklärung & Fachbegriffe:
                      </span>
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTextBlock({ kind: "wortliste" })}
                        className={`flex flex-wrap gap-x-4 gap-y-1 text-slate-700 outline-none ${
                          worksheet.wortlisteAlign === "center"
                            ? "justify-center text-center"
                            : worksheet.wortlisteAlign === "right"
                            ? "justify-end text-right"
                            : worksheet.wortlisteAlign === "justify"
                            ? "justify-between text-justify"
                            : "justify-start text-left"
                        }`}
                      >
                        {worksheet.wortliste.map((wort, idx) => (
                          <span key={idx}>• {wort}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AUFGABEN MIT SCHWEBENDER INTERAKTIVER WERKZEUGLEISTE & HÄNDISCHEM VERTIKAL-SCHIEBEN */}
                  <div>
                    {(() => {
                      const topObjs = insertedObjects.filter(
                        (o) =>
                          (o.sheet || "A") === "A" &&
                          !o.imageFloat &&
                          (typeof o.afterTask === "number"
                            ? o.afterTask
                            : o.placement === "top"
                            ? 0
                            : worksheet?.aufgaben?.length || 0) === 0
                      );
                      return topObjs.length > 0 ? (
                        <div
                          style={{ marginTop: `${baseBlockGap}px` }}
                          className={compactMode ? "space-y-2" : "space-y-2.5"}
                        >
                          {topObjs.map((obj, idx) => renderSingleInsertedObject(obj, idx, topObjs.length))}
                        </div>
                      ) : null;
                    })()}

                    {(() => {
                      const baseTaskGap =
                        spacingMode === "eng"
                          ? 6
                          : spacingMode === "luftig"
                          ? 24
                          : layoutTemplate === "grundschule"
                          ? 12
                          : 14;
                      return worksheet.aufgaben.map((aufg, idx) => {
                        const taskOffset = aufg.spacingTop ?? 0;
                        const computedMarginTop = (idx === 0 ? baseBlockGap : baseTaskGap) + taskOffset;
                        const minOffset = idx === 0 ? -(baseBlockGap + 4) : -(baseTaskGap + 14);
                        const dragId = `task-A-${idx}`;
                        return (
                      <div
                        key={`${aufg.nummer}-${idx}`}
                        data-task-idx={idx}
                        data-task-num={aufg.nummer}
                        style={{ marginTop: `${computedMarginTop}px` }}
                        onDragOver={(e) => {
                          if (dragTaskIdx === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverTaskIdx !== idx) setDragOverTaskIdx(idx);
                        }}
                        onDrop={(e) => {
                          if (dragTaskIdx === null) return;
                          e.preventDefault();
                          reorderTask(dragTaskIdx, idx);
                          setDragTaskIdx(null);
                          setDragOverTaskIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragTaskIdx(null);
                          setDragOverTaskIdx(null);
                        }}
                        className={`group relative break-inside-avoid transition ${
                          layoutTemplate === "grundschule"
                            ? compactMode
                              ? "p-2.5 rounded-xl border border-slate-200 bg-slate-50/40"
                              : "p-3 rounded-2xl border-2 border-slate-200 bg-slate-50/40"
                            : "rounded-lg hover:bg-slate-50/60 -mx-2 px-2 py-1"
                        } ${dragTaskIdx === idx ? "opacity-50" : ""} ${
                          dragOverTaskIdx === idx && dragTaskIdx !== null && dragTaskIdx !== idx
                            ? "ring-2 ring-[#0F4C5C] bg-[#E8F2F4]/30"
                            : ""
                        } ${
                          activeSpacingDragId === dragId
                            ? "ring-1 ring-[#0F4C5C]/60 bg-[#E8F2F4]/20"
                            : ""
                        }`}
                      >
                        {/* HÄNDISCH HOCH-/RUNTERRÜCKEN (ZIEHEN ODER KLICKEN) */}
                        {renderSpacingHandle(
                          dragId,
                          taskOffset,
                          minOffset,
                          220,
                          (nextPx) => updateTaskSpacing(idx, nextPx),
                          "absolute -top-3.5 left-1 z-20"
                        )}
                        {/* SCHWEBENDE HOVER-TOOLBAR PRO AUFGABE (0px Platzverbrauch im Fluss) */}
                        <div className="no-print print:hidden opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto touch-visible transition-opacity absolute -top-6 right-1 z-20 flex flex-wrap items-center gap-1 bg-white/98 border border-slate-200 shadow-md rounded-lg px-2 py-0.5 text-[11px]">
                          <span
                            draggable
                            onDragStart={(e) => {
                              setDragTaskIdx(idx);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", String(idx));
                            }}
                            title="Aufgabe ziehen, um die Reihenfolge zu ändern"
                            className="p-0.5 -ml-0.5 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-slate-400 font-semibold flex items-center gap-1 mr-1">
                            <Wand2 className="w-3 h-3 text-[#0F4C5C]" />
                            KI:
                          </span>
                          {[
                            { id: "easier", label: "Leichter" },
                            { id: "harder", label: "Schwerer" },
                            ].map((btn) => (
                            <button
                              key={btn.id}
                              type="button"
                              disabled={refiningTaskIdx === idx}
                              onClick={() => handleRefineTask(idx, btn.id)}
                              className="px-1.5 py-0.5 rounded bg-[#E8F2F4] hover:bg-[#DCECEF] text-[#0F4C5C] font-medium transition disabled:opacity-50 cursor-pointer"
                            >
                              {btn.label}
                            </button>
                          ))}

                          <span className="text-slate-200 mx-0.5">|</span>

                          <button
                            type="button"
                            onClick={() => adjustLines(idx, -1)}
                            title="Weniger Platz / Zeilen"
                            className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {aufg.schreiblinien}Z
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustLines(idx, 1)}
                            title="Mehr Platz / Zeilen"
                            className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>

                          {sheetIsExam && (
                            <>
                              <span className="text-slate-200 mx-0.5">|</span>
                              <button
                                type="button"
                                onClick={() => adjustPoints(idx, -1)}
                                title="Weniger Punkte"
                                className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-[10px] text-amber-700 font-mono font-semibold">
                                {aufg.punkte || 4}P
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustPoints(idx, 1)}
                                title="Mehr Punkte"
                                className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </>
                          )}

                          <span className="text-slate-200 mx-0.5">|</span>

                          <button
                            type="button"
                            onClick={() => moveTask(idx, -1)}
                            disabled={idx === 0}
                            title="Nach oben"
                            className="p-0.5 hover:bg-slate-100 rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveTask(idx, 1)}
                            disabled={idx === worksheet.aufgaben.length - 1}
                            title="Nach unten"
                            className="p-0.5 hover:bg-slate-100 rounded text-slate-600 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {worksheet.aufgaben.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deleteTask(idx)}
                              title="Aufgabe entfernen"
                              className="p-0.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-600 ml-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {refiningTaskIdx === idx ? (
                          <div className="py-3 flex items-center gap-2 text-xs text-[#0F4C5C] font-medium">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Passe Aufgabe {aufg.nummer} an...
                          </div>
                        ) : (
                          <>
                            <div className="relative flex items-start justify-between gap-2">
                              {renderInlineFormatBar(
                                { kind: "task", idx },
                                "absolute -top-8 left-1/2 -translate-x-1/2 z-30"
                              )}
                              <div className="flex items-start gap-2.5 flex-1">
                                {layoutTemplate === "grundschule" && (
                                  <span style={{ backgroundColor: theme.hex }} className="shrink-0 w-7 h-7 rounded-full text-white font-bold text-sm flex items-center justify-center mt-0.5 shadow-2xs">
                                    {aufg.nummer}
                                  </span>
                                )}
                                <p
                                  key={`taskA-${aufg.nummer}-${aufg.text}`}
                                  contentEditable
                                  suppressContentEditableWarning
                                  onFocus={() => setFocusedTextBlock({ kind: "task", idx })}
                                  onBlur={(e) => updateAufgabeText(idx, domToFormattedMarkup(e.currentTarget))}
                                  className={`text-slate-900 outline-none focus:bg-[#E8F2F4]/40 rounded-sm px-1 -mx-1 flex-1 ${
                                    layoutTemplate === "grundschule" ? "text-[15px] leading-relaxed" : "text-sm"
                                  } ${getTextAlignClass(aufg.textAlign)}`}
                                >
                                  {layoutTemplate !== "grundschule" && (
                                    <span data-task-number="true" contentEditable={false} className="font-bold mr-1.5 select-none">
                                      {aufg.nummer}.
                                    </span>
                                  )}
                                  {renderFormattedText(aufg.text.replace(/^\s*\d+\.\s*/, ""), syllableColors)}
                                </p>
                              </div>

                              {(sheetIsExam && aufg.punkte) || showAfb ? (
                                <span className="text-[11px] font-mono font-semibold text-slate-600 shrink-0 mt-0.5">
                                  {sheetIsExam && aufg.punkte
                                    ? `(${aufg.punkte} P.)`
                                    : `[${aufg.anforderungsbereich}]`}
                                </span>
                              ) : null}
                            </div>

                            {/* ANTWORTBEREICH */}
                            {aufg.schreiblinien > 0 && answerStyle === "karo" && (
                              <div
                                className={`${compactMode ? "mt-1.5" : "mt-2"} w-full border border-slate-300 rounded-md`}
                                style={{
                                  height: `${aufg.schreiblinien * (compactMode ? 16 : 20)}px`,
                                  backgroundImage:
                                    "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
                                  backgroundSize: "18.9px 18.9px",
                                }}
                              />
                            )}

                            {aufg.schreiblinien > 0 && answerStyle === "grundschule_lineatur" && (
                              <div className={compactMode ? "mt-1.5 space-y-2" : "mt-2 space-y-3"}>
                                {Array.from({ length: aufg.schreiblinien }).map((_, i) => (
                                  <div
                                    key={i}
                                    className={`border-y border-slate-300 bg-[#E8F2F4]/20 ${
                                      compactMode ? "py-1.5" : "py-2"
                                    }`}
                                  >
                                    <div className="border-b border-dashed border-slate-400 h-2.5" />
                                  </div>
                                ))}
                              </div>
                            )}

                            {aufg.schreiblinien > 0 && answerStyle === "linien" && (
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
                          </>
                        )}
                      
                        {(() => {
                          const maxT = worksheet.aufgaben.length;
                          const hereObjs = insertedObjects.filter((o) => {
                            if ((o.sheet || "A") !== "A" || o.imageFloat) return false;
                            const rawPos = typeof o.afterTask === "number" ? o.afterTask : 0;
                            const clamped = Math.min(maxT, Math.max(1, rawPos));
                            return rawPos > 0 && clamped === aufg.nummer;
                          });
                          return hereObjs.length > 0 ? (
                            <div className="mt-3 space-y-3">
                              {hereObjs.map((obj, oIdx) => renderSingleInsertedObject(obj, oIdx, hereObjs.length))}
                            </div>
                          ) : null;
                        })()}
                        </div>
                        );
                      });
                    })()}
                  </div>

                  {showCuteShapes && (
                    <div
                      className={`group relative pt-3 border-t-2 border-dashed flex flex-wrap items-center justify-between gap-2 text-xs transition ${
                        activeSpacingDragId === "footer-A" ? "ring-1 ring-[#0F4C5C]/50 rounded" : ""
                      }`}
                      style={{
                        borderColor: theme.hex + "44",
                        marginTop: `${24 + (worksheet.footerSpacingTop ?? 0)}px`,
                      }}
                    >
                      {renderSpacingHandle(
                        "footer-A",
                        worksheet.footerSpacingTop ?? 0,
                        -20,
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, footerSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-0 z-20"
                      )}
                      <span className="font-semibold">
                        Wie hat es geklappt?   😄 Super   🙂 Gut   🤔 Nochmal üben
                      </span>
                      <span className="px-3 py-1 rounded-full bg-white/80 border border-amber-300 font-bold text-amber-800">
                        Sterne ausmalen: ☆ ☆ ☆ ☆ ☆
                      </span>
                    </div>
                  )}

                  {/* NOTENSPIEGEL BEI KLASSENARBEIT (ÜBER DER .no-print-LEISTE FÜR 1:1 DRUCKVORSCHAU) */}
                  {sheetIsExam && totalPoints > 0 && (
                    <div
                      style={{ marginTop: `${28 + (worksheet.footerSpacingTop ?? 0)}px` }}
                      className={`group relative pt-4 border-t border-slate-300 break-inside-avoid transition ${
                        activeSpacingDragId === "footer-A" ? "ring-1 ring-[#0F4C5C]/50 rounded" : ""
                      }`}
                    >
                      {renderSpacingHandle(
                        "footer-A",
                        worksheet.footerSpacingTop ?? 0,
                        -24,
                        180,
                        (nextPx) =>
                          setWorksheet((prev) =>
                            prev ? { ...prev, footerSpacingTop: nextPx } : prev
                          ),
                        "absolute -top-3.5 left-0 z-20"
                      )}
                      <p className="text-xs font-bold text-slate-700 mb-2">
                        Bewertungsschlüssel ({totalPoints} Punkte gesamt)
                      </p>
                      <table className="w-full text-center text-[11px] border-collapse border border-slate-300">
                        <thead>
                          <tr className="bg-slate-100">
                            {getGradeScale(totalPoints).map((g) => (
                              <th key={g.note} className="border border-slate-300 py-1 px-2 font-bold">
                                {g.note}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            {getGradeScale(totalPoints).map((g) => (
                              <td key={g.note} className="border border-slate-300 py-1 px-2">
                                {g.min}–{g.max} P.
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* BUTTONS: EIGENE AUFGABE ODER KI-AUFGABE ERGÄNZEN */}
                  <div className="mt-5 no-print rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-2.5 space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newTaskWish}
                        onChange={(e) => setNewTaskWish(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && refiningTaskIdx !== "new") {
                            e.preventDefault();
                            handleAddNewTask();
                          }
                        }}
                        placeholder="Optional: Wunsch für neue Frage (z. B. ‚Textaufgabe mit Euro‘ oder ‚Multiple Choice‘)..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0F4C5C] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={refiningTaskIdx === "new"}
                        onClick={handleAddNewTask}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0F4C5C] hover:opacity-95 disabled:opacity-60 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {refiningTaskIdx === "new" ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Erstelle Frage…
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            Frage per KI ergänzen
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex justify-start">
                      <button
                        type="button"
                        onClick={addManualTask}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-slate-200/60 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Oder eigene Aufgabe manuell schreiben
                      </button>
                    </div>
                  </div>
                    </div>
                </div>
                  {worksheet.isPartnerarbeit && worksheet.partnerB && (
                    <>

                      {/* VISUELLER SEITENUMBRUCH IN DER VORSCHAU */}
                      <div className="no-print w-full max-w-[210mm] my-5 flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                        <div className="flex-1 border-t border-dashed border-slate-300" />
                        <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-600 shadow-2xs">
                          ✂ Seitenumbruch · Seite 2: Blatt B (Partner B)
                        </span>
                        <div className="flex-1 border-t border-dashed border-slate-300" />
                      </div>

                      {/* SEITE 2: BLATT B (PARTNER B) */}
                      <div
                        onPointerDown={(e) => recordSheetPointerDown(e, "B")}
                        onDragOver={(e) => {
                          if (e.dataTransfer.types.includes("application/lehrreich-deco")) {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "copy";
                          }
                        }}
                        onDrop={(e) => handleDropDecoOnSheet(e, "B")}
                        data-text-colored={textColorKey !== "schwarz" ? "true" : "false"}
                        data-font-size={fontSizeMode}
                        data-line-height={lineHeightMode}
                        style={{
                          backgroundColor: activePaper.hex,
                          ["--sheet-text" as string]: activeText.hex,
                        }}
                        className={`print-sheet print-page-break print:break-before-page relative w-full md:w-[210mm] md:shrink-0 min-h-[297mm] ${
                          compactMode
                            ? "p-3 sm:py-[11mm] sm:px-[14mm] leading-snug"
                            : "p-4 sm:py-[11mm] sm:px-[14mm] leading-relaxed"
                        } shadow-lg border border-slate-200 text-slate-900 ${fontClass}`}
                      >
                        <div
                          data-sheet-inner="B"
                          className="print-inner-content relative w-full"
                        >
                        {renderClickPulse("B")}
                        {renderFloatingStickers("B")}
                        {renderFloatingImages("B")}

                        {schoolProfile.enabled &&
                          (schoolProfile.schoolName.trim() ||
                            schoolProfile.teacherShort.trim() ||
                            schoolProfile.logoDataUrl) && (
                            <div className="mb-3 pb-2 border-b border-slate-200/80 flex items-center justify-between gap-3">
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
                          )}

                        <div
                          style={{
                            ...(accentKey === "custom" ? { borderColor: theme.hex } : {}),
                            ...((worksheet.partnerB.headerSpacingTop ?? 0) !== 0
                              ? { marginTop: `${worksheet.partnerB.headerSpacingTop}px` }
                              : {}),
                          }}
                          className={`group relative border-b-2 ${theme.border} pb-3 flex justify-between items-end text-xs text-slate-600 transition ${
                            activeSpacingDragId === "header-B" ? "ring-1 ring-[#0F4C5C]/50 rounded" : ""
                          }`}
                        >
                          {renderSpacingHandle(
                            "header-B",
                            worksheet.partnerB.headerSpacingTop ?? 0,
                            -16,
                            120,
                            (nextPx) =>
                              setWorksheet((prev) =>
                                prev && prev.partnerB
                                  ? { ...prev, partnerB: { ...prev.partnerB, headerSpacingTop: nextPx } }
                                  : prev
                              ),
                            "absolute -top-3.5 left-0 z-20"
                          )}
                          <div className="flex items-center gap-2">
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
                              Partner B
                            </span>
                          </div>
                          <div className="flex gap-6">
                            <span
                              key={`meta-r1-b-${sheetFieldRight1}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => updateMetaField("fieldRight1", e.currentTarget.innerText)}
                              className="outline-none focus:bg-slate-100 px-1 rounded"
                            >
                              {sheetFieldRight1}
                            </span>
                            <span
                              key={`meta-r2-b-${sheetFieldRight2}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => updateMetaField("fieldRight2", e.currentTarget.innerText)}
                              className="outline-none focus:bg-slate-100 px-1 rounded"
                            >
                              {sheetFieldRight2}
                            </span>
                          </div>
                        </div>

                        {(() => {
                          const partnerBSubtitle =
                            worksheet.partnerB.untertitel !== undefined
                              ? worksheet.partnerB.untertitel
                              : worksheet.untertitel;
                          if (!partnerBSubtitle) return null;
                          return (
                            <div
                              data-subtitle-block="B"
                              style={{
                                marginTop: `${baseBlockGap + (worksheet.partnerB.subtitleSpacingTop ?? 0)}px`,
                              }}
                              className={`group relative rounded-md transition ${
                                activeSpacingDragId === "subtitle-B"
                                  ? "ring-1 ring-[#0F4C5C]/50 bg-[#E8F2F4]/20"
                                  : ""
                              }`}
                            >
                              {renderSpacingHandle(
                                "subtitle-B",
                                worksheet.partnerB.subtitleSpacingTop ?? 0,
                                -(baseBlockGap + 4),
                                180,
                                (nextPx) =>
                                  setWorksheet((prev) =>
                                    prev && prev.partnerB
                                      ? {
                                          ...prev,
                                          partnerB: { ...prev.partnerB, subtitleSpacingTop: nextPx },
                                        }
                                      : prev
                                  ),
                                "absolute -top-3.5 left-0 z-20"
                              )}
                              {renderInlineFormatBar(
                                { kind: "subtitleB" },
                                "absolute -top-8 left-1/2 -translate-x-1/2 z-30"
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  pushUndoSnapshot();
                                  setWorksheet((prev) =>
                                    prev && prev.partnerB
                                      ? {
                                          ...prev,
                                          partnerB: { ...prev.partnerB, untertitel: "" },
                                        }
                                      : prev
                                  );
                                }}
                                title="Kleine graue Überschrift entfernen (per Rückgängig wiederherstellbar)"
                                className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute -top-2.5 right-0 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/95 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full shadow-2xs transition cursor-pointer z-20"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Entfernen</span>
                              </button>
                              <p
                                key={`subB-${partnerBSubtitle}`}
                                contentEditable
                                suppressContentEditableWarning
                                onFocus={() => setFocusedTextBlock({ kind: "subtitleB" })}
                                onBlur={(e) => {
                                  const nextVal = domToFormattedMarkup(e.currentTarget);
                                  setWorksheet((prev) =>
                                    prev && prev.partnerB
                                      ? {
                                          ...prev,
                                          partnerB: {
                                            ...prev.partnerB,
                                            untertitel: nextVal,
                                          },
                                        }
                                      : prev
                                  );
                                }}
                                className={`text-xs uppercase tracking-wider text-slate-500 font-semibold outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1 ${getTextAlignClass(
                                  worksheet.partnerB.subtitleAlign
                                )}`}
                              >
                                {renderFormattedText(partnerBSubtitle, false)}
                              </p>
                            </div>
                          );
                        })()}

                        <div
                          style={{
                            marginTop: `${4 + (worksheet.partnerB.titleSpacingTop ?? 0)}px`,
                          }}
                          className={`group relative mb-5 rounded-lg transition ${
                            activeSpacingDragId === "title-B" ? "ring-1 ring-[#0F4C5C]/50 bg-[#E8F2F4]/20" : ""
                          }`}
                        >
                          {renderSpacingHandle(
                            "title-B",
                            worksheet.partnerB.titleSpacingTop ?? 0,
                            -(baseBlockGap + 4),
                            180,
                            (nextPx) =>
                              setWorksheet((prev) =>
                                prev && prev.partnerB
                                  ? { ...prev, partnerB: { ...prev.partnerB, titleSpacingTop: nextPx } }
                                  : prev
                              ),
                            "absolute -top-3.5 left-0 z-20"
                          )}
                          {renderInlineFormatBar({ kind: "titleB" }, "absolute -top-8 right-0 z-30")}
                          <h2
                            key={`titleB-${worksheet.titel}`}
                            contentEditable
                            suppressContentEditableWarning
                            onFocus={() => setFocusedTextBlock({ kind: "titleB" })}
                            onBlur={(e) => {
                              const nextVal = domToFormattedMarkup(e.currentTarget);
                              setWorksheet((prev) => (prev ? { ...prev, titel: nextVal } : prev));
                            }}
                            className={`font-bold text-slate-950 text-2xl outline-none focus:bg-[#E8F2F4]/40 rounded px-1 -mx-1 ${getTextAlignClass(
                              worksheet.partnerB.titleAlign
                            )}`}
                          >
                            {renderFormattedText(worksheet.titel, false)}
                          </h2>
                        </div>

                        {(() => {
                          const ablaufTextB =
                            worksheet.partnerB.ablaufHinweis !== undefined
                              ? worksheet.partnerB.ablaufHinweis
                              : worksheet.ablaufHinweis;
                          if (!ablaufTextB) return null;
                          const ablaufHideEmojiB =
                            worksheet.partnerB.ablaufHideEmoji ??
                            worksheet.ablaufHideEmoji ??
                            false;
                          const ablaufTitelB =
                            worksheet.partnerB.ablaufTitel ?? "Ablauf der Partnerarbeit (Blatt B)";
                          const ablaufAlignB =
                            worksheet.partnerB.ablaufAlign || worksheet.ablaufAlign;
                          return (
                            <div
                              data-ablauf-box="B"
                              style={{
                                marginTop: `${baseBlockGap + (worksheet.partnerB.ablaufSpacingTop ?? 0)}px`,
                              }}
                              className={`group relative mb-5 rounded-xl border border-[#C3DCE2] bg-[#E8F2F4]/70 px-4 py-2.5 text-xs text-slate-800 flex items-start gap-2.5 transition ${
                                activeSpacingDragId === "ablauf-B" ? "ring-2 ring-[#0F4C5C]/40" : ""
                              }`}
                            >
                              {renderSpacingHandle(
                                "ablauf-B",
                                worksheet.partnerB.ablaufSpacingTop ?? 0,
                                -(baseBlockGap + 4),
                                180,
                                (nextPx) =>
                                  setWorksheet((prev) =>
                                    prev && prev.partnerB
                                      ? {
                                          ...prev,
                                          partnerB: { ...prev.partnerB, ablaufSpacingTop: nextPx },
                                        }
                                      : prev
                                  ),
                                "absolute -top-3.5 left-2 z-20"
                              )}
                              {renderInlineFormatBar({ kind: "ablaufB" }, "absolute -top-8 right-2 z-30")}
                              <div className="no-print print:hidden opacity-0 group-hover:opacity-100 focus-within:opacity-100 touch-visible absolute top-2 right-2 z-20 flex items-center gap-1">
                                <button
                                  type="button"
                                  data-ablauf-emoji-toggle="B"
                                  onClick={() => {
                                    pushUndoSnapshot();
                                    setWorksheet((prev) =>
                                      prev && prev.partnerB
                                        ? {
                                            ...prev,
                                            partnerB: {
                                              ...prev.partnerB,
                                              ablaufHideEmoji: !ablaufHideEmojiB,
                                            },
                                          }
                                        : prev
                                    );
                                  }}
                                  title={
                                    ablaufHideEmojiB
                                      ? "Emoji wieder einblenden"
                                      : "Emoji aus dieser Box entfernen"
                                  }
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-600 hover:text-[#0F4C5C] hover:border-[#C3DCE2] hover:bg-[#E8F2F4]/70 transition cursor-pointer shadow-2xs"
                                >
                                  {ablaufHideEmojiB ? "+ Emoji" : "Emoji aus"}
                                </button>
                                <button
                                  type="button"
                                  data-ablauf-remove="B"
                                  onClick={() => {
                                    pushUndoSnapshot();
                                    setWorksheet((prev) =>
                                      prev && prev.partnerB
                                        ? {
                                            ...prev,
                                            partnerB: { ...prev.partnerB, ablaufHinweis: "" },
                                          }
                                        : prev
                                    );
                                  }}
                                  title="Ablauf-Box auf Blatt B entfernen (Strg+Z macht es rückgängig)"
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/95 border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition cursor-pointer shadow-2xs"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Entfernen
                                </button>
                              </div>
                              {!ablaufHideEmojiB && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    pushUndoSnapshot();
                                    setWorksheet((prev) =>
                                      prev && prev.partnerB
                                        ? {
                                            ...prev,
                                            partnerB: { ...prev.partnerB, ablaufHideEmoji: true },
                                          }
                                        : prev
                                    );
                                  }}
                                  title="Klicken, um das Emoji zu entfernen"
                                  className="text-base leading-none mt-0.5 shrink-0 hover:opacity-50 transition cursor-pointer print:pointer-events-none"
                                >
                                  🤝
                                </button>
                              )}
                              <div className="flex-1 min-w-0">
                                {ablaufTitelB !== "" && (
                                  <span
                                    key={`ablaufB-titel-${worksheet.partnerB.ablaufTitel ?? "default"}`}
                                    data-ablauf-heading="B"
                                    contentEditable
                                    suppressContentEditableWarning
                                    onFocus={() => setFocusedTextBlock({ kind: "ablaufB" })}
                                    onBlur={(e) => {
                                      const nextTitel = e.currentTarget.innerText.trim();
                                      if (nextTitel === ablaufTitelB) return;
                                      pushUndoSnapshot();
                                      setWorksheet((prev) =>
                                        prev && prev.partnerB
                                          ? {
                                              ...prev,
                                              partnerB: { ...prev.partnerB, ablaufTitel: nextTitel },
                                            }
                                          : prev
                                      );
                                    }}
                                    style={{ color: theme.hex }}
                                    className={`font-bold uppercase tracking-wide text-[10px] block mb-0.5 outline-none focus:bg-white/70 rounded px-1 -mx-1 pr-36 print:pr-0 ${getTextAlignClass(
                                      ablaufAlignB
                                    )}`}
                                  >
                                    {ablaufTitelB}
                                  </span>
                                )}
                                <p
                                  key={`ablaufB-${ablaufTextB}`}
                                  data-ablauf-body="B"
                                  contentEditable
                                  suppressContentEditableWarning
                                  onFocus={() => setFocusedTextBlock({ kind: "ablaufB" })}
                                  onBlur={(e) => {
                                    const nextVal = domToFormattedMarkup(e.currentTarget).trim();
                                    if (nextVal === ablaufTextB.trim()) return;
                                    pushUndoSnapshot();
                                    setWorksheet((prev) =>
                                      prev && prev.partnerB
                                        ? {
                                            ...prev,
                                            partnerB: { ...prev.partnerB, ablaufHinweis: nextVal },
                                          }
                                        : prev
                                    );
                                  }}
                                  className={`outline-none focus:bg-white/60 rounded px-1 -mx-1 leading-snug ${getTextAlignClass(
                                    ablaufAlignB
                                  )}`}
                                >
                                  {renderFormattedText(ablaufTextB, false)}
                                </p>
                              </div>
                            </div>
                          );
                        })()}

                        {/* EINGEFÜGTE OBJEKTE / BILDER GANZ OBEN AUF BLATT B */}
                        {(() => {
                          const aboveMatB = insertedObjects.filter(
                            (o) =>
                              o.sheet === "B" &&
                              !o.imageFloat &&
                              typeof o.afterTask === "number" &&
                              o.afterTask < 0
                          );
                          return aboveMatB.length > 0 ? (
                            <div className={compactMode ? "mb-3 space-y-2" : "mb-4 space-y-2.5"}>
                              {aboveMatB.map((obj, idx) =>
                                renderSingleInsertedObject(obj, idx, aboveMatB.length)
                              )}
                            </div>
                          ) : null;
                        })()}

                        {/* MATERIAL BLATT B */}
                        {worksheet.partnerB.materialTyp === "tabelle" && worksheet.partnerB.tabelle?.spalten?.length ? (
                          <div className="mb-6 relative group">
                            <button
                              type="button"
                              onClick={() => {
                                if (!worksheet.partnerB) return;
                                pushUndoSnapshot();
                                setWorksheet({
                                  ...worksheet,
                                  partnerB: {
                                    ...worksheet.partnerB,
                                    materialTyp: "none",
                                    einstiegstext: "",
                                    infoboxTitel: "",
                                    tabelle: undefined,
                                  },
                                });
                              }}
                              title="Tabelle (Partner B) entfernen"
                              className="no-print print:hidden absolute -top-2.5 right-0 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/95 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full shadow-2xs transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Entfernen</span>
                            </button>
                            {worksheet.partnerB.einstiegstext && (
                              <p
                                key={`tblIntroB-${worksheet.partnerB.einstiegstext}`}
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={(e) => {
                                  const nextVal = domToFormattedMarkup(e.currentTarget);
                                  setWorksheet((prev) =>
                                    prev && prev.partnerB
                                      ? {
                                          ...prev,
                                          partnerB: {
                                            ...prev.partnerB,
                                            einstiegstext: nextVal,
                                          },
                                        }
                                      : prev
                                  );
                                }}
                                className="text-sm text-slate-700 mb-2.5 font-medium outline-none pr-20"
                              >
                                {renderFormattedText(worksheet.partnerB.einstiegstext, syllableColors)}
                              </p>
                            )}
                            <table className="w-full border-collapse border border-slate-300 text-xs">
                              <thead>
                                <tr
                                  style={
                                    accentKey === "custom"
                                      ? { backgroundColor: `${theme.hex}12` }
                                      : undefined
                                  }
                                  className={theme.softBg}
                                >
                                  {worksheet.partnerB.tabelle.spalten.map((sp, i) => (
                                    <th key={i} className="border border-slate-300 px-3 py-2 text-left font-bold text-slate-900">
                                      {sp}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {(worksheet.partnerB.tabelle.zeilen || []).map((row, rIdx) => (
                                  <tr key={rIdx} className="even:bg-slate-50/60">
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="border border-slate-300 px-3 py-2 text-slate-800">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : worksheet.partnerB.materialTyp === "infobox" && worksheet.partnerB.einstiegstext ? (
                          <div
                            style={
                              accentKey === "custom"
                                ? { borderColor: theme.hex, backgroundColor: `${theme.hex}0F` }
                                : undefined
                            }
                            className={`mb-6 p-4 rounded-xl border-2 ${theme.border} ${theme.softBg} text-sm text-slate-900 relative group`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (!worksheet.partnerB) return;
                                pushUndoSnapshot();
                                setWorksheet({
                                  ...worksheet,
                                  partnerB: {
                                    ...worksheet.partnerB,
                                    materialTyp: "none",
                                    einstiegstext: "",
                                    infoboxTitel: "",
                                  },
                                });
                              }}
                              title="Merkkasten (Partner B) entfernen"
                              className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Entfernen</span>
                            </button>
                            <div
                              key={`infoTitleB-${worksheet.partnerB.infoboxTitel || ""}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => {
                                const nextVal = domToFormattedMarkup(e.currentTarget);
                                setWorksheet((prev) =>
                                  prev && prev.partnerB
                                    ? {
                                        ...prev,
                                        partnerB: {
                                          ...prev.partnerB,
                                          infoboxTitel: nextVal,
                                        },
                                      }
                                    : prev
                                );
                              }}
                              className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 pr-20 outline-none"
                            >
                              {renderFormattedText(
                                worksheet.partnerB.infoboxTitel || "Material & Rollenkarte (Partner B)",
                                false
                              )}
                            </div>
                            <div
                              key={`infoBodyB-${worksheet.partnerB.einstiegstext}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => {
                                const nextVal = domToFormattedMarkup(e.currentTarget);
                                setWorksheet((prev) =>
                                  prev && prev.partnerB
                                    ? {
                                        ...prev,
                                        partnerB: {
                                          ...prev.partnerB,
                                          einstiegstext: nextVal,
                                        },
                                      }
                                    : prev
                                );
                              }}
                              className="whitespace-pre-line font-medium outline-none"
                            >
                              {renderFormattedText(worksheet.partnerB.einstiegstext, syllableColors)}
                            </div>
                          </div>
                        ) : worksheet.partnerB.materialTyp !== "none" && worksheet.partnerB.einstiegstext ? (
                          <div className="relative group mb-6">
                            <button
                              type="button"
                              onClick={() => {
                                if (!worksheet.partnerB) return;
                                pushUndoSnapshot();
                                setWorksheet({
                                  ...worksheet,
                                  partnerB: {
                                    ...worksheet.partnerB,
                                    materialTyp: "none",
                                    einstiegstext: "",
                                  },
                                });
                              }}
                              title="Textblock (Partner B) entfernen"
                              className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-slate-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Entfernen</span>
                            </button>
                            <div
                              key={`matBodyB-${worksheet.partnerB.einstiegstext}`}
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => {
                                const nextVal = domToFormattedMarkup(e.currentTarget);
                                setWorksheet((prev) =>
                                  prev && prev.partnerB
                                    ? {
                                        ...prev,
                                        partnerB: {
                                          ...prev.partnerB,
                                          einstiegstext: nextVal,
                                        },
                                      }
                                    : prev
                                );
                              }}
                              style={
                                accentKey === "custom"
                                  ? { borderLeftColor: theme.hex, backgroundColor: `${theme.hex}0F` }
                                  : undefined
                              }
                              className={`${theme.softBg} border-l-4 ${theme.border} p-4 pr-24 rounded-r-lg text-sm text-slate-800 whitespace-pre-line outline-none focus:ring-2 focus:ring-[#9EC6D0]`}
                            >
                              {renderFormattedText(worksheet.partnerB.einstiegstext, syllableColors)}
                            </div>
                          </div>
                        ) : null}

                        {/* WORTLISTE BLATT B */}
                        {worksheet.partnerB.wortliste && worksheet.partnerB.wortliste.length > 0 && (
                          <div className="mb-6 p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs relative group">
                            <button
                              type="button"
                              onClick={() => {
                                if (!worksheet.partnerB) return;
                                pushUndoSnapshot();
                                setWorksheet({
                                  ...worksheet,
                                  partnerB: { ...worksheet.partnerB, wortliste: [] },
                                });
                              }}
                              title="Wortliste (Partner B) entfernen"
                              className="no-print print:hidden absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700/70 hover:text-red-600 bg-white/90 hover:bg-red-50 border border-amber-200 hover:border-red-200 px-2 py-0.5 rounded-full transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Entfernen</span>
                            </button>
                            <span className="font-bold text-amber-900 block mb-1 pr-20">
                              Worterklärung & Redemittel (Partner B):
                            </span>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                              {worksheet.partnerB.wortliste.map((wort, idx) => (
                                <span key={idx}>• {wort}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* AUFGABEN BLATT B */}
                        <div>
                          {(() => {
                            const topObjsB = insertedObjects.filter(
                              (o) =>
                                o.sheet === "B" &&
                                !o.imageFloat &&
                                (typeof o.afterTask === "number" ? o.afterTask : 0) === 0
                            );
                            return topObjsB.length > 0 ? (
                              <div className={compactMode ? "mb-3 space-y-2" : "mb-4 space-y-2.5"}>
                                {topObjsB.map((obj, idx) =>
                                  renderSingleInsertedObject(obj, idx, topObjsB.length)
                                )}
                              </div>
                            ) : null;
                          })()}

                          {(() => {
                            const baseTaskGapB =
                              spacingMode === "eng" ? 6 : spacingMode === "luftig" ? 24 : 14;
                            const tasksB = worksheet.partnerB.aufgaben || [];
                            const maxTB = tasksB.length;
                            return tasksB.map((aufg, idx) => {
                              const taskOffset = aufg.spacingTop ?? 0;
                              const computedMarginTop = (idx === 0 ? 0 : baseTaskGapB) + taskOffset;
                              const minOffset = idx === 0 ? -24 : -(baseTaskGapB + 14);
                              const dragId = `task-B-${idx}`;
                              return (
                                <div
                                  key={`pb-${aufg.nummer}-${idx}`}
                                  data-task-num={aufg.nummer}
                                  style={{ marginTop: `${computedMarginTop}px` }}
                                  className={`group relative break-inside-avoid rounded-lg hover:bg-slate-50/60 -mx-2 px-2 py-1 transition ${
                                    activeSpacingDragId === dragId
                                      ? "ring-1 ring-[#0F4C5C]/60 bg-[#E8F2F4]/20"
                                      : ""
                                  }`}
                                >
                                  {renderSpacingHandle(
                                    dragId,
                                    taskOffset,
                                    minOffset,
                                    220,
                                    (nextPx) => updatePartnerBTaskSpacing(idx, nextPx),
                                    "absolute -top-3.5 left-1 z-20"
                                  )}
                                  <div className="no-print print:hidden opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto touch-visible transition-opacity absolute -top-6 right-1 z-20 flex items-center gap-1 bg-white/98 border border-slate-200 shadow-md rounded-lg px-2 py-0.5 text-[11px] w-fit">
                                    <button
                                      type="button"
                                      onClick={() => adjustPartnerBLines(idx, -1)}
                                      title="Weniger Schreibzeilen"
                                      className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="text-[10px] text-slate-500 font-mono">{aufg.schreiblinien}Z</span>
                                    <button
                                      type="button"
                                      onClick={() => adjustPartnerBLines(idx, 1)}
                                      title="Mehr Schreibzeilen"
                                      className="p-0.5 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <div className="relative flex items-start justify-between gap-2">
                                    {renderInlineFormatBar(
                                      { kind: "taskB", idx },
                                      "absolute -top-8 left-1/2 -translate-x-1/2 z-30"
                                    )}
                                    <p
                                      key={`taskB-${aufg.nummer}-${aufg.text}`}
                                      contentEditable
                                      suppressContentEditableWarning
                                      onFocus={() => setFocusedTextBlock({ kind: "taskB", idx })}
                                      onBlur={(e) =>
                                        updatePartnerBAufgabeText(idx, domToFormattedMarkup(e.currentTarget))
                                      }
                                      className={`text-slate-900 outline-none focus:bg-[#E8F2F4]/40 rounded-sm px-1 -mx-1 flex-1 text-sm ${getTextAlignClass(
                                        aufg.textAlign
                                      )}`}
                                    >
                                      <span data-task-number="true" contentEditable={false} className="font-bold mr-1.5 select-none">
                                        {aufg.nummer}.
                                      </span>
                                      {renderFormattedText(aufg.text.replace(/^\s*\d+\.\s*/, ""), syllableColors)}
                                    </p>
                                    {showAfb && (
                                      <span className="text-[11px] font-mono font-semibold text-slate-600 shrink-0 mt-0.5">
                                        [{aufg.anforderungsbereich}]
                                      </span>
                                    )}
                                  </div>

                                  {aufg.schreiblinien > 0 && answerStyle === "karo" && (
                                    <div
                                      className={`${compactMode ? "mt-1.5" : "mt-2"} w-full border border-slate-300 rounded-md`}
                                      style={{
                                        height: `${aufg.schreiblinien * (compactMode ? 16 : 20)}px`,
                                        backgroundImage:
                                          "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
                                        backgroundSize: "18.9px 18.9px",
                                      }}
                                    />
                                  )}

                                  {aufg.schreiblinien > 0 && answerStyle === "linien" && (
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

                                  {(() => {
                                    const hereObjsB = insertedObjects.filter((o) => {
                                      if (o.sheet !== "B" || o.imageFloat) return false;
                                      const rawPos = typeof o.afterTask === "number" ? o.afterTask : 0;
                                      const clamped = Math.min(maxTB, Math.max(1, rawPos));
                                      return rawPos > 0 && clamped === aufg.nummer;
                                    });
                                    return hereObjsB.length > 0 ? (
                                      <div className="mt-3 space-y-3">
                                        {hereObjsB.map((obj, oIdx) =>
                                          renderSingleInsertedObject(obj, oIdx, hereObjsB.length)
                                        )}
                                      </div>
                                    ) : null;
                                  })()}
                                </div>
                              );
                            });
                          })()}
                        </div>
                        </div>
                      </div>
                    </>
                  )}
                  </>
                )}

                  {/* MUSTERLÖSUNG (EDITIERBAR) */}
                  {showSolutions && (
                    <>
                      <div className="no-print w-full max-w-[210mm] my-5 flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                        <div className="flex-1 border-t border-dashed border-slate-300" />
                        <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0B3A46] shadow-2xs">
                          ✂ Seitenumbruch · {worksheet.isGruppenarbeit ? "Tafelbild & Musterlösung" : "Musterlösung"} (Lehrerkopie)
                        </span>
                        <div className="flex-1 border-t border-dashed border-slate-300" />
                      </div>
                      <div
                        data-print-section="solutions"
                        className={`${printSolutions ? "print-page-break print:break-before-page" : "print:hidden"} w-full md:w-[210mm] md:shrink-0 mt-6 bg-white p-4 sm:py-[11mm] sm:px-[14mm] shadow-lg border border-slate-200 text-slate-900 print:shadow-none print:border-none ${fontClass}`}
                      >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 print:border-slate-300">
                        <div
                          className="flex items-center gap-2 font-bold text-sm"
                          style={{ color: theme.hex }}
                        >
                          <CheckSquare className="w-4 h-4 shrink-0" />
                          <span>
                            {worksheet.isGruppenarbeit
                              ? "Tafelbild-Vorlage & Musterlösung (Lehrerkopie)"
                              : "Erwartungshorizont & Musterlösung (Lehrerkopie)"}
                          </span>
                        </div>
                        <div className="no-print flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof window === "undefined") return;
                              document.body.setAttribute("data-print-only", "solutions");
                              const cleanup = () => {
                                document.body.removeAttribute("data-print-only");
                                window.removeEventListener("afterprint", cleanup);
                              };
                              window.addEventListener("afterprint", cleanup);
                              window.print();
                              setTimeout(cleanup, 1500);
                            }}
                            title="Nur die Musterlösung drucken (ohne Arbeitsblatt)"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Nur drucken
                          </button>
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={printSolutions}
                              onChange={(e) => setPrintSolutions(e.target.checked)}
                              className="accent-[#0F4C5C]"
                            />
                            Mitdrucken
                          </label>
                        </div>
                      </div>

                      {/* AUSGEFÜLLTES TAFELBILD FÜR GRUPPENARBEIT */}
                      {worksheet.isGruppenarbeit &&
                        worksheet.sicherung?.zeilenMusterloesung &&
                        worksheet.sicherung.zeilenMusterloesung.length > 0 && (
                          <div className="mb-5">
                            <p className="text-xs font-bold text-slate-800 mb-2">
                              Fertiges Tafelbild (direkt zum Anschreiben / Beamer):
                            </p>
                            <table className="w-full border-collapse border border-slate-300 text-xs">
                              <thead>
                                <tr className="bg-[#E8F2F4]/70">
                                  {(worksheet.sicherung.spalten?.length
                                    ? worksheet.sicherung.spalten
                                    : ["Gruppe & Teilthema", "Wichtigste Ergebnisse", "Beispiel / Fazit"]
                                  ).map((col, cIdx) => (
                                    <th
                                      key={cIdx}
                                      className="border border-slate-300 px-2.5 py-2 text-left font-bold text-slate-900"
                                    >
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {worksheet.sicherung.zeilenMusterloesung.map((row, rIdx) => (
                                  <tr key={rIdx} className="align-top break-inside-avoid">
                                    {[0, 1, 2].map((cIdx) => (
                                      <td
                                        key={cIdx}
                                        contentEditable
                                        suppressContentEditableWarning
                                        onBlur={(e) => {
                                          if (!worksheet.sicherung) return;
                                          const nextRows = worksheet.sicherung.zeilenMusterloesung.map(
                                            (r, i) =>
                                              i === rIdx
                                                ? [0, 1, 2].map((j) =>
                                                    j === cIdx ? e.currentTarget.innerText.trim() : r[j] || ""
                                                  )
                                                : r
                                          );
                                          setWorksheet({
                                            ...worksheet,
                                            sicherung: {
                                              ...worksheet.sicherung,
                                              zeilenMusterloesung: nextRows,
                                            },
                                          });
                                        }}
                                        className={`border border-slate-300 px-2.5 py-2 outline-none focus:bg-[#E8F2F4]/40 ${
                                          cIdx === 0 ? "font-bold text-slate-900 bg-slate-50/70" : "text-slate-800"
                                        }`}
                                      >
                                        {row[cIdx] || ""}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                      <div className="space-y-3 text-xs text-slate-700">
                        {worksheet.musterloesung.map((sol, sIdx) => (
                          <div key={sol.nummer} className="bg-[#E8F2F4]/40 p-3 rounded-lg">
                            <span className="font-bold text-slate-900">
                              {worksheet.isGruppenarbeit ? `Gruppe ${sol.nummer}: ` : `Aufgabe ${sol.nummer}: `}
                            </span>
                            <span
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) => {
                                const updatedSols = [...worksheet.musterloesung];
                                updatedSols[sIdx] = { ...sol, loesung: e.currentTarget.innerText };
                                setWorksheet({ ...worksheet, musterloesung: updatedSols });
                              }}
                              className="whitespace-pre-line outline-none focus:bg-white rounded px-1"
                            >
                              {sol.loesung}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                                      </>
                  )}

                  {/* UNTERRICHTS-EXTRAS: AUSSCHNEIDBARE TIPP-KARTEN & STUNDENVERLAUF */}
                  <LessonExtrasPanel
                    worksheetTitle={worksheet.titel}
                    sheetFach={sheetFach}
                    sheetKlasse={sheetKlasse}
                    accentHex={theme.hex}
                    tippKarten={worksheet.tippKarten || null}
                    printTippKarten={printTippKarten}
                    onTogglePrintTippKarten={setPrintTippKarten}
                    onUpdateTippKarten={(nextKarten) => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, tippKarten: nextKarten });
                    }}
                    onRemoveTippKarten={() => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, tippKarten: undefined });
                    }}
                    stundenverlauf={worksheet.stundenverlauf || null}
                    printStundenverlauf={printStundenverlauf}
                    onTogglePrintStundenverlauf={setPrintStundenverlauf}
                    onUpdateStundenverlauf={(nextVerlauf) => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, stundenverlauf: nextVerlauf });
                    }}
                    onRemoveStundenverlauf={() => {
                      pushUndoSnapshot();
                      setWorksheet({ ...worksheet, stundenverlauf: undefined });
                    }}
                  />
              </>
            )}
          </section>
        </main>
      )}

      {/* FLOATING TOAST BENACHRICHTIGUNG */}
      {savedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 inset-x-4 z-50 flex justify-center pointer-events-none no-print"
        >
          <div className="pointer-events-auto max-w-md flex items-center gap-2.5 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-2xl sm:rounded-full shadow-xl border border-slate-700/80">
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <span className="leading-snug">{savedNotice}</span>
            <button
              type="button"
              onClick={() => setSavedNotice(null)}
              aria-label="Hinweis schließen"
              className="text-slate-400 hover:text-white p-0.5 ml-0.5 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
