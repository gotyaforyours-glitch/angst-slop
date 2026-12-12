import type { Metadata } from "next";
import {
  Courier_Prime,
  EB_Garamond,
  Space_Grotesk,
  Special_Elite,
} from "next/font/google";
import "./globals.css";
import "./paper-book.css";
import { siteOrigin } from "@/lib/metadata";

const displayFont = EB_Garamond({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display-loaded",
});

const uiFont = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-ui-loaded",
});

const monoFont = Courier_Prime({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-mono-loaded",
});

// Inked old-typewriter face for titles and headings (public theme).
const headFont = Special_Elite({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-head-loaded",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "sorecandy - Melancholic light novel archive",
    template: "%s - sorecandy",
  },
  description:
    "pen against paper. words on the screen. digital footprints of a wandering mind. a home for melancholic light novels, fractured romance, and stories that taste like salt air, old wounds, and sweetness sharp enough to hurt.",
  applicationName: "sorecandy",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontVariables = `${uiFont.variable} ${displayFont.variable} ${monoFont.variable} ${headFont.variable}`;

  return (
    <html lang="en" className={fontVariables}>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
