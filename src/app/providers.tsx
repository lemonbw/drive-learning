"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AnswerRecord, AppState, ExamAttempt, QuestionProgress } from "@/entities/progress";
import type { Question } from "@/entities/models";
import { createEmptyState } from "@/entities/progress";
import { gradeQuestion } from "@/domain/questions";
import { applyRating, type Rating } from "@/domain/spacing";
import { course } from "@/content/course";
import { exportState, importState, loadState, resetState, saveState } from "@/shared/lib/storage";

interface ProgressContextValue {
  state: AppState | null;
  hydrated: boolean;
  error: string | null;
  answerQuestion: (
    question: Question,
    selectedOptionIds: string[],
    mode: "study" | "chapter-test" | "review",
    confidence?: 0 | 1 | 2 | 3,
  ) => { correct: boolean; selectedOptionIds: string[] } | null;
  markBlocksRead: (chapterId: string, blockIds: string[]) => void;
  finishChapterTest: (
    chapterId: string,
    attemptId: string,
    score: number,
    total: number,
    passed: boolean,
  ) => void;
  saveExamAttempt: (attempt: ExamAttempt) => void;
  saveExamInProgress: (attempt: ExamAttempt) => void;
  clearExamInProgress: () => void;
  updateSettings: (patch: Partial<AppState["settings"]>) => void;
  resetProgress: () => Promise<void>;
  importProgress: (json: string) => Promise<AppState>;
  exportProgress: () => Promise<string>;
  getQuestionProgress: (questionId: string) => QuestionProgress | undefined;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);

    useEffect(() => {
    let active = true;
    loadState().then((loaded) => {
      if (!active) return;
      if (loaded) {
        setState(loaded);
        document.documentElement.dataset.theme = loaded.settings.theme;
      } else {
        setState(createEmptyState("2026.12.1"));
        setError("Не удалось загрузить сохранённый прогресс. Изменения могут не сохраняться.");
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback(async (next: AppState) => {
    setState(next);
    try {
      await saveState(next);
      setError(null);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Не удалось сохранить прогресс.");
    }
  }, []);

  const answerQuestion = useCallback(
    (
      question: Question,
      selectedOptionIds: string[],
      mode: "study" | "chapter-test" | "review",
      confidence?: 0 | 1 | 2 | 3,
    ) => {
      if (!state) return null;
      const grade = gradeQuestion(question, selectedOptionIds);
      const now = Date.now();
      const previous = state.questionProgress[question.id];
      const rating: Rating = grade.correct ? (confidence ?? 2) : 0;
      const updated = previous
        ? applyRating({ current: previous, rating, confidence, now })
        : applyRating({
            current: null,
            rating,
            confidence,
            now,
          });
      const withIds: QuestionProgress = {
        ...updated,
        questionId: question.id,
        chapterId: question.chapterId,
      };

      const answer: AnswerRecord = {
        id: `ans_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        questionId: question.id,
        chapterId: question.chapterId,
        mode,
        selectedOptionIds,
        correct: grade.correct,
        confidence,
        answeredAt: new Date(now).toISOString(),
      };

      const answerHistory = [...state.answerHistory, answer].slice(-3000);
      const next: AppState = {
        ...state,
        questionProgress: { ...state.questionProgress, [question.id]: withIds },
        answerHistory,
      };
      void commit(next);
      return { correct: grade.correct, selectedOptionIds };
    },
    [state, commit],
  );

  const markBlocksRead = useCallback(
    (chapterId: string, blockIds: string[]) => {
      if (!state) return;
      const existing = state.chapterProgress[chapterId]?.readBlockIds ?? [];
      const merged = [...new Set([...existing, ...blockIds])];
      const previous = state.chapterProgress[chapterId];
      const next: AppState = {
        ...state,
        chapterProgress: {
          ...state.chapterProgress,
          [chapterId]: {
            chapterId,
            readBlockIds: merged,
            lastOpenedAt: new Date().toISOString(),
            test: previous?.test,
            completedAt: previous?.completedAt,
          },
        },
      };
      void commit(next);
    },
    [state, commit],
  );

  const finishChapterTest = useCallback(
    (
      chapterId: string,
      attemptId: string,
      score: number,
      total: number,
      passed: boolean,
    ) => {
      if (!state) return;
      const previous = state.chapterProgress[chapterId];
      const next: AppState = {
        ...state,
        chapterProgress: {
          ...state.chapterProgress,
          [chapterId]: {
            chapterId,
            readBlockIds: previous?.readBlockIds ?? [],
            lastOpenedAt: previous?.lastOpenedAt,
            test: {
              attemptId,
              score,
              total,
              passed,
              completedAt: new Date().toISOString(),
            },
            completedAt: passed ? new Date().toISOString() : previous?.completedAt,
          },
        },
      };
      void commit(next);
    },
    [state, commit],
  );

  const saveExamAttempt = useCallback(
    (attempt: ExamAttempt) => {
      if (!state) return;
      const existing = state.examResults.filter((item) => item.id !== attempt.id);
      const next: AppState = {
        ...state,
        examResults: [...existing, attempt].slice(-100),
        currentExamAttempt: undefined,
      };
      void commit(next);
    },
    [state, commit],
  );

  const saveExamInProgress = useCallback(
    (attempt: ExamAttempt) => {
      if (!state) return;
      const next: AppState = {
        ...state,
        currentExamAttempt: attempt,
      };
      void commit(next);
    },
    [state, commit],
  );

  const clearExamInProgress = useCallback(() => {
    if (!state) return;
    const next: AppState = {
      ...state,
      currentExamAttempt: undefined,
    };
    void commit(next);
  }, [state, commit]);

  const updateSettings = useCallback(
    (patch: Partial<AppState["settings"]>) => {
      if (!state) return;
      const next: AppState = {
        ...state,
        settings: { ...state.settings, ...patch },
      };
      document.documentElement.dataset.theme = next.settings.theme;
      try {
        localStorage.setItem("drive-learning-theme", next.settings.theme);
      } catch {
        // localStorage недоступен — игнорируем, основное хранилище — IndexedDB.
      }
      void commit(next);
    },
    [state, commit],
  );

  const resetProgress = useCallback(async () => {
    await resetState();
    const empty = createEmptyState("2026.12.1");
    document.documentElement.dataset.theme = empty.settings.theme;
    await commit(empty);
  }, [commit]);

  const importProgress = useCallback(
    async (json: string) => {
      const imported = await importState(json);
      await commit(imported);
      return imported;
    },
    [commit],
  );

  const exportProgress = useCallback(async () => {
    if (!state) return "";
    return exportState(state);
  }, [state]);

  const getQuestionProgress = useCallback(
    (questionId: string) => state?.questionProgress[questionId],
    [state],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      hydrated,
      error,
      answerQuestion,
      markBlocksRead,
      finishChapterTest,
      saveExamAttempt,
      saveExamInProgress,
      clearExamInProgress,
      updateSettings,
      resetProgress,
      importProgress,
      exportProgress,
      getQuestionProgress,
    }),
    [
      state,
      hydrated,
      error,
      answerQuestion,
      markBlocksRead,
      finishChapterTest,
      saveExamAttempt,
      saveExamInProgress,
      clearExamInProgress,
      updateSettings,
      resetProgress,
      importProgress,
      exportProgress,
      getQuestionProgress,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("useProgress must be used within ProgressProvider");
  return context;
}

export function useCourseQuestions(): Question[] {
  return course.chapters.flatMap((chapter) => chapter.questions);
}
