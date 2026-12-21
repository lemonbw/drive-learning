"use client";

import { useSearchParams } from "next/navigation";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { ExamResult } from "@/features/exam-session/ExamResult";
import { Card } from "@/shared/ui/Card";
import { LinkButton } from "@/shared/ui/Button";
import { Spinner } from "@/shared/ui/Spinner";

export function ExamResultPage() {
  const searchParams = useSearchParams();
  const attemptId = searchParams.get("attempt");
  const { state, hydrated } = useProgress();
  const questionsById = new Map(
    course.chapters.flatMap((chapter) => chapter.questions.map((question) => [question.id, question] as const)),
  );

  if (!hydrated || !state) return <Spinner label="Загрузка результата..." />;

  const attempt = attemptId ? state.examResults.find((item) => item.id === attemptId) : undefined;

  if (!attempt) {
    return (
      <div className="container-narrow">
        <Card>
          <h1>Результат не найден</h1>
          <p className="muted">
            Попробуйте открыть результат из списка экзаменов или пройти экзамен заново.
          </p>
          <div className="row">
            <LinkButton href="/exam">Начать экзамен</LinkButton>
            <LinkButton href="/statistics" variant="secondary">
              Статистика
            </LinkButton>
          </div>
        </Card>
      </div>
    );
  }

  if (!attempt.finishedAt) {
    return (
      <div className="container-narrow">
        <Card>
          <h1>Экзамен ещё не завершён</h1>
          <p className="muted">Результат будет доступен после завершения.</p>
          <LinkButton href="/exam">К экзамену</LinkButton>
        </Card>
      </div>
    );
  }

  return (
    <div className="container-narrow">
      <ExamResult attempt={attempt} questionsById={questionsById} />
    </div>
  );
}