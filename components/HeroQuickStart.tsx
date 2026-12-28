"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const QUICK_EXAMPLES = [
  "Bruchrechnung Kl. 6",
  "Weimarer Republik",
  "Simple Past vs. Present Perfect",
  "Fotosynthese",
];

export default function HeroQuickStart() {
  const router = useRouter();
  const [topic, setTopic] = useState("");

  const openWithTopic = (value: string) => {
    const clean = value.trim();
    if (clean) {
      router.push(`/app?thema=${encodeURIComponent(clean)}`);
    } else {
      router.push("/app");
    }
  };

  return (
    <div className="mt-8 max-w-3xl mx-auto">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          openWithTopic(topic);
        }}
        className="max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-2xl bg-white border border-[#D8D3C8] shadow-[0_12px_30px_-18px_rgba(20,26,29,0.22)] focus-within:border-[#0F4C5C] focus-within:ring-2 focus-within:ring-[#0F4C5C]/15 transition"
      >
        <input
          type="text"
          data-hero-topic-input="true"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Was steht nächste Stunde an? (z. B. Bruchrechnung Kl. 6)"
          className="flex-1 min-w-0 bg-transparent px-4 py-2.5 text-sm sm:text-[15px] text-[#141A1D] placeholder:text-[#8A9499] focus:outline-none"
        />
        <button
          type="submit"
          data-hero-start-btn="true"
          className="shrink-0 bg-[#0F4C5C] hover:bg-[#0B3A46] text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Im Studio starten</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* BEISPIEL-CHIPS + DEMO-DIREKTLINK */}
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 text-xs">
        <span className="text-[#788388] mr-1">Beliebt:</span>
        {QUICK_EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => openWithTopic(ex)}
            className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white border border-[#E5E0D5] hover:border-[#0F4C5C]/40 text-[#556066] hover:text-[#0F4C5C] font-medium transition cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#6B757A]">
        <Link
          href="/app?demo=1"
          data-hero-demo-link="true"
          className="font-semibold text-[#0F4C5C] hover:underline underline-offset-4"
        >
          Oder fertiges Beispielblatt direkt im Editor testen →
        </Link>
        <span className="hidden sm:inline text-[#D5CFC2]">·</span>
        <span>Kostenlos ohne Kreditkarte</span>
        <span className="hidden sm:inline text-[#D5CFC2]">·</span>
        <span>DSGVO-konform (Frankfurt)</span>
      </div>
    </div>
  );
}
