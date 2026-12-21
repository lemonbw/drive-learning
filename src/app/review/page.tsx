"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useNow } from "@/shared/lib/useNow";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { rankDueQuestions } from "@/domain/spacing";
import type { Question } from "@/entities/models";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { Spinner } from "@/shared/ui/Spinner";
import { ReviewSession } from "@/features/review-session/ReviewSession";
import styles from "./review.module.css";

export default function ReviewPage() {
  const { state, hydrated } = useProgress();
  const [active, setActive] = useState(false);
  const now = useNow();

  const due = useMemo(() => {
    if (!state) return [];
    const byId = new Map(course.chapters.flatMap((chapter) => chapter.questions.map((question) => [question.id, question] as const)));
    const dueProgress = now > 0
      ? rankDueQuestions(Object.values(state.questionProgress), now, state.settings.reviewLimit)
      : [];
    return dueProgress
      .map((progress) => byId.get(progress.questionId))
      .filter((question): question is Question => Boolean(question));
  }, [now, state]);

  if (!hydrated || !state || now === 0) return <Spinner label="Загрузка повторения..." />;

  if (active && due.length > 0) {
    return <ReviewSession key={due.map((question) => question.id).join("|")} questions={due} onClose={() => setActive(false)} />;
  }

  return (
    <div className={styles.page}>
      <header>
        <Badge>Повторение</Badge>
        <h1>Вопросы к повторению</h1>
        <p className="muted">
          Сейчас к повторению: {due.length}. Лимит: {state.settings.reviewLimit} вопросов. Ошибочные ответы
          возвращаются к повторению примерно через 10 минут.
        </p>
      </header>

      {due.length === 0 ? (
        <Card>
          <h2>Нет вопросов к повторению</h2>
          <p className="muted">
            Все текущие интервалы в будущем. Можно пройти тест главы или изучить новый материал.
          </p>
          <div className="row">
            <LinkButton href="/catalog">Каталог</LinkButton>
            <LinkButton href="/exam" variant="secondary">
              Экзамен
            </LinkButton>
          </div>
        </Card>
      ) : (
        <>
          <Card>
            <h2>Что повторяется</h2>
            <ul className={styles.dueList}>
              {due.map((question) => (
                <li key={question.id}>
                  <span>
                    <strong>{question.prompt}</strong>
                    <span className="tiny muted"> {question.chapterId} · {question.category}</span>
                  </span>
                  <Badge>
                    {state.questionProgress[question.id]?.lapses ? `сбои: ${state.questionProgress[question.id]?.lapses}` : "повторение"}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="row">
              <Button onClick={() => setActive(true)}>Начать повторение</Button>
              <Link href="/settings" className={styles.link}>
                Изменить лимит
              </Link>
            </div>
          </Card>
          <Notice title="Как работает интервал">
            После верного ответа вопрос уходит на 1, 3, 7, 14, 30, 60, 90, 180 или 365 дней в зависимости от серии
            и уверенности. После ошибочного — примерно через 10 минут.
          </Notice>
        </>
      )}
    </div>
  );
}