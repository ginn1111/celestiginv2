import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Settings } from "@/components/Settings";

export default function SettingsPage() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <LanguageSwitch />
      <Settings />
    </main>
  );
}
