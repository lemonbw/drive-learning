"use client";

import Link from "next/link";
import type { ExamAttempt } from "@/entities/progress";
import type { Question } from "@/entities/models";
import { examAccuracy } from "@/domain/exam";
import { Badge } from "@/shared/ui/Badge";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import styles from "./exam-result.module.css";

interface ExamResultProps {
  attempt: ExamAttempt;
  questionsById: Map<string, Question>;
}

function optionText(question: Question | undefined, ids: string[]): string {
  if (!question) return "Вопрос недоступен";
  return ids
    .map((id) => question.options.find((option) => option.id === id)?.text ?? id)
    .join("; ");
}

export function ExamResult({ attempt, questionsById }: ExamResultProps) {
  const accuracy = examAccuracy({ score: attempt.score, total: attempt.totalQuestions });
  const incorrect = attempt.answers.filter((answer) => !answer.correct);
  const durationSec = attempt.finishedAt
    ? Math.max(0, Math.round((new Date(attempt.finishedAt).getTime() - new Date(attempt.startedAt).getTime()) / 1000))
    : attempt.timeLimitSec;
  const duration = `${Math.floor(durationSec / 60)} мин ${durationSec % 60} сек`;

  function downloadResult() {
    const payload = {
      app: "drive-learning",
      type: "exam-result",
      exportedAt: new Date().toISOString(),
      attempt,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `exam-result-${attempt.id}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={styles.page}>
      <Card>
        <div className="spread">
          <div>
            <Badge>Результат экзамена</Badge>
            <h1>{attempt.passed ? "Экзамен сдан" : "Экзамен не сдан"}</h1>
          </div>
          <Badge tone={attempt.passed ? "success" : "danger"}>
            {attempt.score} из {attempt.totalQuestions}
          </Badge>
        </div>
        <p className={styles.score}>{accuracy}%</p>
        <ProgressBar value={attempt.score} max={attempt.totalQuestions} label="Результат экзамена" />
        <dl className={styles.meta}>
          <div>
            <dt>Правильных</dt>
            <dd>{attempt.score}</dd>
          </div>
          <div>
            <dt>Проходной</dt>
            <dd>32 из 40</dd>
          </div>
          <div>
            <dt>Ошибок</dt>
            <dd>{incorrect.length}</dd>
          </div>
          <div>
            <dt>Продолжительность</dt>
            <dd>{duration}</dd>
          </div>
        </dl>
        <p className="muted small">
          Начало: {new Date(attempt.startedAt).toLocaleString("ru-RU")}
          {attempt.finishedAt ? ` · завершение: ${new Date(attempt.finishedAt).toLocaleString("ru-RU")}` : ""}
        </p>
        <div className="row">
          <Button onClick={downloadResult}>Скачать результат</Button>
          <Link href="/exam">Начать новый экзамен</Link>
          <Link href="/statistics">Статистика</Link>
          <Link href="/mistakes">Мои ошибки</Link>
        </div>
      </Card>

      <Notice title="Как читать результат">
        Экзамен состоит из 40 вопросов, 40 минут и проходного балла 32. Объяснения показываются только после
        завершения. Тренировочные вопросы не являются официальными вариантами МВД.
      </Notice>

      <section className={styles.section}>
        <h2>Ошибки ({incorrect.length})</h2>
        {incorrect.length === 0 ? (
          <Card>
            <p>Все ответы верны. Отличный результат.</p>
          </Card>
        ) : (
          <div className={styles.list}>
            {incorrect.map((answer) => {
              const question = questionsById.get(answer.questionId);
              return (
                <Card key={answer.questionId} className={styles.item}>
                  <div className="spread">
                    <h3>{question?.prompt ?? answer.questionId}</h3>
                    <Badge tone="danger">Неверно</Badge>
                  </div>
                  {question && (
                    <>
                      <p className="muted small">
                        Ваш ответ: {optionText(question, answer.selectedOptionIds)}
                      </p>
                      <p className="muted small">
                        Правильный ответ: {optionText(question, question.correctOptionIds)}
                      </p>
                      <p className="small">{question.explanation}</p>
                      <Link href={`/study/${question.chapterId}`}>К материалу главы</Link>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2>Все ответы</h2>
        <details>
          <summary>Показать все {attempt.answers.length} ответов</summary>
          <div className={styles.list}>
            {attempt.answers.map((answer) => {
              const question = questionsById.get(answer.questionId);
              return (
                <Card key={answer.questionId} className={styles.item}>
                  <div className="spread">
                    <h3>{question?.prompt ?? answer.questionId}</h3>
                    <Badge tone={answer.correct ? "success" : "danger"}>
                      {answer.correct ? "Верно" : "Неверно"}
                    </Badge>
                  </div>
                  {question && (
                    <p className="muted small">Ваш ответ: {optionText(question, answer.selectedOptionIds)}</p>
                  )}
                </Card>
              );
            })}
          </div>
        </details>
      </section>
    </div>
  );
}