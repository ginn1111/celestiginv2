import { LanguageSwitch } from "@/components/LanguageSwitch";
import { SelfieCheck } from "@/components/SelfieCheck";

export default function SelfiePage() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <LanguageSwitch />
      <SelfieCheck />
    </main>
  );
}
