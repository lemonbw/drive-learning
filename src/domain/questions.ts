import type { Question } from "@/entities/models";

export interface GradeResult {
  correct: boolean;
  correctOptionIds: string[];
  selectedOptionIds: string[];
  missingOptionIds: string[];
  unexpectedOptionIds: string[];
}

export function gradeQuestion(question: Question, selectedOptionIds: string[]): GradeResult {
  const correct = new Set(question.correctOptionIds);
  const selected = new Set(selectedOptionIds);
  const missingOptionIds = question.correctOptionIds.filter((id) => !selected.has(id));
  const unexpectedOptionIds = [...selected].filter((id) => !correct.has(id));

  return {
    correct: missingOptionIds.length === 0 && unexpectedOptionIds.length === 0,
    correctOptionIds: question.correctOptionIds,
    selectedOptionIds,
    missingOptionIds,
    unexpectedOptionIds,
  };
}

export function isOptionCorrect(question: Question, optionId: string): boolean {
  return question.correctOptionIds.includes(optionId);
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j] as T;
    result[j] = tmp as T;
  }
  return result;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}