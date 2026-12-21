"use client";

import { useMemo } from "react";
import { course } from "@/content/course";
import { sources } from "@/content/sources";
import { examConfig } from "@/shared/config/app";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import styles from "./content-qa.module.css";

export default function ContentQAPage() {
  const stats = useMemo(() => {
    const questions = course.chapters.flatMap((chapter) => chapter.questions);
    const verified = questions.filter((question) => question.status === "verified").length;
    const byChapter = course.chapters.map((chapter) => ({
      chapter,
      verified: chapter.questions.filter((question) => question.status === "verified").length,
      total: chapter.questions.length,
      blocks: chapter.materials.reduce((sum, material) => sum + material.blocks.length, 0),
    }));
    return { questions, verified, byChapter };
  }, []);

  return (
    <div className={styles.page}>
      <header>
        <Badge>QA</Badge>
        <h1>Контент и проверка</h1>
        <p className="muted">
          Активное обучение использует только вопросы со статусом <code>verified</code>. Тексты и параметры
          экзамена привязаны к источникам с датами проверки.
        </p>
      </header>

      <section className={styles.grid}>
        <Card>
          <h2>Параметры</h2>
          <dl className={styles.stats}>
            <div>
              <dt>Версия контента</dt>
              <dd>{course.contentVersion}</dd>
            </div>
            <div>
              <dt>Глав</dt>
              <dd>{course.chapters.length}</dd>
            </div>
            <div>
              <dt>Вопросов</dt>
              <dd>{stats.questions.length}</dd>
            </div>
            <div>
              <dt>Проверенных</dt>
              <dd>{stats.verified}</dd>
            </div>
            <div>
              <dt>Источников</dt>
              <dd>{sources.length}</dd>
            </div>
            <div>
              <dt>Экзамен</dt>
              <dd>
                {examConfig.questionCount} / {examConfig.timeLimitSec / 60} мин / {examConfig.passingScore}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2>Что проверяет QA-скрипт</h2>
          <ul className={styles.list}>
            <li>уникальность и существование источников;</li>
            <li>связи глав с разделами и вопросов с источниками;</li>
            <li>наличие изображений и отсутствие дублей;</li>
            <li>достаточность проверенных вопросов для 40-вопросного экзамена;</li>
            <li>статусы и даты проверки контента.</li>
          </ul>
          <p className="small">
            Запуск: <code>npm run qa:content</code>. Скрипт выходит с ненулевым кодом при ошибках.
          </p>
        </Card>
      </section>

      <Card>
        <h2>Главы</h2>
        <div className={styles.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Глава</th>
                <th>Блоков</th>
                <th>Вопросов</th>
                <th>Проверенных</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {stats.byChapter.map(({ chapter, blocks, verified, total }) => (
                <tr key={chapter.id}>
                  <td>{chapter.order}</td>
                  <td>
                    <a href={`/study/${chapter.id}`}>{chapter.title}</a>
                  </td>
                  <td>{blocks}</td>
                  <td>{total}</td>
                  <td>{verified}</td>
                  <td>
                    <Badge tone={chapter.status === "verified" ? "success" : "warning"}>{chapter.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Notice title="Ограничения">
        Сейчас активен подмножество глав ПДД и выборочные знаки/разметка. Остальные главы и приложения не должны
        попадать в тренировочный набор без проверки по официальному тексту. Тренировочные вопросы авторские и не
        являются официальными тестами МВД.
      </Notice>
    </div>
  );
}