import type { Metadata } from "next";
import { Instrument_Sans, Space_Grotesk, Space_Mono } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Self-hosted at build time by next/font; the browser never calls Google Fonts.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-space-grotesk",
  display: "swap",
});
const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-instrument-sans",
  display: "swap",
});
const spaceMono = Space_Mono({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Celestigin",
  description: "Outfit ideas for your personal color season",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${spaceGrotesk.variable} ${instrumentSans.variable} ${spaceMono.variable}`}
    >
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-gutter-lg px-page-margin py-gutter-lg">
          <SiteHeader />
          {children}
        </div>
      </body>
    </html>
  );
}
