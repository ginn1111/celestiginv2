import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SeasonResult } from "@/components/SeasonResult";

export default function SeasonPage() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <LanguageSwitch />
      <SeasonResult />
    </main>
  );
}
