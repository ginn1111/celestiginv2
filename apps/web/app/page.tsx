import { HealthPing } from "@/components/HealthPing";
import { HomeContent } from "@/components/HomeContent";
import { Typography } from "@/components/ui/Typography";

export default function Home() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <HealthPing />
      <Typography as="h1" variant="display">
        Celestigin
      </Typography>
      <HomeContent />
    </main>
  );
}
