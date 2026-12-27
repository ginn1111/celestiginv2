import { Suspense } from "react";
import { Quiz } from "@/components/Quiz";

export default function QuizPage() {
  return (
    <main className="flex flex-col gap-gutter-lg">
      <Suspense>
        <Quiz />
      </Suspense>
    </main>
  );
}
