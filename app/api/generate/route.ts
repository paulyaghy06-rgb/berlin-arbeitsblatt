import { Type, Schema } from "@google/genai";
import { NextResponse } from "next/server";
import {
  checkRateLimit,
  getBillingSnapshot,
  getClientIp,
  recordUsageEvent,
} from "@/utils/serverBilling";
import {
  buildExamDidacticsInstruction,
  buildGradeDidacticsInstruction,
  buildSubjectDidacticsInstruction,
  isMathSubject,
} from "@/utils/didacticsEngine";
import {
  formatGeminiErrorWithStatus,
  generateJsonWithFallback,
  getGeminiApiKeys,
} from "@/utils/geminiModels";
import { SITE_CONFIG } from "@/data/siteConfig";

export const maxDuration = 60;

const taskItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    nummer: { type: Type.INTEGER },
    anforderungsbereich: { type: Type.STRING, description: "AFB I, AFB II oder AFB III" },
    typ: { type: Type.STRING, description: "Aufgabentyp" },
    punkte: { type: Type.INTEGER, description: "Erreichbare Punktzahl" },
    text: {
      type: Type.STRING,
      description:
        "Klar und schülergerecht formulierte Aufgabenstellung mit fettgedrucktem Operator (**Befrage**, **Ergänze**, **Überzeuge**, **Frage ab**, **Notiere**).",
    },
    schreiblinien: {
      type: Type.INTEGER,
      description: "Anzahl der Schreiblinien für die Schülerantwort (0 bei Multiple-Choice/Lückentext, sonst 2-6)",
    },
  },
  required: ["nummer", "anforderungsbereich", "typ", "punkte", "text", "schreiblinien"],
};

const worksheetSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    titel: { type: Type.STRING, description: "Prägnanter Titel des Arbeitsblatts" },
    untertitel: { type: Type.STRING, description: "Fach, Thema und Klassenstufe" },
    materialTyp: {
      type: Type.STRING,
      description: "Art des Einstiegsmaterials: none, text, infobox oder tabelle",
    },
    einstiegstext: {
      type: Type.STRING,
      description:
        "Bei text: Sachtext/Fallbeispiel. Bei infobox: kompakter Merksatz/Regelbox. Bei none: leerer String.",
    },
    tabelle: {
      type: Type.OBJECT,
      properties: {
        spalten: { type: Type.ARRAY, items: { type: Type.STRING } },
        zeilen: {
          type: Type.ARRAY,
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
    wortliste: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "4-6 Fachbegriffe kurz erklärt",
    },
    aufgaben: {
      type: Type.ARRAY,
      items: taskItemSchema,
    },
    musterloesung: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nummer: { type: Type.INTEGER },
          loesung: { type: Type.STRING },
        },
        required: ["nummer", "loesung"],
      },
    },
  },
  required: ["titel", "untertitel", "materialTyp", "einstiegstext", "aufgaben", "musterloesung"],
};

const partnerWorksheetSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    titel: { type: Type.STRING, description: "Gemeinsamer Titel des Partnerarbeit-Themas" },
    untertitel: { type: Type.STRING, description: "z. B. Partner A · Teil 1 / Rolle Pro / Quiz-Set A" },
    ablaufHinweis: {
      type: Type.STRING,
      description:
        "Kurze, konkrete Schritt-für-Schritt-Spielregel für beide Schüler (2-3 Sätze, z. B. Blatt verdecken, erst allein lesen, dann gegenseitig befragen).",
    },
    isPartnerarbeit: { type: Type.BOOLEAN },
    partnerModus: { type: Type.STRING },
    materialTyp: {
      type: Type.STRING,
      description: "Für Partner A: 'text', 'infobox' oder 'tabelle' (NIEMALS 'none' bei Partnerarbeit!)",
    },
    infoboxTitel: {
      type: Type.STRING,
      description: "Überschrift des Materials für Partner A (z. B. 'Geheimes Infoblatt A', 'Rollenkarte A: Pro', 'Deine Quizfragen für Partner B')",
    },
    einstiegstext: {
      type: Type.STRING,
      description:
        "Exklusives Material für Partner A (nur Infos zu Teil A / Pro-Argumente / Quizfragen inkl. Kontroll-Lösungen zum Abfragen von B).",
    },
    tabelle: {
      type: Type.OBJECT,
      properties: {
        spalten: { type: Type.ARRAY, items: { type: Type.STRING } },
        zeilen: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } },
      },
    },
    wortliste: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    aufgaben: {
      type: Type.ARRAY,
      description: "Aufgaben für Partner A (3-5 Aufgaben, die den Austausch mit Partner B erfordern)",
      items: taskItemSchema,
    },
    partnerB: {
      type: Type.OBJECT,
      description: "ZWINGENDES komplementäres Arbeitsblatt für Partner B (Seite 2).",
      properties: {
        untertitel: { type: Type.STRING, description: "z. B. Partner B · Teil 2 / Rolle Kontra / Quiz-Set B" },
        materialTyp: { type: Type.STRING, description: "'text', 'infobox' oder 'tabelle'" },
        infoboxTitel: {
          type: Type.STRING,
          description: "Überschrift des Materials für Partner B (z. B. 'Geheimes Infoblatt B', 'Rollenkarte B: Kontra', 'Deine Quizfragen für Partner A')",
        },
        einstiegstext: {
          type: Type.STRING,
          description:
            "Exklusives Material für Partner B – inhaltlich KOMPLEMENTÄR zu Partner A (andere Fakten / Kontra-Rolle / anderes Quiz-Set mit Kontroll-Lösungen).",
        },
        tabelle: {
          type: Type.OBJECT,
          properties: {
            spalten: { type: Type.ARRAY, items: { type: Type.STRING } },
            zeilen: { type: Type.ARRAY, items: { type: Type.ARRAY, items: { type: Type.STRING } } },
          },
        },
        wortliste: { type: Type.ARRAY, items: { type: Type.STRING } },
        aufgaben: {
          type: Type.ARRAY,
          description: "Aufgaben für Partner B (3-5 komplementäre Aufgaben)",
          items: taskItemSchema,
        },
      },
      required: ["untertitel", "materialTyp", "infoboxTitel", "einstiegstext", "aufgaben"],
    },
    musterloesung: {
      type: Type.ARRAY,
      description: "Erwartungshorizont für die Lehrkraft zu Blatt A und Blatt B",
      items: {
        type: Type.OBJECT,
        properties: {
          nummer: { type: Type.INTEGER },
          loesung: { type: Type.STRING, description: "Kennzeichne klar mit [Blatt A] und [Blatt B]" },
        },
        required: ["nummer", "loesung"],
      },
    },
  },
  required: [
    "titel",
    "untertitel",
    "ablaufHinweis",
    "materialTyp",
    "infoboxTitel",
    "einstiegstext",
    "aufgaben",
    "partnerB",
    "musterloesung",
  ],
};

const gruppenarbeitSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    titel: { type: Type.STRING, description: "Gemeinsamer Titel der Gruppenarbeit" },
    untertitel: { type: Type.STRING, description: "Fach, Thema, Klasse & Methode" },
    ablaufHinweis: {
      type: Type.STRING,
      description:
        "Kurze, klare Anleitung für den Ablauf (Erarbeitung in der Gruppe → Präsentation / Austausch → gemeinsames Tafelbild).",
    },
    isGruppenarbeit: { type: Type.BOOLEAN },
    gruppenModus: { type: Type.STRING },
    materialTyp: { type: Type.STRING },
    einstiegstext: { type: Type.STRING },
    aufgaben: {
      type: Type.ARRAY,
      description: "Kurzliste der Aufgaben von Gruppe 1 (Kompatibilitätsfeld)",
      items: taskItemSchema,
    },
    gruppen: {
      type: Type.ARRAY,
      description: "Genau N unterschiedliche Gruppenblätter (Gruppe 1 bis Gruppe N)",
      items: {
        type: Type.OBJECT,
        properties: {
          nummer: { type: Type.INTEGER },
          gruppenName: {
            type: Type.STRING,
            description: "z. B. 'Gruppe 1: Wirtschaftliche Folgen' oder 'Gruppe 1: Perspektive der Arbeiter'",
          },
          rolleOderAuftrag: {
            type: Type.STRING,
            description: "Kurzer Gruppenauftrag in 1–2 Sätzen in der Du-/Ihr-Form",
          },
          textTitel: {
            type: Type.STRING,
            description: "Prägnante Überschrift für den exklusiven Gruppentext",
          },
          materialText: {
            type: Type.STRING,
            description:
              "Exklusiver, inhaltlich substanzieller Sachtext / Quelle / Rollenkarte für diese Gruppe (ca. 110–160 Wörter, gut lesbar auf 1 DIN-A4-Seite)",
          },
          wortliste: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "2–4 schwierige Begriffe aus dem Gruppentext kurz erklärt",
          },
          aufgaben: {
            type: Type.ARRAY,
            description: "2–3 konkrete Leitfragen / Arbeitsaufträge zu diesem Gruppentext",
            items: taskItemSchema,
          },
          tafelStichpunkte: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "2–3 prägnante Stichpunkte, die diese Gruppe nachher an der Tafel / im Plenum beiträgt",
          },
        },
        required: [
          "nummer",
          "gruppenName",
          "rolleOderAuftrag",
          "textTitel",
          "materialText",
          "aufgaben",
          "tafelStichpunkte",
        ],
      },
    },
    sicherung: {
      type: Type.OBJECT,
      description: "Gemeinsame Sicherungstabelle für die ganze Klasse + ausgefülltes Tafelbild für die Lehrkraft",
      properties: {
        titel: { type: Type.STRING, description: "z. B. 'Gemeinsame Sicherung & Tafelbild'" },
        arbeitsauftrag: {
          type: Type.STRING,
          description: "Kurzer Arbeitsauftrag für das gemeinsame Ausfüllen während der Präsentationen / im Gruppenpuzzle",
        },
        spalten: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Exakt 3 Spaltenüberschriften, z. B. ['Gruppe & Teilthema', 'Zentrale Ergebnisse', 'Wichtiges Beispiel / Fazit']",
        },
        zeilenMusterloesung: {
          type: Type.ARRAY,
          description: "Exakt N Zeilen (eine je Gruppe) mit je 3 Zellen: [Gruppenname, Kernergebnisse für Tafelbild, Beispiel/Fazit]",
          items: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
      required: ["titel", "arbeitsauftrag", "spalten", "zeilenMusterloesung"],
    },
    musterloesung: {
      type: Type.ARRAY,
      description: "Lehrkraft-Lösungen zu den Fragen jeder Gruppe (nummer = Gruppennummer 1..N)",
      items: {
        type: Type.OBJECT,
        properties: {
          nummer: { type: Type.INTEGER },
          loesung: {
            type: Type.STRING,
            description: "Kompakte Musterlösung aller Aufgaben dieser Gruppe (z. B. 'Gruppe 1 – Aufg. 1: ... Aufg. 2: ...')",
          },
        },
        required: ["nummer", "loesung"],
      },
    },
  },
  required: [
    "titel",
    "untertitel",
    "ablaufHinweis",
    "materialTyp",
    "einstiegstext",
    "aufgaben",
    "gruppen",
    "sicherung",
    "musterloesung",
  ],
};

function buildLanguageLevelInstruction(sprachniveau?: string): string {
  const key = (sprachniveau || "standardsprache").toLowerCase();
  if (key === "leichte_sprache" || key === "sehr_einfach") {
    return [
      "OBERSTE SPRACHREGEL – STUFE 1: LEICHTE SPRACHE (LESELEVEL KLASSE 2–4 / STARKE FÖRDERUNG / DaZ):",
      "- WICHTIG: Das Fachthema bleibt inhaltlich auf dem Niveau der gewählten Klasse (z. B. Sekundarschule Klasse 8), ABER alle Texte, Sachtexte, Infoboxen und Aufgabenstellungen MÜSSEN konsequent in Leichter Sprache formuliert sein!",
      "- Schreibe NUR sehr kurze, einfache Hauptsätze (maximal 8–10 Wörter pro Satz). Immer genau EIN Gedanke pro Satz.",
      "- Absolut KEINE Schachtelsätze, KEINE Nebensatzketten, KEIN Passiv, KEIN Nominalstil, KEINE schwierigen Fremdwörter ohne direkte einfache Erklärung.",
      "- Kurze, klar gegliederte Absätze (max. 2–3 Sätze pro Absatz) und vertraute Alltagswörter.",
      "- Befülle die wortliste zwingend mit 4–6 sehr einfach erklärten Schlüsselwörtern.",
      "- Diese Sprachregel hat ABSOLUTEN VORRANG vor komplexen Textvorgaben der höheren Klassenstufe!",
    ].join("\n");
  }
  if (key === "einfache_sprache" || key === "einfach") {
    return [
      "SPRACHREGEL – STUFE 2: EINFACHE SPRACHE (DaZ- & FÖRDERFREUNDLICH):",
      "- Formuliere alle Sachtexte, Materialien und Aufgaben in klarer, gut zugänglicher Alltagssprache (kurze bis mittellange Sätze, max. 12–14 Wörter).",
      "- Vermeide Schachtelsätze, Passiv und komplizierten Nominalstil. Erkläre wichtige Fachwörter kurz und anschaulich.",
      "- Befülle die wortliste mit 4–6 kurz erklärten Schlüsselbegriffen.",
    ].join("\n");
  }
  if (key === "gehobene_sprache") {
    return [
      "SPRACHREGEL – STUFE 4: GEHOBENE SPRACHE (BILDUNGSSPRACHLICH ANSPRUCHSVOLL):",
      "- Verwende ein differenziertes, stilistisch gepflegtes Bildungsdeutsch mit präzisen Verben, klaren logischen Verknüpfungen und abwechslungsreichem Satzbau.",
      "- Formuliere Sachtexte und Aufgaben sprachlich anspruchsvoll und fördernd (ohne unverständlich verschachtelt zu werden).",
    ].join("\n");
  }
  if (key === "fachsprache") {
    return [
      "SPRACHREGEL – STUFE 5: FACHSPRACHE (FACHWISSENSCHAFTLICH / OBERSTUFEN- & ABITURNIVEAU):",
      "- Nutze konsequent präzise fachwissenschaftliche Terminologie, fachspezifische Konzepte und eine hohe analytische Informationsdichte.",
      "- Formuliere Sachtexte und Aufgabenstellungen fachsprachlich exakt auf Oberstufen-/Sek-II-Niveau (mit fachspezifischen Operatoren und klarer Begriffsschärfe).",
    ].join("\n");
  }
  return "";
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`gen:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: "Zu viele Generierungen in kurzer Zeit. Bitte warte kurz und versuche es erneut.",
          code: "RATE_LIMITED",
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const billing = await getBillingSnapshot(req);

    if (getGeminiApiKeys().length === 0) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY fehlt in den Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const {
      modus,
      regionLabel,
      lehrplanName,
      fach,
      schulform,
      klassenstufe,
      thema,
      freiesThema,
      eigenerText,
      fileData,
      niveau,
      sprachniveau = "altersgerecht",
      materialFormat = "text",
      aufgabentypen,
      anzahlAufgaben = 5,
      afbStufen,
      dauer,
      isExam,
      zusatzwuensche,
      partnerarbeit = false,
      partnerModus = "tandem",
      gruppenarbeit = false,
      gruppenAnzahl = 4,
      gruppenModus = "arbeitsteilig",
      isDifferentiationSet = false,
    } = body;

    // Größenlimit für Datei-Uploads (max ~10 MB Base64)
    if (fileData?.base64 && String(fileData.base64).length > 14_000_000) {
      return NextResponse.json(
        { error: "Die hochgeladene Datei ist zu groß (maximal ca. 10 MB)." },
        { status: 413 }
      );
    }

    // Pro-Features & monatliches Free-Limit serverseitig durchsetzen (wenn Billing aktiv)
    if (billing.billingLive && billing.plan !== "pro") {
      if (fileData?.base64) {
        return NextResponse.json(
          {
            error: `Der PDF- & Schulbuch-Scan-Upload ist Teil von LehrReich Pro (aktuell ${SITE_CONFIG.proPriceMonthly}/Monat).`,
            code: "PRO_REQUIRED",
            feature: "upload",
            authenticated: billing.authenticated,
          },
          { status: 402 }
        );
      }

      if (isDifferentiationSet) {
        return NextResponse.json(
          {
            error: `Differenzierungs-Sets sind Teil von LehrReich Pro (aktuell ${SITE_CONFIG.proPriceMonthly}/Monat).`,
            code: "PRO_REQUIRED",
            feature: "diff_set",
            authenticated: billing.authenticated,
          },
          { status: 402 }
        );
      }

      if (
        billing.usage.limit !== null &&
        billing.usage.used >= billing.usage.limit
      ) {
        return NextResponse.json(
          {
            error: billing.authenticated
              ? `Du hast deine ${billing.usage.limit} kostenlosen Arbeitsblätter für diesen Monat aufgebraucht. Upgrade auf LehrReich Pro für unbegrenzte Arbeitsblätter.`
              : `Du hast deine ${billing.usage.limit} kostenlosen Test-Arbeitsblätter erstellt. Melde dich kostenlos für bis zu 5 Blätter/Monat an oder starte direkt mit LehrReich Pro.`,
            code: "LIMIT_REACHED",
            authenticated: billing.authenticated,
            used: billing.usage.used,
            limit: billing.usage.limit,
          },
          { status: 402 }
        );
      }
    }

    const zielThema =
      (modus === "frei" && freiesThema ? freiesThema : thema) || `Kernthema ${fach} (${klassenstufe})`;

    const isMath = isMathSubject(fach || "");
    const languageLevelInstruction = buildLanguageLevelInstruction(sprachniveau);

    // ========================================================================
    // FALL A: PARTNERARBEIT (BLATT A & BLATT B)
    // ========================================================================
    if (partnerarbeit) {
      const pairTaskCount = Math.min(6, Math.max(3, Number(anzahlAufgaben) || 4));

      let methodeDetail = "";
      if (isMath && partnerModus !== "prokontra") {
        methodeDetail = `METHODE: MATHEMATIK-RECHEN-TANDEM (PARTNERKONTROLLE)
- Typisches Mathe-Tandembogen-Prinzip mit KONKRETEN RECHENAUFGABEN (keine reinen Laberfragen!):
- Blatt A (Partner A):
  - Setze materialTyp = "infobox", infoboxTitel = "Kontrolllösungen für Partner B (nicht zeigen!)".
  - einstiegstext enthält die exakten, doppelt geprüften Lösungen inkl. kurzem Rechenweg zu den Rechenaufgaben von Blatt B (nummeriert 1 bis ${pairTaskCount}, jeweils in einer eigenen Zeile).
  - aufgaben auf Blatt A (${pairTaskCount} konkrete Rechenaufgaben passend zu ${zielThema}, ${klassenstufe}):
    Jede Aufgabe ist eine echte Rechen-, Term-, Gleichungs- oder Sachaufgabe mit konkreten Zahlen (z. B. "**Berechne:** a) ... b) ..."). Setze schreiblinien: 3–4 für Rechenplatz.
- Blatt B (partnerB):
  - Setze partnerB.materialTyp = "infobox", partnerB.infoboxTitel = "Kontrolllösungen für Partner A (nicht zeigen!)".
  - partnerB.einstiegstext enthält die exakten, doppelt geprüften Lösungen inkl. kurzem Rechenweg zu den Rechenaufgaben von Blatt A (nummeriert 1 bis ${pairTaskCount}).
  - partnerB.aufgaben (${pairTaskCount} ANDERE, gleich schwere Rechenaufgaben mit anderen Zahlen zum selben Thema — NIEMALS dieselben Aufgaben kopieren!). Setze schreiblinien: 3–4.
- MATHE-NOTATION: Nutze saubere Unicode-Zeichen (·, :, −, ², ³, √, π, ≤, ≥, °, ≈, Brüche wie 3/4), NIEMALS rohen LaTeX-Code wie \\frac oder $...$!`;
      } else if (partnerModus === "prokontra") {
        methodeDetail = `METHODE: PRO & KONTRA DISKUSSION / ROLLENSPIEL
- Blatt A ist die **Rollenkarte A (Pro-Position)**:
  - Setze materialTyp = "infobox", infoboxTitel = "Rollenkarte A: Deine Position (Pro)".
  - Schreibe in einstiegstext eine konkrete Ausgangssituation/Rolle und 4 stichhaltige Pro-Argumente mit konkreten Beispielen (mit Zeilenumbrüchen).
  - Aufgaben auf Blatt A (${pairTaskCount} Aufgaben):
    1. Argumente aus deiner Rollenkarte gewichten und eigene Einstiegsrede formulieren.
    2. Fragen an Partner B (Kontra-Seite) vorbereiten, um dessen Position kritisch zu hinterfragen.
    3. Während der Debatte: Wichtigste Gegenargumente von Partner B notieren.
    4. Gemeinsam mit Partner B einen fairen Kompromiss formulieren und aufschreiben.
- Blatt B (partnerB) ist die **Rollenkarte B (Kontra-Position)**:
  - Setze partnerB.materialTyp = "infobox", partnerB.infoboxTitel = "Rollenkarte B: Deine Position (Kontra)".
  - Schreibe in partnerB.einstiegstext die Gegenrolle und 4 stichhaltige Kontra-Argumente/Risiken.
  - Aufgaben auf Blatt B (${pairTaskCount} Aufgaben): Spiegelbildliche Aufgaben (eigene Kontra-Argumente vorbereiten, kritische Fragen an Pro-Seite, Pro-Argumente von Partner A mitschreiben, gemeinsamen Kompromiss notieren).`;
      } else if (partnerModus === "quiz") {
        methodeDetail = `METHODE: GEGENSEITIGES QUIZ (ABFRAGE-TANDEM)
- Blatt A ist **Quiz-Set A (Partner A fragt Partner B ab)**:
  - Setze materialTyp = "infobox", infoboxTitel = "Deine Quizfragen für Partner B (nicht zeigen! Lösung in Klammern)".
  - Schreibe in einstiegstext 4 bis 5 abwechslungsreiche Quizfragen (Fakten-, Verständnis- und Transferfragen zum Thema) jeweils mit der richtigen Kontroll-Lösung direkt dahinter in Klammern, z. B.:
    "Frage 1: ... (Lösung: ...)" jeweils in einer eigenen Zeile (getrennt durch \n)
  - Aufgaben auf Blatt A (3-4 Aufgaben):
    1. **Bereite dich vor:** Lies deine Quizfragen still durch und überlege dir einen Tipp, falls Partner B nicht weiterweiß (schreiblinien: 0).
    2. **Frage Partner B ab:** Stelle deine Fragen nacheinander und kreuze an, wie viele Punkte B erreicht hat: Frage 1 ☐  |  Frage 2 ☐  |  Frage 3 ☐  |  Frage 4 ☐ (schreiblinien: 0).
    3. **Beantworte die Fragen von Partner B:** Notiere hier Stichpunkte zu den Fragen, die dir Partner B stellt (schreiblinien: 4).
    4. **Tauscht euch aus:** Welche Frage war am schwierigsten? Formuliert gemeinsam einen Merksatz (schreiblinien: 2).
- Blatt B (partnerB) ist **Quiz-Set B (Partner B fragt Partner A ab)**:
  - Setze partnerB.materialTyp = "infobox", partnerB.infoboxTitel = "Deine Quizfragen für Partner A (nicht zeigen! Lösung in Klammern)".
  - Schreibe in partnerB.einstiegstext 4 bis 5 ANDERE, inhaltlich neue Quizfragen zum Thema (ebenfalls jeweils mit "(Lösung: ...)" dahinter – KEINE doppelten Fragen zu Blatt A!).
  - Aufgaben auf Blatt B: Spiegelbildlich zu Blatt A (Fragen an Partner A stellen + Punkte abhaken, Antworten auf Fragen von Partner A notieren, gemeinsamen Merksatz formulieren).`;
      } else {
        methodeDetail = `METHODE: TANDEM / INFORMATIONSLÜCKE (INFO-GAP)
- Das Thema wird in TWO komplementäre Hälften (Aspekt/Fallbeispiel 1 vs. Aspekt/Fallbeispiel 2) aufgeteilt!
- Blatt A erhält **nur Informationsteil A**:
  - Setze materialTyp = "text" (oder "tabelle"), infoboxTitel = "Informationsteil A (nur für Partner A)".
  - einstiegstext erklärt ausführlich Teilbereich 1 (ca. 130-180 Wörter) – erwähnt aber NICHT die Details von Teilbereich 2!
  - Aufgaben auf Blatt A (${pairTaskCount} Aufgaben):
    - Aufgabe 1: Erschließe deinen eigenen Text A (Steckbrief / Kernaussagen für deinen Partner zusammenfassen).
    - Aufgabe 2 & 3: **Befrage Partner B** (ohne auf sein Blatt zu schauen!) nach den fehlenden Informationen aus Teilbereich 2 und trage sie hier ein (z. B. Lückentext oder Vergleichstabelle mit Lücken, die NUR mit Wissen aus Blatt B lösbar sind!).
    - Aufgabe 4: Vergleicht gemeinsam Teil A und Teil B und zieht ein Fazit.
- Blatt B (partnerB) erhält **nur Informationsteil B**:
  - Setze partnerB.materialTyp = "text", partnerB.infoboxTitel = "Informationsteil B (nur für Partner B)".
  - partnerB.einstiegstext erklärt ausführlich Teilbereich 2 (ca. 130-180 Wörter) – genau die Infos, die Partner A für seine Aufgaben 2 & 3 braucht!
  - Aufgaben auf Blatt B (${pairTaskCount} Aufgaben): Spiegelbildlich (zuerst eigenen Teil B erschließen, dann Partner A nach Teilbereich 1 befragen und Lücken ausfüllen, danach gemeinsames Fazit).`;
      }

      let partnerMaterialHint = "";
      if (modus === "frei") {
        if (fileData?.base64 && eigenerText?.trim()) {
          partnerMaterialHint = "MATERIALGRUNDLAGE: Nutze die angehängte Datei (" + fileData.name + ") UND den folgenden Quellentext als inhaltliche Basis für Blatt A und Blatt B:\n" + eigenerText;
        } else if (fileData?.base64) {
          partnerMaterialHint = "MATERIALGRUNDLAGE: Nutze die angehängte Datei (" + fileData.name + ") als primäre inhaltliche Basis und teile die Inhalte sinnvoll auf Blatt A und Blatt B auf.";
        } else if (eigenerText?.trim()) {
          partnerMaterialHint = "MATERIALGRUNDLAGE: Nutze folgenden Quellentext als inhaltliche Basis für Blatt A und Blatt B:\n" + eigenerText;
        }
      } else {
        partnerMaterialHint = "LEHRPLANBEZUG: Orientiere dich am Lehrplan " + lehrplanName + " (" + regionLabel + ") für " + zielThema + " in " + klassenstufe + ".";
      }

      const gradeProfilePartner = buildGradeDidacticsInstruction(klassenstufe || "Klasse 7", schulform || "");
      const subjectProfilePartner = buildSubjectDidacticsInstruction(fach || "", klassenstufe || "Klasse 7", isMath);

      const partnerPrompt = `Du bist ein erfahrener Didaktik-Experte für kooperatives Lernen.
Erstelle ein sofort einsetzbares, echtes 2-Seiten-Partnerarbeit-Set (Blatt A für Schüler A und Blatt B für Schüler B) als JSON.

RAHMENBEDINGUNGEN:
- Bundesland: ${regionLabel} (${lehrplanName})
- Fach: ${fach} | Schulform: ${schulform} | Klasse: ${klassenstufe}
- Thema: ${zielThema}
- Schwierigkeit: ${niveau}
${zusatzwuensche ? "- Besondere Vorgaben der Lehrkraft: " + zusatzwuensche : ""}

${gradeProfilePartner}

${subjectProfilePartner}

${partnerMaterialHint}

${methodeDetail}

${languageLevelInstruction}

ZWINGENDE REGELN:
1. Blatt A (Hauptfelder) und Blatt B (Objekt "partnerB") MÜSSEN unterschiedliche Materialien und komplementäre Aufgaben haben – niemals identische Texte kopieren!
2. Befülle das Feld "ablaufHinweis" mit einer klaren 2-Satz-Anweisung für die Schüler (z. B. "Deckt eure Blätter gegenseitig ab! Bearbeitet zuerst Schritt 1 allein und tauscht euch danach mündlich aus.").
3. Schreibe schülergerecht in der Du-Form für ${klassenstufe}, ohne Meta-Kommentare über Schüler im Fließtext (NICHT "Die Schülerinnen und Schüler untersuchen...", sondern direkt an den Schüler gerichtet!).
4. Setze Operatoren in doppelte Sternchen (**Operator**).`;

      const partnerParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        ...(fileData?.base64 && fileData?.mimeType
          ? [{ inlineData: { mimeType: fileData.mimeType, data: fileData.base64 } }]
          : []),
        { text: partnerPrompt },
      ];

      const { data: parsed } = await generateJsonWithFallback<Record<string, unknown>>({
        mode: "generate",
        parts: partnerParts,
        systemInstruction: [
          "Du erstellst kooperative Partnerarbeit-Arbeitsblätter (Blatt A und Blatt B) mit echter Informationslücke, Rollenverteilung oder gegenseitigem Quiz. Blatt A und Blatt B müssen zwingend beide vollständig befüllt und inhaltlich komplementär sein.",
          languageLevelInstruction,
        ]
          .filter(Boolean)
          .join("\n"),
        responseSchema: partnerWorksheetSchema,
        temperature: 0.4,
        maxOutputTokens: 8192,
        totalBudgetMs: 48_000,
      });

      parsed.isPartnerarbeit = true;
      parsed.partnerModus = partnerModus;
      const { setCookieHeader } = await recordUsageEvent(req, billing.userId, "generate");
      return NextResponse.json(parsed, {
        headers: { "Set-Cookie": setCookieHeader },
      });
    }

    // ========================================================================
    // FALL B: GRUPPENARBEIT (3–5 GRUPPENBLÄTTER + SICHERUNGSTABELLE & TAFELBILD)
    // ========================================================================
    if (gruppenarbeit) {
      const groupCount = Math.min(5, Math.max(3, Number(gruppenAnzahl) || 4));
      const groupTaskCount = Math.min(4, Math.max(2, Number(anzahlAufgaben) || 3));

      const gradeProfileGroup = buildGradeDidacticsInstruction(
        klassenstufe || "Klasse 7",
        schulform || ""
      );
      const subjectProfileGroup = buildSubjectDidacticsInstruction(
        fach || "",
        klassenstufe || "Klasse 7",
        isMath
      );

      let gruppenMethodeDetail = "";
      if (gruppenModus === "gruppenpuzzle") {
        gruppenMethodeDetail = `METHODE: GRUPPENPUZZLE (EXPERTEN- & STAMMGRUPPEN)
- Teile das Thema in EXAKT ${groupCount} klar abgegrenzte, gleichgewichtige Expertenthemen auf (Gruppe 1 bis Gruppe ${groupCount}).
- Jede Gruppe erhält ihr eigenes Expertenblatt (nummer 1 bis ${groupCount}):
  - gruppenName: z. B. "Expertengruppe 1: [Teilthema]"
  - rolleOderAuftrag: Erkläre in 1–2 Sätzen, dass diese Gruppe Expertin für ihr Teilthema wird und es anschließend den anderen in gemischten Stammgruppen verständlich erklärt.
  - materialText: Klarer, informativer Expertentext (ca. 110–150 Wörter) exklusiv zu diesem Teilthema.
  - aufgaben: EXAKT ${groupTaskCount} Aufgaben (Erschließung des Expertentexts + Vorbereitung einer kurzen Erklärung für die Stammgruppe).
  - tafelStichpunkte: 2–3 knackige Kernaussagen, die jeder Experte weitergeben muss.
- sicherung: Gestalte die Sicherungstabelle als "Stammgruppen-Laufzettel & Tafelbild" mit exakt 3 Spalten (z. B. ["Expertenthema", "Das erklären die Experten", "Wichtiges Beispiel / Merksatz"]) und zeilenMusterloesung mit exakt ${groupCount} ausgefüllten Zeilen.`;
      } else if (gruppenModus === "rollen") {
        gruppenMethodeDetail = `METHODE: PERSPEKTIVEN- & ROLLEN-DEBATTE
- Entwickle EXAKT ${groupCount} unterschiedliche, realistische Perspektiven bzw. Rollen zum Thema (z. B. Betroffene, Politik, Wirtschaft, Jugendliche, historische Akteure).
- Jede Gruppe erhält ihre eigene Rollenkarte (nummer 1 bis ${groupCount}):
  - gruppenName: z. B. "Gruppe 1: Perspektive der ..."
  - rolleOderAuftrag: Beschreibe kurz die Rolle und das Ziel für die anschließende Podiumsdiskussion / Auswertung.
  - materialText: Konkrete Rollen- und Argumentationsgrundlage mit Fakten, Interessen und Beispielen (ca. 110–150 Wörter).
  - aufgaben: EXAKT ${groupTaskCount} Aufgaben (Position herausarbeiten, Argumente gewichten, 1–2 Fragen an andere Gruppen vorbereiten).
  - tafelStichpunkte: 2–3 Kernargumente dieser Position für das gemeinsame Tafelbild.
- sicherung: Gemeinsame Übersichts- & Debattentabelle mit exakt 3 Spalten (z. B. ["Gruppe / Perspektive", "Zentrale Argumente", "Forderung / Fazit"]) und zeilenMusterloesung mit exakt ${groupCount} Zeilen.`;
      } else {
        gruppenMethodeDetail = `METHODE: ARBEITSTEILIGE GRUPPENARBEIT + GEMEINSAMES TAFELBILD
- Teile das Thema in EXAKT ${groupCount} sinnvolle, eigenständige Teilthemen auf (Gruppe 1 bis Gruppe ${groupCount}), die sich am Ende zu einem stimmigen Gesamtbild an der Tafel zusammenfügen!
- Jede Gruppe erhält ihr eigenes, sofort druckfertiges DIN-A4-Gruppenblatt (nummer 1 bis ${groupCount}):
  - gruppenName: z. B. "Gruppe 1: [Konkretes Teilthema]"
  - rolleOderAuftrag: Kurzer Arbeitsauftrag für die Gruppe (z. B. "Lest euren Text, beantwortet die Fragen und einigt euch auf 2–3 Stichpunkte für das Tafelbild.").
  - textTitel: Passende Überschrift für den Gruppentext.
  - materialText: Exklusiver, substanzieller Gruppentext / Quelle / Fallbeispiel (ca. 110–155 Wörter) – jede Gruppe hat EINEN ANDEREN Text!
  - aufgaben: EXAKT ${groupTaskCount} konkrete Leitfragen zu genau diesem Text (mit schreiblinien: 2–3).
  - tafelStichpunkte: 2–3 prägnante Stichpunkte, die die Lehrkraft nachher beim Zusammentragen direkt an die Tafel schreiben kann.
- sicherung: Erstelle eine gemeinsame Sicherungstabelle ("Gemeinsame Sicherung & Tafelbild") mit exakt 3 Spalten (z. B. ["Gruppe & Teilthema", "Wichtigste Ergebnisse", "Beispiel / Bedeutung"]) und zeilenMusterloesung mit EXAKT ${groupCount} fertig ausgefüllten Zeilen für die Lehrkraft!`;
      }

      let groupMaterialHint = "";
      if (modus === "frei") {
        if (fileData?.base64 && eigenerText?.trim()) {
          groupMaterialHint = `NUTZE DIE ANGEHÄNGTE DATEI (${fileData.name}) UND DEN QUELLENTEXT ALS GRUNDLAGE UND TEILE DIE INHALTE SINNVOLL AUF DIE ${groupCount} GRUPPEN AUF:\n${eigenerText}`;
        } else if (fileData?.base64) {
          groupMaterialHint = `NUTZE DIE ANGEHÄNGTE DATEI (${fileData.name}) ALS PRIMÄRE GRUNDLAGE UND TEILE DIE INHALTE SINNVOLL AUF DIE ${groupCount} GRUPPEN AUF.`;
        } else if (eigenerText?.trim()) {
          groupMaterialHint = `NUTZE FOLGENDEN QUELLENTEXT ALS GRUNDLAGE UND TEILE DIE INHALTE SINNVOLL AUF DIE ${groupCount} GRUPPEN AUF:\n${eigenerText}`;
        }
      }

      const groupPrompt = [
        "Du bist ein erfahrener Fachlehrer und Didaktik-Experte für kooperatives Lernen.",
        `Erstelle ein sofort druckfertiges Gruppenarbeit-Set mit EXAKT ${groupCount} unterschiedlichen Gruppenblättern (jeweils 1 DIN-A4-Seite) plus einer gemeinsamen Sicherungstabelle & ausgefülltem Tafelbild als JSON.`,
        "",
        "RAHMENBEDINGUNGEN:",
        `- Bundesland: ${regionLabel} (${lehrplanName})`,
        `- Fach: ${fach} | Schulform: ${schulform} | Klasse: ${klassenstufe}`,
        `- Thema: ${zielThema} | Schwierigkeit: ${niveau}`,
        `- Exakte Anzahl Gruppen: ${groupCount} | Aufgaben je Gruppe: ${groupTaskCount}`,
        zusatzwuensche ? `- Besondere Vorgaben der Lehrkraft: ${zusatzwuensche}` : "",
        "",
        gradeProfileGroup,
        subjectProfileGroup,
        languageLevelInstruction,
        groupMaterialHint,
        gruppenMethodeDetail,
        "",
        "ZWINGENDE REGELN:",
        `1. Erstelle EXAKT ${groupCount} Einträge im Array "gruppen" (nummer 1 bis ${groupCount}) – JEDE Gruppe bekommt einen inhaltlich eigenen Text und eigene Fragen!`,
        `2. Befülle "sicherung.zeilenMusterloesung" mit EXAKT ${groupCount} Zeilen (jeweils exakt 3 Zellen passend zu "sicherung.spalten").`,
        `3. Befülle "musterloesung" mit EXAKT ${groupCount} Einträgen (nummer 1 bis ${groupCount}) mit den knappen Lösungen zu den Aufgaben der jeweiligen Gruppe.`,
        "4. Setze materialTyp = 'none', einstiegstext = '' und kopiere die Aufgaben von Gruppe 1 zusätzlich ins Top-Level-Feld 'aufgaben' (Kompatibilitätsfeld).",
        "5. Setze Operatoren in doppelte Sternchen (**Operator**).",
      ]
        .filter(Boolean)
        .join("\n");

      const groupParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        ...(fileData?.base64 && fileData?.mimeType
          ? [{ inlineData: { mimeType: fileData.mimeType, data: fileData.base64 } }]
          : []),
        { text: groupPrompt },
      ];

      const { data: parsed } = await generateJsonWithFallback<Record<string, unknown>>({
        mode: "generate",
        parts: groupParts,
        systemInstruction: [
          `Du erstellst sofort druckfertige Gruppenarbeit-Sets mit exakt ${groupCount} eigenständigen Gruppenblättern, gemeinsamer Sicherungstabelle und fertigem Tafelbild.`,
          languageLevelInstruction,
        ]
          .filter(Boolean)
          .join("\n"),
        responseSchema: gruppenarbeitSchema,
        temperature: 0.4,
        maxOutputTokens: 8192,
        totalBudgetMs: 52_000,
      });

      parsed.isGruppenarbeit = true;
      parsed.gruppenModus = gruppenModus;
      parsed.materialTyp = "none";
      parsed.einstiegstext = "";
      if (Array.isArray(parsed.gruppen)) {
        parsed.gruppen = parsed.gruppen.map((g: Record<string, unknown>, gIdx: number) => ({
          ...g,
          nummer: gIdx + 1,
          aufgaben: Array.isArray(g.aufgaben)
            ? g.aufgaben.map((a: Record<string, unknown>, aIdx: number) => ({
                ...a,
                nummer: aIdx + 1,
              }))
            : [],
        }));
      }

      const { setCookieHeader } = await recordUsageEvent(req, billing.userId, "generate");
      return NextResponse.json(parsed, {
        headers: { "Set-Cookie": setCookieHeader },
      });
    }

    // ========================================================================
    // FALL C: REGULÄRES EINZELARBEITSBLATT / KLASSENARBEIT
    // ========================================================================
    const targetCount = Math.min(50, Math.max(1, Number(anzahlAufgaben) || 5));
    const selectedAfb: string[] =
      Array.isArray(afbStufen) && afbStufen.length > 0
        ? afbStufen
        : ["AFB I", "AFB II", "AFB III"];
    const rawSelectedTypes: string[] =
      Array.isArray(aufgabentypen) && aufgabentypen.length > 0
        ? aufgabentypen
        : isMath
        ? ["Rechenaufgaben & Termübungen"]
        : ["Offene Verständnis- & Analysefragen"];

    const isOnlyMC =
      rawSelectedTypes.length === 1 &&
      rawSelectedTypes[0].toLowerCase().includes("multiple-choice");
    const isOnlyCloze =
      rawSelectedTypes.length === 1 &&
      rawSelectedTypes[0].toLowerCase().includes("lückentext");
    const wantsCalcTasks =
      isMath ||
      rawSelectedTypes.some((t) =>
        /rechen|term|gleichung|sachaufgabe|formel/i.test(t)
      );

    const strictTypeInstruction = isOnlyMC
      ? "ZWINGENDE VORGABE (HÖCHSTE PRIORITÄT): Der Nutzer hat AUSSCHLIESSLICH Multiple-Choice ausgewählt! JEDE EINZELNE der " +
        targetCount +
        " Aufgaben im Array aufgaben MUSS eine reine Multiple-Choice-Ankreuzaufgabe sein (" +
        (isMath
          ? "konkrete Rechenaufgabe mit Zahlen/Termen gefolgt von 4 konkreten Ergebnis-Optionen jeweils in einer eigenen Zeile beginnend mit □"
          : "Fragestellung gefolgt von 3–4 Antwortoptionen jeweils in einer eigenen Zeile beginnend mit □") +
        "). Setze bei ALLEN Aufgaben schreiblinien: 0."
      : isOnlyCloze
      ? "ZWINGENDE VORGABE (HÖCHSTE PRIORITÄT): Der Nutzer hat AUSSCHLIESSLICH Lückentext mit Wortbank ausgewählt! JEDE EINZELNE der " +
        targetCount +
        " Aufgaben MUSS ein Lückentext mit Unterstrichen (______) und Wortbank sein! Setze bei ALLEN Aufgaben schreiblinien: 0."
      : "ZWINGENDE VORGABE: Erstelle exakt " +
        targetCount +
        " Aufgaben und verwende AUSSCHLIESSLICH folgende Aufgabentypen: " +
        rawSelectedTypes.join(", ") +
        ". Setze schreiblinien: 0 bei Multiple-Choice und Lückentext.";

    const gradeDidacticsInstruction = buildGradeDidacticsInstruction(
      klassenstufe || "Klasse 7",
      schulform || ""
    );
    const subjectDidacticsInstruction = buildSubjectDidacticsInstruction(
      fach || "",
      klassenstufe || "Klasse 7",
      wantsCalcTasks
    );
    const examDidacticsInstruction = buildExamDidacticsInstruction(
      Boolean(isExam),
      targetCount
    );

    const difficultyInstruction =
      "UNABHÄNGIGKEIT VON SCHWIERIGKEIT & AFB: Die gewählte Niveaustufe (" +
      niveau +
      ") bestimmt Sprachkomplexität, Vorwissen und Denktiefe – unabhängig von den gewählten AFB-Stufen.";
    const afbInstruction =
      "ANFORDERUNGSBEREICHE: Verwende AUSSCHLIESSLICH: " + selectedAfb.join(", ") + ".";
    const clarityInstruction =
      "VERSTÄNDLICHKEITSREGEL: Formuliere alle Aufgabenstellungen kurz, klar und altersgerecht für " +
      klassenstufe +
      " (" +
      schulform +
      ")." +
      (wantsCalcTasks
        ? " Konzentriere dich auf klare Rechenaufträge mit eindeutigen Zahlenwerten."
        : " Maximal 1–2 kurze Sätze pro Aufgabenstellung!");
    const compactHint =
      targetCount >= 15
        ? "KOMPAKT-MODUS (" + targetCount + " Aufgaben): Halte Aufgaben und Lösungen prägnant (1–2 Zeilen)."
        : "";

    let formatInstruction = "";
    if (materialFormat === "none") {
      formatInstruction =
        "WICHTIG ZUM EINSTIEG: Setze materialTyp = none, einstiegstext = leerer String und infoboxTitel = leerer String. Erstelle KEINEN einleitenden Fließtext, KEINEN Merkkasten, KEINE Infobox und KEINE Tabelle – starte direkt mit Aufgabe 1!";
    } else if (materialFormat === "infobox") {
      formatInstruction = isMath
        ? "WICHTIG ZUM EINSTIEG: Setze materialTyp = infobox. Schreibe eine kompakte Regel- & Formelbox (wichtigste Rechenregel/Formel + genau 1 schrittweise vorgerechnetes Beispiel mit sauberen Unicode-Zeichen)."
        : "WICHTIG ZUM EINSTIEG: Setze materialTyp = infobox. Schreibe eine kompakte Merksatz- & Regelbox (max. 4-6 Bulletpoints).";
    } else if (materialFormat === "schaubild") {
      formatInstruction =
        'WICHTIG ZUM EINSTIEG: Setze materialTyp = "schaubild" und befülle "schaubildSvg" mit einem vollständigen Inline-SVG (<svg viewBox="0 0 600 240" width="600" height="240" xmlns="http://www.w3.org/2000/svg">...</svg>).';
    } else if (materialFormat === "tabelle") {
      formatInstruction = isMath
        ? "WICHTIG ZUM EINSTIEG: Setze materialTyp = tabelle und befülle tabelle mit einer mathematischen Wertetabelle, Zuordnungstabelle oder Datentabelle (3-4 Spalten, 4-6 Zeilen), auf die sich die Rechenaufgaben direkt beziehen."
        : "WICHTIG ZUM EINSTIEG: Setze materialTyp = tabelle und befülle tabelle (3-4 Spalten, 4-6 Zeilen).";
    } else {
      formatInstruction = "WICHTIG ZUM EINSTIEG: Setze materialTyp = text und verfasse einen altersgerechten, inhaltlich substanziellen Informationstext passend zum Altersstufen- und Fachprofil.";
    }

    let materialAnweisung = "";
    if (modus === "frei") {
      if (fileData?.base64 && eigenerText?.trim()) {
        materialAnweisung = "NUTZE DIE ANGEHÄNGTE DATEI (" + fileData.name + ") UND DEN QUELLENTEXT:\n" + eigenerText;
      } else if (fileData?.base64) {
        materialAnweisung = "NUTZE DIE ANGEHÄNGTE DATEI (" + fileData.name + ") ALS PRIMÄRE GRUNDLAGE.";
      } else if (eigenerText?.trim()) {
        materialAnweisung = "NUTZE FOLGENDEN QUELLENTEXT ALS GRUNDLAGE:\n" + eigenerText;
      } else {
        materialAnweisung = "Erstelle fachlich präzise Inhalte zum Thema " + zielThema + ".";
      }
    } else {
      materialAnweisung = "Orientiere dich am Lehrplan " + lehrplanName + " (" + regionLabel + ") für " + zielThema + " in " + klassenstufe + ".";
    }

    const promptText = [
      "Du bist ein erfahrener Fachlehrer und Didaktik-Experte.",
      "Erstelle ein sofort druckfertiges, fachlich herausragendes " + (isExam ? "Klassenarbeits- / Testblatt" : "Arbeitsblatt") + " mit EXAKT " + targetCount + " Aufgaben als JSON.",
      "",
      strictTypeInstruction,
      gradeDidacticsInstruction,
      subjectDidacticsInstruction,
      examDidacticsInstruction,
      difficultyInstruction,
      languageLevelInstruction,
      afbInstruction,
      clarityInstruction,
      compactHint,
      "",
      "SPRACHREGEL: Schreibe Aufgabenstellungen UND Antwortoptionen konsequent in derselben Sprache (bei modernen Fremdsprachen ab Klasse 5 gemäß Fachprofil in der Zielsprache).",
      "",
      "RAHMENBEDINGUNGEN:",
      "- Bundesland: " + regionLabel + " (" + lehrplanName + ")",
      "- Fach: " + fach + " | Schulform: " + schulform + " | Klasse: " + klassenstufe,
      "- Thema: " + zielThema + " | Niveau: " + niveau,
      sprachniveau && sprachniveau !== "standardsprache" && sprachniveau !== "altersgerecht"
        ? "- Sprachniveau: " +
          (sprachniveau === "leichte_sprache" || sprachniveau === "sehr_einfach"
            ? "1 · Leichte Sprache (Leselevel Klasse 2–4, kurze Hauptsätze)"
            : sprachniveau === "einfache_sprache" || sprachniveau === "einfach"
            ? "2 · Einfache Sprache (DaZ- & förderfreundlich)"
            : sprachniveau === "gehobene_sprache"
            ? "4 · Gehobene Sprache"
            : "5 · Fachsprache")
        : "",
      "- Exakte Anzahl Aufgaben: " + targetCount + (dauer ? " (Richtwert: " + dauer + ")" : ""),
      "- Erlaubte AFB-Stufen: " + selectedAfb.join(", "),
      "- Ausschließlich erlaubte Aufgabentypen: " + rawSelectedTypes.join(", "),
      zusatzwuensche ? "- Besondere Vorgaben: " + zusatzwuensche : "",
      "",
      formatInstruction,
      materialAnweisung,
      "",
      "QUALITÄTSREGELN:",
      "1. Generiere exakt " + targetCount + " fortlaufend nummerierte Aufgaben (1 bis " + targetCount + ") und " + targetCount + " Lösungen.",
      "2. Setze Operatoren in doppelte Sternchen (**Operator**).",
    ].filter(Boolean).join("\n");

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (fileData?.base64 && fileData?.mimeType) {
      parts.push({ inlineData: { mimeType: fileData.mimeType, data: fileData.base64 } });
    }
    parts.push({ text: promptText });

    const { data: parsed } = await generateJsonWithFallback<Record<string, unknown>>({
      mode: "generate",
      parts,
      systemInstruction: [
        strictTypeInstruction,
        gradeDidacticsInstruction,
        subjectDidacticsInstruction,
        examDidacticsInstruction,
        languageLevelInstruction,
        afbInstruction,
        clarityInstruction,
      ]
        .filter(Boolean)
        .join("\n"),
      responseSchema: worksheetSchema,
      temperature: isMathSubject(fach || "") ? 0.25 : 0.35,
      maxOutputTokens: 8192,
      totalBudgetMs: 48_000,
    });

    if (materialFormat === "none" && !partnerarbeit) {
      parsed.materialTyp = "none";
      parsed.einstiegstext = "";
      parsed.infoboxTitel = "";
      delete parsed.tabelle;
    }

    if (Array.isArray(parsed.aufgaben)) {
      parsed.aufgaben = parsed.aufgaben.map((a: Record<string, unknown>, idx: number) => {
        const typLower = String(a.typ || "").toLowerCase();
        const isNoLines =
          isOnlyMC ||
          isOnlyCloze ||
          typLower.includes("multiple") ||
          typLower.includes("lückentext");
        return {
          ...a,
          nummer: idx + 1,
          ...(isNoLines ? { schreiblinien: 0 } : {}),
        };
      });
    }
    const { setCookieHeader } = await recordUsageEvent(req, billing.userId, "generate");
    return NextResponse.json(parsed, {
      headers: { "Set-Cookie": setCookieHeader },
    });
  } catch (error) {
    const { message, status, retryable } = formatGeminiErrorWithStatus(
      error,
      "Fehler bei der Generierung"
    );
    return NextResponse.json({ error: message, retryable }, { status });
  }
}
