import type { Course } from "@/entities/models";
import { coreChapters } from "./chapters-core";
import { roadChapters } from "./chapters-road";
import { specialChapters } from "./chapters-special";
import { expandedMaterials, scenarioQuestions } from "./expansion";
import { CONTENT_VERSION } from "@/shared/config/content";

const baseChapters = [...coreChapters, ...roadChapters, ...specialChapters];
const chapters = baseChapters.map((chapter) => {
  const addedQuestions = scenarioQuestions.filter((item) => item.chapterId === chapter.id);
  const addedMaterials = expandedMaterials.filter((item) => item.chapterId === chapter.id);
  if (addedQuestions.length === 0 && addedMaterials.length === 0) return chapter;

  const oldTestCount = chapter.test.questionIds.length;
  const newTestCount = oldTestCount + addedQuestions.length;
  const passingRatio = oldTestCount > 0 ? chapter.test.passingScore / oldTestCount : 0;
  return {
    ...chapter,
    materials: [...chapter.materials, ...addedMaterials],
    questions: [...chapter.questions, ...addedQuestions],
    test: {
      ...chapter.test,
      questionIds: [...chapter.test.questionIds, ...addedQuestions.map((item) => item.id)],
      passingScore: Math.min(newTestCount, Math.ceil(passingRatio * newTestCount)),
    },
  };
});

const sections = [
  {
    id: "sec-01",
    order: 1,
    title: "Основы и обязанности",
    description: "Общие положения, обязанности водителей и базовые правила.",
    chapterIds: ["ch-01", "ch-02"],
  },
  {
    id: "sec-02",
    order: 2,
    title: "Сигналы и маневрирование",
    description: "Светофоры, регулировщик, сигналы и маневры.",
    chapterIds: ["ch-05", "ch-08"],
  },
  {
    id: "sec-03",
    order: 3,
    title: "Расположение и скорость",
    description: "Полосы, край, дистанция, ограничения скорости.",
    chapterIds: ["ch-09", "ch-10"],
  },
  {
    id: "sec-04",
    order: 4,
    title: "Обгон, остановка и перекрёстки",
    description: "Обгон, встречный разъезд, остановка/стоянка, перекрёстки.",
    chapterIds: ["ch-11", "ch-12", "ch-13"],
  },
  {
    id: "sec-05",
    order: 5,
    title: "Пешеходы и приоритет",
    description: "Пешеходные переходы, остановки маршрутных ТС, приоритет.",
    chapterIds: ["ch-14", "ch-18"],
  },
  {
    id: "sec-06",
    order: 6,
    title: "Пассажиры и техническое состояние",
    description: "Перевозка пассажиров, дети, техническое состояние.",
    chapterIds: ["ch-22", "ch-tech"],
  },
  {
    id: "sec-07",
    order: 7,
    title: "Знаки и разметка",
    description: "Выборочные знаки и схемы разметки.",
    chapterIds: ["ch-signs", "ch-markings"],
  },
];

export const course: Course = {
  id: "course-b-kz",
  title: "Подготовка к теоретическому экзамену категории B",
  description:
    "Персональная обучающая платформа по Правилам дорожного движения Республики Казахстан. Тренировочные вопросы собственные, на основе опубликованных нормативных документов.",
  language: "ru",
  country: "KZ",
  category: "B",
  contentVersion: CONTENT_VERSION,
  updatedAt: "2026-12-21",
  sections,
  chapters,
};
