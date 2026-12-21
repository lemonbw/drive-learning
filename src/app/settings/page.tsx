"use client";

import { useRef, useState } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import { appConfig } from "@/shared/config/app";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Notice } from "@/shared/ui/Notice";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./settings.module.css";

export default function SettingsPage() {
  const { state, hydrated, updateSettings, resetProgress, importProgress, exportProgress } = useProgress();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [reviewLimit, setReviewLimit] = useState(15);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!hydrated || !state) return <Spinner label="Загрузка настроек..." />;
  const currentState = state;

  const verifiedQuestions = course.chapters.flatMap((chapter) => chapter.questions).filter((q) => q.status === "verified").length;

  async function handleExport() {
    setError(null);
    setMessage(null);
    try {
      const json = await exportProgress();
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `drive-learning-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setMessage("Резервная копия сохранена.");
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Не удалось экспортировать данные.");
    }
  }

  async function handleImport(file: File | undefined) {
    setError(null);
    setMessage(null);
    if (!file) return;
    if (file.size > appConfig.maxImportBytes) {
      setError("Файл слишком большой (максимум 5 МБ).");
      return;
    }
    try {
      const text = await file.text();
      await importProgress(text);
      setReviewLimit(currentState.settings.reviewLimit);
      setMessage("Данные импортированы и сохранены.");
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : "Не удалось импортировать файл.");
    }
  }

  async function handleReset() {
    if (!window.confirm("Удалить весь прогресс и настройки в этом браузере? Эту операцию нельзя отменить.")) return;
    setError(null);
    setMessage(null);
    try {
      await resetProgress();
      setReviewLimit(15);
      setMessage("Прогресс и настройки сброшены.");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Не удалось сбросить данные.");
    }
  }

  function applyLimit() {
    const value = Number(reviewLimit);
    if (!Number.isFinite(value) || value < 1 || value > appConfig.maxReviewLimit) {
      setError(`Лимит повторения должен быть от 1 до ${appConfig.maxReviewLimit}.`);
      return;
    }
    updateSettings({ reviewLimit: Math.round(value) });
    setError(null);
    setMessage("Лимит повторения обновлён.");
  }

  return (
    <div className={styles.page}>
      <header>
        <Badge>Настройки</Badge>
        <h1>Настройки и данные</h1>
        <p className="muted">
          Версия контента: {course.contentVersion}. Прогресс хранится в IndexedDB этого браузера; очистка данных сайта
          удалит его.
        </p>
      </header>

      {message && <Notice tone="success">{message}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}

      <Card>
        <h2>Внешний вид</h2>
        <div className="row">
          <Button
            variant={state.settings.theme === "light" ? "primary" : "secondary"}
            onClick={() => updateSettings({ theme: "light" })}
          >
            Светлая тема
          </Button>
          <Button
            variant={state.settings.theme === "dark" ? "primary" : "secondary"}
            onClick={() => updateSettings({ theme: "dark" })}
          >
            Тёмная тема
          </Button>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={state.settings.reduceMotion}
              onChange={(event) => updateSettings({ reduceMotion: event.target.checked })}
            />
            Уменьшить анимации
          </label>
        </div>
        <p className="tiny muted">
          Тема применяется сразу. Системные настройки уменьшения анимаций также учитываются браузером.
        </p>
      </Card>

      <Card>
        <h2>Повторение</h2>
        <div className={styles.row}>
          <label htmlFor="reviewLimit">Лимит вопросов за сессию</label>
          <input
            id="reviewLimit"
            type="number"
            min={1}
            max={appConfig.maxReviewLimit}
            value={reviewLimit}
            onChange={(event) => setReviewLimit(Number(event.target.value))}
          />
          <Button variant="secondary" onClick={applyLimit}>
            Применить
          </Button>
        </div>
        <p className="tiny muted">Допустимо 1–{appConfig.maxReviewLimit}. По умолчанию {appConfig.defaultReviewLimit}.</p>
      </Card>

      <Card>
        <h2>Резервные копии</h2>
        <div className="row">
          <Button onClick={handleExport}>Экспортировать JSON</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            Импортировать JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void handleImport(event.target.files?.[0])}
            aria-label="Файл резервной копии"
          />
          <Button variant="danger" onClick={handleReset}>
            Сбросить прогресс
          </Button>
        </div>
        <p className="tiny muted">
          Максимальный размер импортируемого файла:{" "}
          {Math.round(appConfig.maxImportBytes / 1024 / 1024)} МБ. Файл должен быть создан DriveLearning и иметь
          совместимую версию схемы.
        </p>
      </Card>

      <Card>
        <h2>Контент и проверка</h2>
        <dl className={styles.stats}>
          <div>
            <dt>Глав</dt>
            <dd>{course.chapters.length}</dd>
          </div>
          <div>
            <dt>Вопросов</dt>
            <dd>{course.chapters.reduce((sum, chapter) => sum + chapter.questions.length, 0)}</dd>
          </div>
          <div>
            <dt>Проверенных вопросов</dt>
            <dd>{verifiedQuestions}</dd>
          </div>
          <div>
            <dt>Версия</dt>
            <dd>{course.contentVersion}</dd>
          </div>
        </dl>
        <Notice tone="warning" title="Автоматическая QA">
          Полный контент-чекин запускается командой <code>npm run qa:content</code>: проверяет источники, изображения,
          ссылки и достаточность вопросов для экзамена. В браузере не выполняется.
        </Notice>
        <div className="row">
          <LinkButton href="/content-qa" variant="secondary">
            Информация о контенте
          </LinkButton>
        </div>
      </Card>

      <Notice title="Приватность">
        Нет аккаунта, сервера, аналитики и рекламы. Прогресс не покидает устройство. Экспортируйте данные
        периодически, если очистка данных браузера или смена устройства возможна.
      </Notice>
    </div>
  );
}