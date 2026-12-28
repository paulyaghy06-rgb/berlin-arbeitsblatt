import Link from "next/link";
import LandingPreview from "../components/LandingPreview";
import HeroQuickStart from "../components/HeroQuickStart";
import PricingSection from "../components/PricingSection";
import { SITE_CONFIG } from "../data/siteConfig";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#141A1D] flex flex-col">
      {/* NAVBAR – KLAR, RUHIG, 4 LOGISCHE KATEGORIEN */}
      <header className="sticky top-0 z-30 bg-[#F7F5F0]/90 backdrop-blur-md border-b border-[#E5E0D5]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/logo.svg"
              alt={`${SITE_CONFIG.brandName} Logo`}
              className="w-8 h-8 object-contain"
            />
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className="font-bold text-lg tracking-[-0.025em] text-[#141A1D]">
                Lehr<span className="text-[#0F4C5C]">Reich</span>
              </span>
              <span className="text-[11px] font-medium tracking-wide text-[#788388]">
                Studio
              </span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[13.5px] font-medium text-[#556066]">
            <a href="#ablauf" className="hover:text-[#141A1D] transition">
              Ablauf
            </a>
            <a href="#beispiel" className="hover:text-[#141A1D] transition">
              Beispiel
            </a>
            <a href="#preise" className="hover:text-[#141A1D] transition">
              Preise
            </a>
            <a href="#ueber-uns" className="hover:text-[#141A1D] transition">
              Über uns
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/app"
              className="bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-[13.5px] font-semibold px-4 py-2 rounded-xl transition shadow-2xs flex items-center gap-1.5"
            >
              <span>Studio öffnen</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO – PURISTISCH, RUHIG, DIREKTER EINSTIEG */}
      <section className="pt-16 sm:pt-22 pb-20 sm:pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0F4C5C] mb-5">
            Für Lehrkräfte · Klasse 1 bis 13 · Alle 16 Bundesländer
          </p>

          <h1 className="text-4xl sm:text-5xl md:text-[60px] font-bold tracking-[-0.035em] text-[#141A1D] leading-[1.06] max-w-3xl mx-auto">
            Unterrichtsmaterial, das sofort druckfertig ist.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#556066] max-w-2xl mx-auto leading-relaxed font-normal">
            Erstelle Arbeitsblätter, Klassenarbeiten, Partner- und Gruppenarbeiten in unter einer
            Minute. Direkt auf dem DIN-A4-Blatt bearbeitbar, sauber als PDF gedruckt oder in Word
            weiterverarbeitet.
          </p>

          {/* DIREKT-EINSTIEG: THEMA EINTIPPEN & LOSLEGEN */}
          <HeroQuickStart />
        </div>

        {/* INTERAKTIVE DIN-A4 STUDIO-VORSCHAU */}
        <div className="mt-14 sm:mt-16">
          <LandingPreview />
        </div>
      </section>

      {/* ABLAUF IN 3 KLAREN SCHRITTEN */}
      <section
        id="ablauf"
        className="py-20 sm:py-24 px-6 bg-white border-y border-[#E5E0D5] scroll-mt-16"
      >
        <div className="max-w-5xl mx-auto">
          <div className="max-w-xl mb-14">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C68B2C] mb-3">
              So funktioniert es
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141A1D] leading-tight">
              In drei klaren Schritten vom Thema zum fertigen Blatt.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Format & Thema wählen",
                desc: "Wähle Arbeitsblatt, Klassenarbeit, Partnerarbeit oder Gruppenarbeit. Starte direkt aus dem Lehrplan deines Bundeslands oder lade einen eigenen Text, ein PDF oder ein Schulbuchfoto hoch.",
              },
              {
                step: "02",
                title: "Direkt im DIN-A4-Blatt anpassen",
                desc: "Jeder Text ist live editierbar. Füge mit einem Klick Tabellen, Bilder, QR-Codes oder Figuren ein, passe Schreiblinien an und bringe das Blatt sauber auf eine Seite.",
              },
              {
                step: "03",
                title: "Drucken oder in Word öffnen",
                desc: "Exportiere druckfertig ohne Browser-Fußzeilen als PDF oder als sauber formatierte Word-Datei (.docx). Musterlösung, Tipp-Karten und Stundenverlauf entstehen auf Wunsch direkt dazu.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between p-7 rounded-2xl bg-[#FAF9F6] border border-[#E5E0D5]"
              >
                <div>
                  <span className="inline-block font-mono text-xs font-semibold text-[#0F4C5C] bg-[#E8F2F4] px-2.5 py-1 rounded-md mb-5">
                    {item.step}
                  </span>
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-[#141A1D]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#556066] leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* RUHIGE FUNKTIONS-ÜBERSICHT (OHNE ICON-SPAM) */}
          <div className="mt-16 pt-14 border-t border-[#E5E0D5]">
            <div className="grid md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0F4C5C] mb-2">
                  Für den Schulalltag gebaut
                </p>
                <h3 className="text-2xl font-bold tracking-[-0.025em] text-[#141A1D] leading-snug">
                  Weniger Formatieren, mehr Zeit für deine Klasse.
                </h3>
              </div>

              <div className="md:col-span-8 grid sm:grid-cols-2 gap-x-10 gap-y-8">
                {[
                  {
                    title: "Partner- & Gruppenarbeit komplett",
                    desc: "Blatt A & B oder 3 bis 5 eigenständige Gruppenblätter samt gemeinsamem Sicherungsblatt und Tafelbild auf sauber getrennten Druckseiten.",
                  },
                  {
                    title: "Mathe-Rechenmodus & Grundschule",
                    desc: "Echte Rechenaufgaben, Gleichungen, Karopapier, Rechenmauern, Zahlenstrahlen, Silbenschrift und Lineatur für Klasse 1 bis 2.",
                  },
                  {
                    title: "Klassenarbeiten mit Notenspiegel",
                    desc: "Automatische Punktverteilung pro Aufgabe, live anpassbarer Bewertungsschlüssel (Noten 1 bis 6) und fertiger Erwartungshorizont.",
                  },
                  {
                    title: "Passend für alle 16 Bundesländer",
                    desc: "Schulformen, G8/G9, Jahrgangsstufen (Klasse 1 bis 13) und fachliche Operatoren (AFB I bis III) greifen automatisch ineinander.",
                  },
                ].map((feat) => (
                  <div key={feat.title} className="border-t border-[#E5E0D5] pt-4">
                    <h4 className="text-[15px] font-bold text-[#141A1D] tracking-[-0.015em]">
                      {feat.title}
                    </h4>
                    <p className="mt-1.5 text-sm text-[#556066] leading-relaxed">{feat.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PREISE MIT MONATLICH / JÄHRLICH UMSCHALTER */}
      <PricingSection />

      {/* ÜBER UNS */}
      <section
        id="ueber-uns"
        className="py-20 sm:py-24 px-6 bg-white border-t border-[#E5E0D5] scroll-mt-16"
      >
        <div className="max-w-5xl mx-auto">
          <div className="max-w-xl mb-12">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C68B2C] mb-3">
              Wer dahintersteckt
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141A1D] leading-tight">
              Entstanden aus Unterrichtspraxis und Technik.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#556066] leading-relaxed">
              Hinter {SITE_CONFIG.brandName} steht keine anonyme Agentur, sondern ein kleines Team
              mit einem klaren Ziel: ruhige Werkzeuge, die echten Druck aus dem Schulalltag nehmen.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E5E0D5] bg-[#FAF9F6] p-7 flex flex-col justify-between">
              <p className="text-[15px] text-[#141A1D] leading-relaxed">
                „Im Alltag bleibt oft viel zu wenig Zeit, um jedes Blatt von Grund auf neu zu
                bauen. Mir war wichtig, dass man spürbar Zeit spart, die Qualität aber trotzdem
                stimmt und die Aufgaben wirklich auf die eigenen Inhalte und die Klasse
                zugeschnitten sind.“
              </p>
              <div className="mt-6 pt-4 border-t border-[#E5E0D5] flex items-center gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-[#0F4C5C] text-white font-semibold text-sm flex items-center justify-center shrink-0"
                >
                  Z
                </div>
                <div>
                  <p className="text-sm font-bold text-[#141A1D]">Zoe</p>
                  <p className="text-xs text-[#6B757A]">
                    Angehende Lehrkraft (Deutsch & Geschichte, Master)
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E0D5] bg-[#FAF9F6] p-7 flex flex-col justify-between">
              <p className="text-[15px] text-[#141A1D] leading-relaxed">
                „Mir geht es um ein Werkzeug, dem man blind vertrauen kann. Alles bleibt bewusst
                klar und schnell, es werden keinerlei Schülerdaten benötigt und unsere Server
                laufen DSGVO-konform in der EU.“
              </p>
              <div className="mt-6 pt-4 border-t border-[#E5E0D5] flex items-center gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-[#141A1D] text-white font-semibold text-sm flex items-center justify-center shrink-0"
                >
                  P
                </div>
                <div>
                  <p className="text-sm font-bold text-[#141A1D]">Paul</p>
                  <p className="text-xs text-[#6B757A]">
                    Masterstudent Management & Technology · TUM & HEC Paris
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* KOMPAKTES FAQ */}
          <div id="faq" className="mt-16 pt-14 border-t border-[#E5E0D5] scroll-mt-20">
            <h3 className="text-2xl font-bold tracking-[-0.025em] text-[#141A1D] mb-8">
              Häufige Fragen
            </h3>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                {
                  q: "Kann ich Lehrkraft Pro monatlich kündigen?",
                  a: "Ja, jederzeit mit einem Klick im Kundenportal im Studio oder direkt über den Kündigungslink im Footer, ohne Mindestlaufzeit.",
                },
                {
                  q: "Bekomme ich eine Rechnung für die Steuererklärung?",
                  a: "Ja. Nach jeder Zahlung erhältst du automatisch eine ordnungsgemäße Rechnung, die du als Arbeitsmittel absetzen kannst.",
                },
                {
                  q: "Wie sieht es mit Datenschutz & Schülerdaten aus?",
                  a: "Du gibst niemals Namen oder Daten von Schülerinnen und Schülern ein. Kontodaten und gespeicherte Blätter liegen DSGVO-konform in Frankfurt.",
                },
                {
                  q: "Kann ich fertige Blätter in Word nachbearbeiten?",
                  a: "Ja. Neben der direkten Live-Bearbeitung im Studio exportiert Lehrkraft Pro deine Blätter als sauber formatierte .docx-Datei inkl. Tabellen, Bildern und Notenspiegel.",
                },
              ].map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E5E0D5] p-5 bg-[#FAF9F6]"
                >
                  <h4 className="font-semibold text-sm text-[#141A1D]">{item.q}</h4>
                  <p className="text-xs text-[#556066] mt-2 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-[#E5E0D5] py-8 px-6 text-xs text-[#6B757A] bg-[#F7F5F0]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <span>© 2026 {SITE_CONFIG.brandName} · Alle Rechte vorbehalten</span>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/impressum" className="hover:text-[#141A1D] transition">
              Impressum
            </Link>
            <Link href="/datenschutz" className="hover:text-[#141A1D] transition">
              Datenschutz
            </Link>
            <Link href="/agb" className="hover:text-[#141A1D] transition">
              AGB
            </Link>
            <Link href="/widerruf" className="hover:text-[#141A1D] transition">
              Widerruf
            </Link>
            <Link
              href="/kuendigen"
              className="font-semibold text-[#141A1D] hover:text-[#0F4C5C] transition"
            >
              Verträge hier kündigen
            </Link>
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              className="hover:text-[#141A1D] transition"
            >
              Kontakt
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
