import type { components } from "@/lib/api/schema";
import type { MessageKey } from "@/lib/i18n/messages";

export type QuizAnswers = components["schemas"]["QuizAnswers"];
export type QuizQuestionId = keyof QuizAnswers;

type QuizQuestion<K extends QuizQuestionId> = {
  id: K;
  question: MessageKey;
  options: { value: QuizAnswers[K]; label: MessageKey }[];
};

// Question wording only. The API owns the answer ids and all scoring; the types
// come from the generated client, so a changed answer id fails the build.
export const QUIZ_QUESTIONS: {
  [K in QuizQuestionId]: QuizQuestion<K>;
}[QuizQuestionId][] = [
  {
    id: "vein",
    question: "quiz.vein.question",
    options: [
      { value: "blue_purple", label: "quiz.vein.blue_purple" },
      { value: "green", label: "quiz.vein.green" },
      { value: "mixed", label: "quiz.vein.mixed" },
    ],
  },
  {
    id: "jewelry",
    question: "quiz.jewelry.question",
    options: [
      { value: "silver", label: "quiz.jewelry.silver" },
      { value: "gold", label: "quiz.jewelry.gold" },
      { value: "both", label: "quiz.jewelry.both" },
    ],
  },
  {
    id: "sun",
    question: "quiz.sun.question",
    options: [
      { value: "burns", label: "quiz.sun.burns" },
      { value: "burns_then_tans", label: "quiz.sun.burns_then_tans" },
      { value: "tans", label: "quiz.sun.tans" },
    ],
  },
  {
    id: "depth",
    question: "quiz.depth.question",
    options: [
      { value: "light", label: "quiz.depth.light" },
      { value: "medium", label: "quiz.depth.medium" },
      { value: "dark", label: "quiz.depth.dark" },
    ],
  },
  {
    id: "contrast",
    question: "quiz.contrast.question",
    options: [
      { value: "low", label: "quiz.contrast.low" },
      { value: "medium", label: "quiz.contrast.medium" },
      { value: "high", label: "quiz.contrast.high" },
    ],
  },
];
