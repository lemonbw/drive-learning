"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { useNow } from "@/shared/lib/useNow";
import {
  calculateCourseProgress,
  calculateQuestionStats,
  getWeakChapters,
} from "@/domain/progress";
import { examAccuracy } from "@/domain/exam";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./statistics.module.css";

export default function StatisticsPage() {
  const { state, hydrated } = useProgress();
  const now = useNow();

  const data = useMemo(() => {
    if (!state) return null;
    const summary = calculateCourseProgress(course, state);
    const stats = calculateQuestionStats(state, course);
    const weak = getWeakChapters(course, state);
    const questionsById = new Map(
      course.chapters.flatMap((chapter) => chapter.questions.map((question) => [question.id, question] as const)),
    );
    const chapterRows = course.chapters.map((chapter) => {
      const chapterQuestionIds = new Set(chapter.questions.map((question) => question.id));
      const progress = Object.values(state.questionProgress).filter(
        (item) => item.chapterId === chapter.id && chapterQuestionIds.has(item.questionId),
      );
      const answered = progress.filter((item) => item.answerCount > 0);
      const correct = answered.reduce((sum, item) => sum + item.correctCount, 0);
      const attempts = answered.reduce((sum, item) => sum + item.answerCount, 0);
      return {
        chapter,
        answered: answered.length,
        correct,
        total: chapter.questions.length,
        accuracy: attempts > 0 ? Math.round((correct / attempts) * 100) : 0,
        lapses: progress.reduce((sum, item) => sum + item.lapses, 0),
        chapterProgress: summary.chapters.find((item) => item.chapter.id === chapter.id),
      };
    });
    const weakQuestions = Object.values(state.questionProgress)
      .filter((item) => item.answerCount > 0)
      .sort((a, b) => a.mastery - b.mastery || b.lapses - a.lapses)
      .slice(0, 10)
      .map((item) => ({ item, question: questionsById.get(item.questionId) }))
      .filter((row): row is { item: (typeof state.questionProgress)[string]; question: NonNullable<ReturnType<typeof questionsById.get>> } => Boolean(row.question));
    const exams = state.examResults
      .filter((attempt) => Boolean(attempt.finishedAt))
      .sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!));

    return { summary, stats, weak, chapterRows, weakQuestions, exams, dueReview: summary.dueReview };
  }, [state, now]);

  if (!hydrated || !state || !data) return <Spinner label="Загрузка статистики..." />;

  return (
    <div className={styles.page}>
      <header>
        <Badge>Статистика</Badge>
        <h1>Ваш прогресс</h1>
        <p className="muted">
          Все данные хранятся локально в IndexedDB. Список ответов ограничен 3000 записями; хронология может
          сжиматься, но прогресс по вопросам сохраняется.
        </p>
        <p className="muted small">
          Прогресс главы складывается поровну из изучения материала и достижения проходного балла в тесте.
        </p>
      </header>

      <section className={styles.grid}>
        <Card>
          <h2>Прогресс курса</h2>
          <ProgressBar value={Math.round((data.summary.completedChapters / data.summary.totalChapters) * 100)} max={100} label="Завершённые главы" />
          <dl className={styles.stats}>
            <div>
              <dt>Главы завершено</dt>
              <dd>
                {data.summary.completedChapters}/{data.summary.totalChapters}
              </dd>
            </div>
            <div>
              <dt>Материал изучен</dt>
              <dd>{data.summary.materialChaptersRead}/{data.summary.materialChaptersTotal} глав</dd>
            </div>
            <div>
              <dt>Вопросы с ответом</dt>
              <dd>{data.stats.answered}/{data.summary.questionsTotal}</dd>
            </div>
            <div>
              <dt>Вопросов когда-либо верно</dt>
              <dd>{data.stats.correct}</dd>
            </div>
            <div>
              <dt>Точность (все ответы)</dt>
              <dd>{data.stats.accuracy}%</dd>
            </div>
            <div>
              <dt>К повторению</dt>
              <dd>{data.dueReview}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2>Качество знаний</h2>
          <dl className={styles.stats}>
            <div>
              <dt>Изучено (есть ответы)</dt>
              <dd>{data.stats.answered}</dd>
            </div>
            <div>
              <dt>Когда-либо верно</dt>
              <dd>{data.stats.correct}</dd>
            </div>
            <div>
              <dt>В обучении / сбои</dt>
              <dd>{data.stats.learning}</dd>
            </div>
            <div>
              <dt>Стабильно (mastery ≥ 85, 3 серии, без сбоев)</dt>
              <dd>{data.stats.stable}</dd>
            </div>
          </dl>
          <p className="muted small">
            Стабильно — не гарантия экзамена; это локальная оценка по ответам и интервалам.
          </p>
        </Card>
      </section>

      <Card>
        <div className="spread">
          <h2>Главы</h2>
          <Badge>{data.weak.length} слабых</Badge>
        </div>
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>Глава</th>
                <th>Прогресс</th>
                <th>Вопросы с ответом</th>
                <th>Точность</th>
                <th>Сбои</th>
              </tr>
            </thead>
            <tbody>
              {data.chapterRows.map((row) => (
                <tr key={row.chapter.id}>
                  <td>
                    <Link href={`/study/${row.chapter.id}`}>{row.chapter.title}</Link>
                  </td>
                  <td>
                    <ProgressBar value={row.chapterProgress?.percent ?? 0} max={100} label="Прогресс" />
                  </td>
                  <td>
                    {row.answered}/{row.total}
                  </td>
                  <td>{row.accuracy}%</td>
                  <td>{row.lapses}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <section className={styles.gridTwo}>
        <Card>
          <h2>Слабые темы</h2>
          {data.weak.length === 0 ? (
            <p className="muted">Пока нет данных.</p>
          ) : (
            <ul className={styles.weakList}>
              {data.weak.slice(0, 5).map((item) => (
                <li key={item.chapter.id}>
                  <Link href={`/study/${item.chapter.id}`}>{item.chapter.title}</Link>
                  <Badge tone={item.score < 50 ? "danger" : "warning"}>{item.score}%</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2>Последние экзамены</h2>
          {data.exams.length === 0 ? (
            <p className="muted">Экзамены ещё не сдавались.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table>
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Результат</th>
                    <th>Проходной</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.exams.slice(0, 10).map((attempt) => (
                    <tr key={attempt.id}>
                      <td>{new Date(attempt.finishedAt ?? attempt.startedAt).toLocaleDateString("ru-RU")}</td>
                      <td>
                        {attempt.score}/{attempt.totalQuestions}
                      </td>
                      <td>{examAccuracy({ score: attempt.score, total: attempt.totalQuestions })}%</td>
                      <td>
                        <Link href={`/exam/result?attempt=${attempt.id}`}>Результат</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <Card>
        <h2>Слабые вопросы</h2>
        {data.weakQuestions.length === 0 ? (
          <p className="muted">Нет ответов для анализа.</p>
        ) : (
          <details>
            <summary>Показать топ-10</summary>
            <ul className={styles.weakQuestionList}>
              {data.weakQuestions.map(({ item, question }) => (
                <li key={item.questionId}>
                  <span>
                    {question?.prompt ?? item.questionId}
                    <span className="tiny muted">
                      {" "}
                      · {item.chapterId} · mastery {item.mastery} · сбои {item.lapses}
                    </span>
                  </span>
                  <Badge>{item.correctCount}/{item.answerCount}</Badge>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>

      <Notice title="Важно">
        Статистика основана на тренировочных ответах и не заменяет официальный экзамен. Экзамен содержит 40
        вопросов, 40 минут и проходной балл 32.
      </Notice>
    </div>
  );
}
