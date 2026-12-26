import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Celestigin",
  description: "Outfit ideas for your personal color season",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
