"use client";

import Link from "next/link";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { calculateCourseProgress, getRecommendedNext, getWeakChapters, latestExam } from "@/domain/progress";
import { examConfig } from "@/shared/config/app";
import { CONTENT_CHECKED_AT, PDP_EDITION_DATE } from "@/shared/config/content";
import { useNow } from "@/shared/lib/useNow";
import { LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./page.module.css";

export default function HomePage() {
  const { state, hydrated } = useProgress();
  const now = useNow();

  if (!hydrated || !state) return <Spinner label="Загрузка прогресса..." />;

  const summary = calculateCourseProgress(course, state);
  const recommended = getRecommendedNext(course, state);
  const weak = getWeakChapters(course, state).filter((item) => item.score < 100);
  const lastExam = latestExam(state);
  const percent = Math.round((summary.completedChapters / summary.totalChapters) * 100);
  const courseQuestionIds = new Set(course.chapters.flatMap((chapter) => chapter.questions.map((question) => question.id)));
  const dueReview = new Set(
    Object.values(state.questionProgress)
      .filter((progress) => courseQuestionIds.has(progress.questionId) && progress.nextReviewAt && new Date(progress.nextReviewAt).getTime() <= now)
      .map((progress) => progress.questionId),
  ).size;

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <Badge tone="accent" className={styles.heroBadge}>
            Офлайн-first · данные только в этом браузере
          </Badge>
          <h1>Подготовка к экзамену категории B</h1>
          <p className={styles.lead}>
            Тренируйтесь по Правилам дорожного движения Казахстана, повторяйте слабые тесты и сдавайте полный экзамен
            из 40 вопросов на 40 минут. Проходной балл — 32.
          </p>
          <div className={styles.heroActions}>
            {recommended ? (
              <LinkButton className={styles.heroAction} href={`/study/${recommended.chapter.id}`}>
                Продолжить: {recommended.chapter.title}
              </LinkButton>
            ) : (
              <LinkButton className={styles.heroAction} href="/catalog">
                Открыть каталог
              </LinkButton>
            )}
            <LinkButton className={styles.heroAction} href="/exam" variant="secondary">
              Начать экзамен
            </LinkButton>
            <LinkButton
              className={`${styles.heroAction} ${styles.reviewAction}`}
              href="/review"
              variant="ghost"
            >
              Повторение
            </LinkButton>
          </div>
        </div>
        <Card className={styles.heroCard}>
          <div className="spread">
            <h2>Прогресс</h2>
            <Badge>{summary.completedChapters} / {summary.totalChapters} глав</Badge>
          </div>
          <ProgressBar value={percent} max={100} label="Доля завершённых глав" showLabel />
          <dl className={styles.stats}>
            <div>
              <dt>Материал изучен</dt>
              <dd>{summary.materialChaptersRead}/{summary.materialChaptersTotal} глав</dd>
            </div>
            <div>
                <dt>Вопросы с ответом</dt>
              <dd>
                {summary.questionsAnswered}/{summary.questionsTotal}
              </dd>
            </div>
            <div>
              <dt>К повторению</dt>
              <dd>{dueReview}</dd>
            </div>
            <div>
              <dt>Последний экзамен</dt>
              <dd>
                {lastExam
                  ? `${lastExam.score}/${lastExam.totalQuestions} · ${lastExam.passed ? "сдан" : "не сдан"}`
                  : "Ещё не сдавали"}
              </dd>
            </div>
          </dl>
          <Notice tone="success" title="Контент">
            {summary.questionsTotal} вопросов, {summary.totalChapters} глав, версия {course.contentVersion}. Сводная редакция ПДД от {new Date(`${PDP_EDITION_DATE}T00:00:00`).toLocaleDateString("ru-RU")} (проверено {new Date(`${CONTENT_CHECKED_AT}T00:00:00`).toLocaleDateString("ru-RU")}). Экзамен
            требует минимум {examConfig.questionCount} проверенных вопросов.
          </Notice>
        </Card>
      </section>

      <section className={styles.gridTwo}>
        <Card>
          <div className="spread">
            <h2>Что дальше</h2>
            <Badge>{recommended ? "Рекомендация" : "Всё изучено"}</Badge>
          </div>
          {recommended ? (
            <>
              <h3>{recommended.chapter.title}</h3>
              <p className="muted">{recommended.reason}</p>
              <div className="row">
                <LinkButton href={`/study/${recommended.chapter.id}`}>Изучить материал</LinkButton>
                <LinkButton href={`/test/${recommended.chapter.id}`} variant="secondary">
                  Тест главы
                </LinkButton>
              </div>
            </>
          ) : (
            <p>
              Все главы пройдены. Повторяйте вопросы к повторению и сдавайте экзамен.{" "}
              <Link href="/review">Перейти к повторению</Link>
            </p>
          )}
          <div className="divider" />
          <h3>Слабые темы</h3>
          {weak.length > 0 ? (
            <ul className={styles.weakList}>
              {weak.slice(0, 3).map((item) => (
                <li key={item.chapter.id}>
                  <Link href={`/study/${item.chapter.id}`}>{item.chapter.title}</Link>
                  <Badge tone={item.score < 50 ? "danger" : "warning"}>{item.score}%</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Слабых тем нет или пока не хватает ответов.</p>
          )}
        </Card>

        <Card>
          <div className="spread">
            <h2>Последний экзамен</h2>
            <Badge>{lastExam ? (lastExam.passed ? "Сдан" : "Не сдан") : "Ещё не сдавали"}</Badge>
          </div>
          {lastExam ? (
            <>
              <p>
                {lastExam.score} из {lastExam.totalQuestions} ·{" "}
                {new Date(lastExam.finishedAt ?? lastExam.startedAt).toLocaleDateString("ru-RU")}
              </p>
              <div className="row">
                <Link href={`/exam/result?attempt=${lastExam.id}`}>Результат и разбор</Link>
                <Link href="/statistics">Статистика экзаменов</Link>
              </div>
            </>
          ) : (
            <p className="muted">
              Экзамен — 40 вопросов, 40 минут, 32 правильных ответа. Вопросы показываются последовательно,
              объяснения — только в конце.
            </p>
          )}
          <div className="divider" />
        </Card>
      </section>

      <section className={styles.gridThree}>
        <Card>
          <h3>Правила и источники</h3>
          <p className="muted small">
            ПДД — приказ МВД РК от 30.06.2023 № 534. Экзамен — Приложение 3 к приказу № 862. Текст источников хранится
            в контенте с датами проверки.
          </p>
        </Card>
        <Card>
          <h3>Режим офлайна</h3>
          <p className="muted small">
            После установки PWA страница и содержание загружаются без интернета. Прогресс хранится в IndexedDB и можно
            экспортировать.
          </p>
        </Card>
        <Card>
          <h3>Ограничение</h3>
          <p className="muted small">
            Это обучающий ресурс, а не официальный экзамен. Тренировочные вопросы авторские; при расхождениях
            приоритет имеет официальный текст.
          </p>
        </Card>
      </section>
    </div>
  );
}
