"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { calculateCourseProgress, getChapterProgress } from "@/domain/progress";
import { Button } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./catalog.module.css";

type Filter = "all" | "incomplete" | "completed";

export default function CatalogPage() {
  const { state, hydrated } = useProgress();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const summary = hydrated && state ? calculateCourseProgress(course, state) : null;

  const chapters = useMemo(() => {
    if (!state) return [];
    return course.chapters
      .map((chapter) => getChapterProgress(chapter, state))
      .filter((item) => {
        const started = item.materialRead || Boolean(item.progress?.test) || Boolean(item.progress?.readBlockIds.length);
        if (filter === "incomplete") {
          if (item.completed || !started) return false;
        }
        if (filter === "completed" && !item.completed) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            item.chapter.title.toLowerCase().includes(q) ||
            item.chapter.summary.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.chapter.order - b.chapter.order);
  }, [state, filter, query]);

  if (!hydrated || !state || !summary) return <Spinner label="Загрузка каталога..." />;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <Badge>Каталог</Badge>
          <h1>Главы курса</h1>
          <p className="muted">
            {summary.completedChapters} из {summary.totalChapters} глав завершено. Прогресс каждой главы учитывает
            изучение материала и достижение проходного балла по тесту поровну.
          </p>
        </div>
        <div className={styles.controls}>
          <input
            type="search"
            placeholder="Поиск главы..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Поиск по каталогу"
          />
          <div className="row">
            {(
              [
                ["all", "Все"],
                ["incomplete", "В работе"],
                ["completed", "Завершены"],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                variant={filter === value ? "primary" : "secondary"}
                size="sm"
                onClick={() => setFilter(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </header>

      <Notice tone="warning" title="Что включено в активное обучение">
        Активен только статус <code>verified</code>. Сейчас доступны {course.chapters.length} глав с{" "}
        {course.chapters.reduce((sum, chapter) => sum + chapter.questions.length, 0)} вопросами. Остальные главы
        ПДД (включая все приложения) ещё не добавлены в тренировочный набор.
      </Notice>

      <div className={styles.sectionList}>
        {course.sections.map((section) => {
          const sectionChapters = chapters.filter((item) => section.chapterIds.includes(item.chapter.id));
          if (sectionChapters.length === 0) return null;
          return (
            <section key={section.id} className={styles.section}>
              <h2>
                {section.order}. {section.title}
              </h2>
              <p className="muted small">{section.description}</p>
              <div className={styles.chapterGrid}>
                {sectionChapters.map((item) => (
                  <Card key={item.chapter.id} className={styles.chapterCard}>
                    <div className="spread">
                      <h3>{item.chapter.title}</h3>
                      <Badge tone={item.completed ? "success" : "neutral"}>
                        {item.completed ? "Завершено" : `${item.percent}%`}
                      </Badge>
                    </div>
                    <p className="muted small">{item.chapter.summary}</p>
                    <ProgressBar value={item.percent} max={100} label="Прогресс главы" />
                    <div className={styles.meta}>
                      <span>Материал: {item.materialRead ? "изучен" : "не изучен"}</span>
                      <span>Вопросов: {item.chapter.questions.length}</span>
                      {item.testScore !== undefined && item.testTotal !== undefined && (
                        <span>
                          Тест: {item.testScore}/{item.testTotal} {item.completed ? "✓" : ""}
                        </span>
                      )}
                    </div>
                    <div className="row">
                      <Link className={styles.linkButton} href={`/study/${item.chapter.id}`}>
                        Изучить
                      </Link>
                      <Link className={styles.linkButtonSecondary} href={`/test/${item.chapter.id}`}>
                        Тест
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {chapters.length === 0 && <Notice title="Ничего не найдено">Измените поиск или фильтр.</Notice>}
    </div>
  );
}
