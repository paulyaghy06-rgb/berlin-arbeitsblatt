import type { Metadata } from "next";
import { Geist, Geist_Mono, Andika, Nunito, Lora, Patrick_Hand } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const andika = Andika({
  variable: "--font-andika",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-lora",
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const patrickHand = Patrick_Hand({
  variable: "--font-patrick-hand",
  weight: ["400"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.lehrreich-studio.de"),
  title: "LehrReich Studio – Druckfertige Arbeitsblätter für Schulen",
  description:
    "Druckfertige Arbeitsblätter, Klassenarbeiten, Mathe-Rechenaufgaben & Partnerarbeit-Sets in 60 Sekunden – für alle 16 Bundesländer (Klasse 1–13) mit Word-Export.",
  openGraph: {
    title: "LehrReich Studio – Druckfertige Arbeitsblätter in 60 Sekunden",
    description:
      "Arbeitsblätter, Klassenarbeiten, Tipp-Karten & Stundenverläufe für alle 16 Bundesländer (Klasse 1–13). DSGVO-konform mit Word-Export.",
    url: "https://www.lehrreich-studio.de",
    siteName: "LehrReich Studio",
    locale: "de_DE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LehrReich Studio – Druckfertige Arbeitsblätter in 60 Sekunden",
    description:
      "Arbeitsblätter, Klassenarbeiten, Tipp-Karten & Stundenverläufe für alle 16 Bundesländer (Klasse 1–13).",
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=3", type: "image/svg+xml" },
      { url: "/icon.png?v=3", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/icon.svg?v=3",
    apple: [{ url: "/icon.png?v=3", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${andika.variable} ${nunito.variable} ${lora.variable} ${patrickHand.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
