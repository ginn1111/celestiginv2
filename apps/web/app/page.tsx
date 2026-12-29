import { HealthPing } from "@/components/HealthPing";
import { HomeContent } from "@/components/HomeContent";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <HealthPing />
      <HomeContent />
    </main>
  );
}
