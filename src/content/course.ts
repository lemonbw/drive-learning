import type { Course } from "@/entities/models";
import { coreChapters } from "./chapters-core";
import { roadChapters } from "./chapters-road";
import { specialChapters } from "./chapters-special";
import { CONTENT_VERSION } from "@/shared/config/content";

const chapters = [...coreChapters, ...roadChapters, ...specialChapters];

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