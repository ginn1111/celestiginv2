import { HealthPing } from "@/components/HealthPing";
import { HomeContent } from "@/components/HomeContent";
import { LanguageSwitch } from "@/components/LanguageSwitch";

export default function Home() {
  return (
    <main>
      <HealthPing />
      <LanguageSwitch />
      <h1>Celestigin</h1>
      <HomeContent />
    </main>
  );
}
