"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import type { ExamAttempt, ExamAnswer } from "@/entities/progress";
import { createId } from "@/domain/questions";
import { gradeExam, selectExamQuestions } from "@/domain/exam";
import { examConfig } from "@/shared/config/app";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { ChoiceList } from "@/shared/ui/ChoiceList";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import { ExamResult } from "@/features/exam-session/ExamResult";
import styles from "./exam-runner.module.css";

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function ExamRunner() {
  const { state } = useProgress();
  const saved = state && state.currentExamAttempt && !state.currentExamAttempt.finishedAt ? state.currentExamAttempt : undefined;

  return (
    <ExamSession
      key={saved ? `restored-${saved.id}` : "fresh"}
      savedAttempt={saved}
    />
  );
}

function ExamSession({ savedAttempt }: { savedAttempt: ExamAttempt | undefined }) {
  const { hydrated, saveExamAttempt, saveExamInProgress, clearExamInProgress } = useProgress();
  const [started, setStarted] = useState(Boolean(savedAttempt));
  const [attempt, setAttempt] = useState<ExamAttempt | null>(savedAttempt ?? null);
  const [questions, setQuestions] = useState<ReturnType<typeof selectExamQuestions>>(() => {
    if (!savedAttempt) return [];
    return selectExamQuestions(
      course.chapters.flatMap((chapter) => chapter.questions.filter((q) => q.status === "verified")),
      savedAttempt.totalQuestions,
    );
  });
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>(() => {
    const result: Record<string, string[]> = {};
    for (const answer of savedAttempt?.answers ?? []) {
      result[answer.questionId] = answer.selectedOptionIds;
    }
    return result;
  });
  const [remaining, setRemaining] = useState(() => {
    if (!savedAttempt) return examConfig.timeLimitSec;
    const elapsed = Math.max(0, Date.now() - new Date(savedAttempt.startedAt).getTime()) / 1000;
    return Math.max(0, savedAttempt.timeLimitSec - elapsed);
  });
  const [timeUp, setTimeUp] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<ExamAttempt | null>(null);
  const submittingRef = useRef(false);
  const saveRef = useRef<NodeJS.Timeout | null>(null);

  const questionsById = useMemo(
    () => new Map(course.chapters.flatMap((chapter) => chapter.questions.map((question) => [question.id, question] as const))),
    [],
  );
  const verifiedCount = course.chapters.flatMap((chapter) => chapter.questions).filter((q) => q.status === "verified").length;
  const current = questions[index];
  const currentSelected = current ? answers[current.id] ?? [] : [];
  const answeredCount = Object.keys(answers).length;

  const persistExam = useCallback(
    (nextAttempt: ExamAttempt, nextAnswers: Record<string, string[]>) => {
      setAttempt(nextAttempt);
      setQuestions(questions);
      setAnswers(nextAnswers);
      if (saveRef.current) clearTimeout(saveRef.current);
      saveRef.current = setTimeout(() => {
        saveExamInProgress(nextAttempt);
      }, 2000);
    },
    [questions, saveExamInProgress],
  );

  const submitExam = useCallback(
    (save: boolean) => {
      if (!attempt || questions.length === 0 || submittingRef.current) return;
      if (saveRef.current) {
        clearTimeout(saveRef.current);
        saveRef.current = null;
      }
      submittingRef.current = true;
      const rawAnswers: ExamAnswer[] = questions.map((question) => ({
        questionId: question.id,
        selectedOptionIds: answers[question.id] ?? [],
        correct: false,
      }));
      const graded = gradeExam(questions, rawAnswers, {
        passingScore: examConfig.passingScore,
        totalQuestions: examConfig.questionCount,
      });
      const finishedAttempt: ExamAttempt = {
        ...attempt,
        answers: graded.answers,
        score: graded.score,
        passed: graded.passed,
        finishedAt: new Date().toISOString(),
      };
      if (save) {
        saveExamAttempt(finishedAttempt);
        clearExamInProgress();
      }
      setResult(finishedAttempt);
      setFinished(true);
      setStarted(false);
      setConfirmOpen(false);
      submittingRef.current = false;
    },
    [attempt, questions, answers, saveExamAttempt, clearExamInProgress],
  );

  useEffect(() => {
    if (!started || finished || timeUp) return;
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setTimeUp(true);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, finished, timeUp]);

  useEffect(() => {
    return () => {
      if (saveRef.current) clearTimeout(saveRef.current);
    };
  }, []);

  useEffect(() => {
    if (timeUp && !finished) submitExam(true);
  }, [timeUp, finished, submitExam]);

  function startExam() {
    const selected = selectExamQuestions(
      course.chapters.flatMap((chapter) => chapter.questions),
      examConfig.questionCount,
    );
    if (selected.length < examConfig.questionCount) return;
    const newAttempt: ExamAttempt = {
      id: createId("exam"),
      startedAt: new Date().toISOString(),
      totalQuestions: examConfig.questionCount,
      timeLimitSec: examConfig.timeLimitSec,
      answers: [],
      score: 0,
      passed: false,
      contentVersion: course.contentVersion,
      configVersion: "2026.12.1",
    };
    setAttempt(newAttempt);
    setQuestions(selected);
    setAnswers({});
    setIndex(0);
    setRemaining(examConfig.timeLimitSec);
    setTimeUp(false);
    setConfirmOpen(false);
    setFinished(false);
    setResult(null);
    setStarted(true);
    saveExamInProgress(newAttempt);
  }

  function selectOption(ids: string[]) {
    if (!current) return;
    const nextAnswers = { ...answers, [current.id]: ids.slice(0, 1) };
    setAnswers(nextAnswers);
    if (attempt) {
      const updatedAttempt: ExamAttempt = {
        ...attempt,
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedOptionIds: nextAnswers[q.id] ?? [],
          correct: false,
        })),
      };
      persistExam(updatedAttempt, nextAnswers);
    }
  }

  if (!hydrated) return <Spinner label="Загрузка экзамена..." />;

  if (result && finished) {
    return <ExamResult attempt={result} questionsById={questionsById} />;
  }

  if (!started) {
    return (
      <div className={styles.page}>
        <Card>
          <Badge>Экзамен</Badge>
          <h1>Теоретический экзамен категории B</h1>
          <p>
            {examConfig.questionCount} вопросов, {examConfig.timeLimitSec / 60} минут, проходной балл{" "}
            {examConfig.passingScore}. Один ответ на вопрос, последовательные вопросы, объяснения — только в конце.
          </p>
          <Notice tone="warning" title="Перед началом">
            Не закрывайте вкладку: время идёт. При потере соединения прогресс не синхронизируется, так как сервера
            нет. Результат можно скачать на компьютер после завершения экзамена.
          </Notice>
          <div className="row">
            <Button onClick={startExam} disabled={verifiedCount < examConfig.questionCount}>
              Начать экзамен
            </Button>
            <LinkButton href="/statistics" variant="secondary">
              Предыдущие экзамены
            </LinkButton>
          </div>
          {verifiedCount < examConfig.questionCount && (
            <p className="notice-danger">
              Нужно минимум {examConfig.questionCount} проверенных вопросов, доступно {verifiedCount}.
            </p>
          )}
        </Card>
        <Notice title="Параметры экзамена">
          Проверено по Приложению 3 к приказу МВД РК от 02.12.2014 № 862: 40 вопросов с одним правильным ответом,
          40 минут, проходной 32. Повторная попытка — следующий рабочий день.
        </Notice>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className={styles.page}>
      <Card className={styles.statusCard}>
        <div className="spread">
          <div className="row">
            <Badge>Вопрос {index + 1} из {questions.length}</Badge>
            <Badge>Отвечено: {answeredCount} из {questions.length}</Badge>
          </div>
          <Badge tone={remaining <= 60 ? "danger" : "accent"}>Осталось: {formatTime(remaining)}</Badge>
        </div>
        <ProgressBar value={answeredCount} max={questions.length} label="Выполненные вопросы" />
        {confirmOpen && (
          <div className={styles.confirm}>
            <p>
              Завершить экзамен? Неотвеченные вопросы будут оценены как неверные. Это действие нельзя отменить.
            </p>
            <div className="row">
              <Button variant="danger" onClick={() => submitExam(true)}>
                Завершить и посмотреть результат
              </Button>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
                Вернуться к экзамену
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card className={styles.questionCard}>
        <div className="row">
          <Badge tone="accent">{current.category}</Badge>
          {current.image ? <Badge>Задание с изображением</Badge> : null}
        </div>
        <h1>{current.prompt}</h1>
        {current.image && (
          <figure className={styles.figure}>
            <Image src={current.image.src} alt={current.image.alt} width={480} height={360} unoptimized />
            <figcaption className="tiny muted">{current.image.source}</figcaption>
          </figure>
        )}
        <ChoiceList
          options={current.options}
          selected={currentSelected}
          multi={false}
          onToggle={selectOption}
          disabled={false}
        />
      </Card>

      <div className={styles.nav}>
        <Button
          variant="secondary"
          onClick={() => setIndex((value) => Math.max(0, value - 1))}
          disabled={index === 0}
        >
          ← Назад
        </Button>
        <span className="muted small">
          {index === 0 ? "Первый вопрос" : `Измените ответ на вопрос ${index + 1}`}
        </span>
        {index < questions.length - 1 ? (
          <Button onClick={() => setIndex((value) => Math.min(questions.length - 1, value + 1))}>
            Далее →
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
            Завершить экзамен
          </Button>
        )}
      </div>

      <div className={styles.reviewGrid}>
        {questions.map((question, questionIndex) => (
          <button
            key={question.id}
            type="button"
            className={[
              styles.dot,
              answers[question.id] ? styles.answered : "",
              questionIndex === index ? styles.active : "",
            ].filter(Boolean).join(" ")}
            onClick={() => setIndex(questionIndex)}
            aria-label={`Вопрос ${questionIndex + 1}${answers[question.id] ? ", отвечен" : ", не отвечен"}`}
          >
            {questionIndex + 1}
          </button>
        ))}
      </div>
    </div>
  );
}