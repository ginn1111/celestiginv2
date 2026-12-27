import { Suspense } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Quiz } from "@/components/Quiz";

export default function QuizPage() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <LanguageSwitch />
      <Suspense>
        <Quiz />
      </Suspense>
    </main>
  );
}
