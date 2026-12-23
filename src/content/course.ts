import type { Course } from "@/entities/models";
import { coreChapters } from "./chapters-core";
import { roadChapters } from "./chapters-road";
import { specialChapters } from "./chapters-special";
import { expandedMaterials, scenarioQuestions } from "./expansion";
import { CONTENT_VERSION } from "@/shared/config/content";

const baseChapters = [...coreChapters, ...roadChapters, ...specialChapters];
const chapterTestIllustrations: Record<string, { src: string; alt: string }> = {
  "ch-01": { src: "/content/scenarios/urban-street.svg", alt: "Схема городской улицы с автомобилем, проезжей частью и дорожными объектами" },
  "ch-02": { src: "/content/scenarios/vehicle-condition.svg", alt: "Схематичный автомобиль и детали, которые водитель проверяет перед поездкой" },
  "ch-05": { src: "/content/scenarios/signal-situation.svg", alt: "Автомобиль подъезжает к перекрёстку со светофором" },
  "ch-08": { src: "/content/scenarios/lane-situation.svg", alt: "Два автомобиля движутся по полосам дороги с линией разметки" },
  "ch-09": { src: "/content/scenarios/lane-situation.svg", alt: "Два автомобиля движутся по полосам дороги с линией разметки" },
  "ch-10": { src: "/content/scenarios/weather-situation.svg", alt: "Автомобиль движется по мокрой дороге при ограниченной видимости" },
  "ch-11": { src: "/content/scenarios/overtake-situation.svg", alt: "Автомобиль приближается к участку дороги с ограниченной видимостью и встречным движением" },
  "ch-12": { src: "/content/scenarios/parking-situation.svg", alt: "Автомобиль у края проезжей части рядом с запрещающим остановку знаком" },
  "ch-13": { src: "/content/scenarios/equal-intersection.svg", alt: "Два автомобиля подъезжают с разных направлений к равнозначному перекрёстку" },
  "ch-14": { src: "/content/scenarios/pedestrian-crossing.svg", alt: "Автомобиль приближается к нерегулируемому пешеходному переходу, пешеход пересекает дорогу" },
  "ch-18": { src: "/content/scenarios/bus-stop.svg", alt: "Автобус отъезжает от обозначенной остановки, рядом движется легковой автомобиль" },
  "ch-22": { src: "/content/scenarios/passenger-safety.svg", alt: "В салоне автомобиля пассажир пристёгнут ремнём безопасности" },
  "ch-tech": { src: "/content/scenarios/vehicle-condition.svg", alt: "Схематичный автомобиль и детали, которые водитель проверяет перед поездкой" },
};
const chapters = baseChapters.map((chapter) => {
  const addedQuestions = scenarioQuestions.filter((item) => item.chapterId === chapter.id);
  const addedMaterials = expandedMaterials.filter((item) => item.chapterId === chapter.id);
  const illustration = chapterTestIllustrations[chapter.id];
  const illustratedQuestions = illustration
    ? chapter.questions.map((item) => item.image ? item : {
        ...item,
        image: {
          ...illustration,
          source: "Авторская учебная схема; иллюстрация дорожного контекста вопроса",
          width: 640,
          height: 420,
        },
      })
    : chapter.questions;
  if (addedQuestions.length === 0 && addedMaterials.length === 0 && illustratedQuestions === chapter.questions) return chapter;

  const oldTestCount = chapter.test.questionIds.length;
  const newTestCount = oldTestCount + addedQuestions.length;
  const passingRatio = oldTestCount > 0 ? chapter.test.passingScore / oldTestCount : 0;
  return {
    ...chapter,
    materials: [...chapter.materials, ...addedMaterials],
    questions: [...illustratedQuestions, ...addedQuestions],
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
