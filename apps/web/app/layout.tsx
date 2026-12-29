import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Serif_Display } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Self-hosted at build time by next/font; the browser never calls Google Fonts.
const notoSerifDisplay = Noto_Serif_Display({
  subsets: ["latin", "latin-ext", "vietnamese"],
  style: ["normal", "italic"],
  variable: "--font-noto-serif-display",
  display: "swap",
});
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "lumigin",
  description: "Outfit ideas for your personal color season",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${notoSerifDisplay.variable} ${beVietnamPro.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-page-margin py-gutter-lg md:px-gutter-xl md:py-section">
          {children}
        </div>
      </body>
    </html>
  );
}
