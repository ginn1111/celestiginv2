import { Instrument_Sans, Space_Grotesk, Space_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { Preview } from "./Preview";
import "./archive.css";

const heading = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  weight: "500",
  variable: "--archive-heading",
});
const copy = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--archive-copy",
});
const code = Space_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--archive-code",
});

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div
      className={`archive ${heading.variable} ${copy.variable} ${code.variable}`}
    >
      <Preview />
    </div>
  );
}
