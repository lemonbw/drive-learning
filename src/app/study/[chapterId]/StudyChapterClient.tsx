"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { getChapterProgress } from "@/domain/progress";
import type { MaterialBlock } from "@/entities/models";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { Spinner } from "@/shared/ui/Spinner";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import styles from "./study.module.css";

function BlockView({ block }: { block: MaterialBlock }) {
  const body = (() => {
    switch (block.kind) {
      case "paragraph":
        return (
          <>
            {block.paragraphs?.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </>
        );
      case "list":
        return <ul>{block.items?.map((item, index) => <li key={index}>{item}</li>)}</ul>;
      case "table": {
        const rows = block.rows ?? [];
        const header = rows.find((row) => row.header)?.header;
        const dataRows = rows.filter((row) => !row.header);
        return (
          <table>
            {header && <thead><tr>{header.map((cell, index) => <th key={index}>{cell}</th>)}</tr></thead>}
            <tbody>
              {dataRows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {(row.cells ?? []).map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      }
      case "image":
        return (
          <figure className={styles.figure}>
            {block.src && (
              <Image src={block.src} alt={block.alt ?? block.title ?? "Схема"} width={480} height={360} unoptimized />
            )}
            {block.caption && <figcaption>{block.caption}</figcaption>}
            {block.imageSource && <span className="tiny muted">{block.imageSource}</span>}
          </figure>
        );
      case "example":
        return <div className={styles.example}>{block.text}</div>;
      case "workedExample":
        return (
          <div className={styles.example}>
            {block.paragraphs?.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
        );
      case "check":
        return <div className={styles.check}>{block.text}</div>;
      case "note":
        return <Notice>{block.text}</Notice>;
      case "selfExplanation":
        return (
          <div className={styles.selfExplanation}>
            <strong>Объясни себе</strong>
            <p>{block.text}</p>
          </div>
        );
      default:
        return null;
    }
  })();

  return (
    <div className={styles.block}>
      {block.title && <h3>{block.title}</h3>}
      {body}
    </div>
  );
}

export default function StudyChapterPage() {
  const params = useParams<{ chapterId: string }>();
  const chapterId = params?.chapterId;
  const { state, hydrated, markMaterialRead } = useProgress();
  const endMarkedChapter = useRef<string | null>(null);
  const chapter = useMemo(
    () => course.chapters.find((item) => item.id === chapterId),
    [chapterId],
  );

  useEffect(() => {
    if (!hydrated || !chapter) return;
    const markAtPageEnd = () => {
      const root = document.documentElement;
      const reachedEnd = window.scrollY + window.innerHeight >= root.scrollHeight - 8;
      if (!reachedEnd || endMarkedChapter.current === chapter.id) return;
      endMarkedChapter.current = chapter.id;
      markMaterialRead(chapter.id);
    };

    markAtPageEnd();
    window.addEventListener("scroll", markAtPageEnd, { passive: true });
    window.addEventListener("resize", markAtPageEnd);
    return () => {
      window.removeEventListener("scroll", markAtPageEnd);
      window.removeEventListener("resize", markAtPageEnd);
    };
  }, [chapter, hydrated, markMaterialRead]);

  if (!chapterId) return <Spinner label="Загрузка главы..." />;
  if (!chapter) {
    return (
      <div className="container-narrow">
        <h1>Глава не найдена</h1>
        <LinkButton href="/catalog" variant="secondary">
          В каталог
        </LinkButton>
      </div>
    );
  }

  const info = hydrated && state ? getChapterProgress(chapter, state) : undefined;
  const markAllMaterialRead = () => markMaterialRead(chapter.id);
  const index = course.chapters.findIndex((item) => item.id === chapter.id);
  const previous = course.chapters[index - 1];
  const next = course.chapters[index + 1];

  return (
    <div className="container-narrow">
      <Link href="/catalog" className={styles.back}>
        ← Каталог
      </Link>
      <header className={styles.header}>
        <Badge>Глава {chapter.order}</Badge>
        <h1>{chapter.title}</h1>
        <p className="muted">{chapter.summary}</p>
        {info && (
          <>
            <div className="row small muted">
              <span>
                Глава {chapter.order} из {course.chapters.length}
              </span>
              {info.testScore !== undefined && (
                <span>
                  Тест: {info.testScore}/{info.testTotal}
                </span>
              )}
              {info.completed && <Badge tone="success">Завершено</Badge>}
            </div>
            <section className={styles.progressPanel} aria-label="Прогресс обучения по главе">
              <div>
                <div className={styles.progressRow}>
                  <strong>Учебный материал</strong>
                  <span>{info.materialRead ? "изучен" : "не изучен"}</span>
                </div>
                <ProgressBar
                  value={info.materialRead ? 100 : 0}
                  max={100}
                  label={`Материал главы ${info.materialRead ? "изучен" : "не изучен"}`}
                />
              </div>
              <div>
                <div className={styles.progressRow}>
                  <strong>Общий прогресс главы</strong>
                  <span>{info.percent}%</span>
                </div>
                <ProgressBar value={info.percent} max={100} label="Общий прогресс главы" />
                <p className="tiny muted">
                  Материал: {info.materialRead ? "изучен" : "не изучен"}. Тест: {info.testScore !== undefined
                    ? `${info.testScore}/${info.testTotal} · ${info.testPercent}%`
                    : `не пройден · 0/${chapter.test.questionIds.length}`}
                </p>
                <p className="tiny muted">
                  В общий прогресс поровну входят изучение материала и продвижение к проходному баллу теста.
                </p>
              </div>
              {!info.materialRead && (
                <Button variant="secondary" size="sm" onClick={markAllMaterialRead}>
                  Отметить весь материал прочитанным
                </Button>
              )}
            </section>
          </>
        )}
      </header>

      <div className={styles.material}>
        {chapter.materials.map((material) => (
          <Card key={material.id} className={styles.materialCard}>
            <h2>{material.title}</h2>
            {material.blocks.map((block) => (
              <BlockView key={block.id} block={block} />
            ))}
          </Card>
        ))}
      </div>

      <div className={styles.actions}>
        {previous && (
          <LinkButton href={`/study/${previous.id}`} variant="secondary">
            ← {previous.title}
          </LinkButton>
        )}
        <LinkButton href={`/test/${chapter.id}`}>Тест главы</LinkButton>
        {next && (
          <LinkButton href={`/study/${next.id}`} variant="secondary">
            {next.title} →
          </LinkButton>
        )}
      </div>
    </div>
  );
}
