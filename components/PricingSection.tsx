"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "../data/siteConfig";

export default function PricingSection() {
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");

  return (
    <section id="preise" className="py-20 sm:py-24 px-6 bg-[#F7F5F0] scroll-mt-16">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0F4C5C] mb-3">
              Transparente Tarife
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141A1D] leading-tight">
              Kostenlos starten. Jederzeit flexibel bleiben.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#556066]">
              Probiere das Studio im Basis-Tarif unverbindlich aus oder wechsle zu Lehrkraft Pro,
              monatlich kündbar oder als günstiges Schuljahres-Abo für die Steuer.
            </p>
          </div>

          {/* MONATLICH / JÄHRLICH UMSCHALTER */}
          <div
            data-pricing-interval-toggle="true"
            className="inline-flex items-center self-start md:self-auto rounded-xl bg-[#EFECE4] border border-[#E5E0D5] p-1 text-xs font-semibold shrink-0"
          >
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                interval === "monthly"
                  ? "bg-white text-[#141A1D] shadow-2xs"
                  : "text-[#556066] hover:text-[#141A1D]"
              }`}
            >
              Monatlich
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`px-3.5 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                interval === "yearly"
                  ? "bg-white text-[#141A1D] shadow-2xs"
                  : "text-[#556066] hover:text-[#141A1D]"
              }`}
            >
              <span>Jährlich</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#FBF3E2] text-[#8A5B10] border border-[#EAD6A6]">
                {SITE_CONFIG.proYearlySavingsBadge}
              </span>
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 items-stretch">
          {/* BASIS */}
          <div className="bg-white rounded-2xl border border-[#E5E0D5] p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#141A1D]">Basis</span>
                <span className="text-[11px] font-medium bg-[#F7F5F0] text-[#556066] border border-[#E5E0D5] px-2.5 py-0.5 rounded-full">
                  Kostenlos
                </span>
              </div>
              <div className="flex items-baseline gap-1 my-3">
                <span className="text-3xl font-bold tracking-[-0.03em] text-[#141A1D]">0 €</span>
                <span className="text-xs text-[#788388]">/ Monat</span>
              </div>
              <p className="text-xs text-[#556066] mb-6 leading-relaxed">
                Zum Ausprobieren und für gelegentliche Arbeitsblätter.
              </p>
              <ul className="space-y-2.5 text-[13px] text-[#2C3539]">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#788388] shrink-0 mt-0.5" />
                  <span>Bis zu 5 Arbeitsblätter / Monat (2 ohne Login)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#788388] shrink-0 mt-0.5" />
                  <span>Alle 16 Bundesländer, Fächer & Schulformen</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#788388] shrink-0 mt-0.5" />
                  <span>Partner- & Gruppenarbeit sowie Mathe-Modus</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#788388] shrink-0 mt-0.5" />
                  <span>Live-Bearbeitung, Tabellen, Figuren & PDF-Druck</span>
                </li>
              </ul>
            </div>
            <div className="mt-7 pt-5 border-t border-[#EFECE4]">
              <Link
                href="/app"
                className="block w-full text-center py-2.5 rounded-xl bg-[#F7F5F0] hover:bg-[#EFECE4] text-[#141A1D] border border-[#D8D3C8] text-xs font-semibold transition"
              >
                Kostenlos starten
              </Link>
            </div>
          </div>

          {/* LEHRKRAFT PRO */}
          <div className="bg-white rounded-2xl border-2 border-[#0F4C5C] p-7 shadow-[0_18px_40px_-24px_rgba(15,76,92,0.35)] flex flex-col justify-between relative">
            <div className="absolute -top-3 right-6 bg-[#FBF3E2] text-[#8A5B10] border border-[#EAD6A6] text-[11px] font-semibold px-3 py-0.5 rounded-full">
              Beliebteste Wahl
            </div>
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-[#0F4C5C]">Lehrkraft Pro</span>
                <span className="text-[10.5px] font-semibold bg-[#E8F2F4] text-[#0F4C5C] px-2 py-0.5 rounded-full">
                  {interval === "yearly"
                    ? SITE_CONFIG.proYearlySavingsBadge
                    : SITE_CONFIG.proDiscountBadge}
                </span>
              </div>
              <div className="flex items-baseline gap-2 my-3 flex-wrap">
                <span className="text-base font-medium text-[#9AA3A8] line-through">
                  {interval === "yearly" ? SITE_CONFIG.proPriceMonthly : SITE_CONFIG.proPriceRegular}
                </span>
                <span className="text-3xl font-bold tracking-[-0.03em] text-[#141A1D]">
                  {interval === "yearly"
                    ? SITE_CONFIG.proPriceYearlyMonthlyEq
                    : SITE_CONFIG.proPriceMonthly}
                </span>
                <span className="text-xs text-[#788388]">/ Monat</span>
              </div>
              <p className="text-[11px] text-[#788388] -mt-1.5 mb-5">
                {interval === "yearly"
                  ? `${SITE_CONFIG.proPriceYearly} einmal jährlich · ideal für die Steuer · ${SITE_CONFIG.vatNoticeShort}`
                  : `${SITE_CONFIG.vatNoticeShort} · monatlich kündbar`}
              </p>
              <p className="text-xs text-[#556066] mb-6 leading-relaxed">
                Der volle Umfang für deine wöchentliche Unterrichtsvorbereitung.
              </p>
              <ul className="space-y-2.5 text-[13px] text-[#141A1D]">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Unbegrenzte Arbeitsblätter & Klassenarbeiten</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Tipp-Karten & Stundenverläufe (45 / 60 / 90 Min.)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Bearbeitbarer Word-Export (.docx) inkl. Tabellen & Bilder</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Schulbuch-Foto- & PDF-Upload als Vorlage</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Unbegrenzter Feinschliff & Cloud-Bibliothek</span>
                </li>
              </ul>
            </div>
            <div className="mt-7 pt-5 border-t border-[#EFECE4] space-y-2">
              <Link
                href={`/app?upgrade=pro&interval=${interval}`}
                className="block w-full text-center py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-xs font-semibold transition"
              >
                {interval === "yearly"
                  ? `Jahres-Abo starten (${SITE_CONFIG.proPriceYearly}/Jahr)`
                  : `Monats-Abo starten (${SITE_CONFIG.proPriceMonthly}/Monat)`}
              </Link>
              <p className="text-[10.5px] text-center text-[#788388]">
                Mit 1 Klick kündbar · Gutscheincodes direkt im Studio einlösbar
              </p>
            </div>
          </div>

          {/* SCHULE & FACHSCHAFT */}
          <div className="bg-white rounded-2xl border border-[#E5E0D5] p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-[#141A1D]">Schule & Fachschaft</span>
                <span className="text-[11px] font-medium bg-[#E8F2F4] text-[#0F4C5C] px-2.5 py-0.5 rounded-full">
                  {SITE_CONFIG.schoolMinSeats}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 my-3">
                <span className="text-3xl font-bold tracking-[-0.03em] text-[#141A1D]">
                  {SITE_CONFIG.schoolPriceLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#788388] -mt-1.5 mb-5">
                Staffelpreise · bequem auf Rechnung
              </p>
              <p className="text-xs text-[#556066] mb-6 leading-relaxed">
                Für Fachschaften und Kollegien ab 10 Lehrkräften über das Schulbudget.
              </p>
              <ul className="space-y-2.5 text-[13px] text-[#2C3539]">
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Flexible Lizenzen für 10+ Lehrkräfte</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Alle Pro-Funktionen für das gesamte Team</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Kauf auf Rechnung für Schulen & Schulträger</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>Persönlicher Ansprechpartner & Onboarding</span>
                </li>
              </ul>
            </div>
            <div className="mt-7 pt-5 border-t border-[#EFECE4]">
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
                  `Schullizenz Anfrage (10+ Lehrkräfte) – ${SITE_CONFIG.brandName}`
                )}`}
                className="block w-full text-center py-2.5 rounded-xl bg-white hover:bg-[#FAF9F6] text-[#141A1D] border border-[#D8D3C8] text-xs font-semibold transition"
              >
                Angebot anfragen
              </a>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-[#6B757A] mt-8 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#0F4C5C] shrink-0" />
          <span>{SITE_CONFIG.vatNoticeLong}</span>
        </p>
      </div>
    </section>
  );
}
