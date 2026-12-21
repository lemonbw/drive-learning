"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { getMistakeQuestions } from "@/domain/progress";
import type { Question } from "@/entities/models";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { LinkButton } from "@/shared/ui/Button";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./mistakes.module.css";

export default function MistakesPage() {
  const { state, hydrated } = useProgress();

  const data = useMemo(() => {
    if (!state) return null;
    const questionsById = new Map(
      course.chapters.flatMap((chapter) => chapter.questions.map((question) => [question.id, question] as const)),
    );
    const ids = getMistakeQuestions(state, 100);
    return ids
      .map((id) => {
        const question = questionsById.get(id);
        const answers = state.answerHistory
          .filter((answer) => answer.questionId === id && !answer.correct)
          .sort((a, b) => b.answeredAt.localeCompare(a.answeredAt));
        const latest = answers[0];
        if (!question || !latest) return null;
        return { question, latest };
      })
      .filter((row): row is { question: Question; latest: (typeof state.answerHistory)[number] } => Boolean(row));
  }, [state]);

  if (!hydrated || !state) return <Spinner label="Загрузка ошибок..." />;
  if (!data) return <Spinner label="Загрузка ошибок..." />;

  return (
    <div className={styles.page}>
      <header>
        <Badge>Мои ошибки</Badge>
        <h1>Вопросы, на которые вы ошиблись</h1>
        <p className="muted">
          Список уникальных вопросов с последним неверным ответом. Ответы хранятся локально; повторение доступно на
          странице повторения, когда вопрос вернётся к интервалу.
        </p>
      </header>

      {data.length === 0 ? (
        <Card>
          <h2>Пока нет ошибок</h2>
          <p className="muted">Пройдите тест или ответьте на вопросы — здесь появятся задания для повторения.</p>
          <div className="row">
            <LinkButton href="/catalog">Каталог</LinkButton>
            <LinkButton href="/exam" variant="secondary">
              Экзамен
            </LinkButton>
          </div>
        </Card>
      ) : (
        <>
          <Notice title={`Вопросов: ${data.length}`}>
            Это не полная история: список ограничен 100 самыми ранними уникальными ошибками из последних 3000
            записей. Для полного разбора используйте статистику.
          </Notice>
          <div className={styles.list}>
            {data.map(({ question, latest }) => {
              const selectedText = question.options
                .filter((option) => latest.selectedOptionIds.includes(option.id))
                .map((option) => option.text)
                .join("; ");
              const correctText = question.options
                .filter((option) => question.correctOptionIds.includes(option.id))
                .map((option) => option.text)
                .join("; ");
              return (
                <Card key={question.id} className={styles.item}>
                  <div className="spread">
                    <div>
                      <div className="row small">
                        <Badge tone="accent">{question.category}</Badge>
                        <Badge>{question.chapterId}</Badge>
                      </div>
                      <h3>{question.prompt}</h3>
                    </div>
                    <Badge tone="danger">Неверно</Badge>
                  </div>
                  <p className="small">
                    Ваш ответ: {selectedText || "—"}
                  </p>
                  <p className="small">
                    Правильный ответ: {correctText}
                  </p>
                  <p className="muted small">{question.explanation}</p>
                  <div className="row">
                    <Link href={`/study/${question.chapterId}`}>Материал</Link>
                    <Link href={`/test/${question.chapterId}`}>Тест главы</Link>
                    <Link href="/review">Повторение</Link>
                  </div>
                  <p className="tiny muted">Последний неверный ответ: {new Date(latest.answeredAt).toLocaleString("ru-RU")}</p>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}