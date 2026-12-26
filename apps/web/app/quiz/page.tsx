import { Suspense } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { Quiz } from "@/components/Quiz";

export default function QuizPage() {
  return (
    <main>
      <LanguageSwitch />
      <Suspense>
        <Quiz />
      </Suspense>
    </main>
  );
}
