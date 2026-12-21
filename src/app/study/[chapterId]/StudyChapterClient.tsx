"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { getChapterProgress } from "@/domain/progress";
import type { MaterialBlock } from "@/entities/models";
import { LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./study.module.css";

function useBlockRead(chapterId: string, blockId: string) {
  const { markBlocksRead, hydrated } = useProgress();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hydrated || !ref.current) return;
    const element = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          markBlocksRead(chapterId, [blockId]);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [blockId, chapterId, hydrated, markBlocksRead]);

  return ref;
}

function BlockView({ block, chapterId }: { block: MaterialBlock; chapterId: string }) {
  const ref = useBlockRead(chapterId, block.id);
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
    <div ref={ref} className={styles.block}>
      {block.title && <h3>{block.title}</h3>}
      {body}
    </div>
  );
}

export default function StudyChapterPage() {
  const params = useParams<{ chapterId: string }>();
  const chapterId = params?.chapterId;
  const { state, hydrated } = useProgress();
  const chapter = useMemo(
    () => course.chapters.find((item) => item.id === chapterId),
    [chapterId],
  );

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
  const index = course.chapters.findIndex((item) => item.id === chapter.id);
  const previous = course.chapters[index - 1];
  const next = course.chapters[index + 1];
  const blockCount = chapter.materials.reduce((sum, material) => sum + material.blocks.length, 0);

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
            <ProgressBar value={info.percent} max={100} label="Прогресс главы" showLabel />
            <div className="row small muted">
              <span>
                Материал: {info.progress?.readBlockIds.length ?? 0}/{blockCount} блоков
              </span>
              {info.testScore !== undefined && (
                <span>
                  Тест: {info.testScore}/{info.testTotal}
                </span>
              )}
              {info.completed && <Badge tone="success">Завершено</Badge>}
            </div>
          </>
        )}
      </header>

      <div className={styles.material}>
        {chapter.materials.map((material) => (
          <Card key={material.id} className={styles.materialCard}>
            <h2>{material.title}</h2>
            {material.blocks.map((block) => (
              <BlockView key={block.id} block={block} chapterId={chapter.id} />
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

      <Notice title="Как работает прогресс">
        Блоки отмечаются как прочитанные, когда они появляются в зоне видимости. Тест главы учитывается отдельно.
        Тренировочные вопросы не заменяют официальный экзамен.
      </Notice>
    </div>
  );
}