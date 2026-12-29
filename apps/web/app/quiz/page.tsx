import { Suspense } from "react";
import { Quiz } from "@/components/Quiz";

export default function QuizPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-gutter-lg">
      <Suspense>
        <Quiz />
      </Suspense>
    </main>
  );
}
