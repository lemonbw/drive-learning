import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { course, } from "../src/content/course";
import { sources } from "../src/content/sources";
import { examConfig } from "../src/shared/config/app";
import { validateCourseContent } from "../src/domain/contentValidation";

const root = resolve(process.cwd());

const result = validateCourseContent(course, sources);
const verifiedQuestions = course.chapters.flatMap((chapter) =>
  chapter.questions.filter((question) => question.status === "verified"),
);

const errors = result.errors;

const sourceIds = new Set(sources.map((source) => source.id));
const referencedSources = new Set(
  course.chapters.flatMap((chapter) => [
    ...chapter.sourceIds,
    ...chapter.questions.flatMap((question) => question.sourceIds),
    ...chapter.materials.flatMap((material) =>
      material.blocks.flatMap((blockItem) => blockItem.sourceIds ?? []),
    ),
  ]),
);
for (const sourceId of examConfig.sourceIds) referencedSources.add(sourceId);
const missingSources = [...referencedSources].filter((id) => !sourceIds.has(id));
const duplicateSourceIds = sources.length - new Set(sources.map((source) => source.id)).size;

const missingImages: string[] = [];
for (const chapter of course.chapters) {
  for (const question of chapter.questions) {
    if (question.image && !existsSync(resolve(root, "public", question.image.src.replace(/^\//, "")))) {
      missingImages.push(question.image.src);
    }
  }
  for (const material of chapter.materials) {
    for (const block of material.blocks) {
      if (block.src && !existsSync(resolve(root, "public", block.src.replace(/^\//, "")))) {
        missingImages.push(block.src);
      }
    }
  }
}

const examReady = verifiedQuestions.length >= examConfig.questionCount;

console.log("=== Контент-QA: DriveLearning ===");
console.log(`Версия контента: ${course.contentVersion}`);
console.log(`Глав: ${result.stats.chapters}`);
console.log(`Вопросов: ${result.stats.questions} (verified: ${result.stats.verifiedQuestions}, не verified: ${result.stats.nonVerifiedQuestions})`);
console.log(`Источников: ${sources.length}`);
console.log(`Вопросов для экзамена (нужно ${examConfig.questionCount}): ${verifiedQuestions.length} -> ${examReady ? "OK" : "НЕТ"}`);
console.log(`Экзамен: ${examConfig.questionCount} вопросов, ${examConfig.timeLimitSec / 60} мин, проходной ${examConfig.passingScore}`);
console.log(`Пропущенные источники: ${missingSources.length ? missingSources.join(", ") : "нет"}`);
console.log(`Дубли источников: ${duplicateSourceIds}`);
console.log(`Отсутствующие изображения: ${missingImages.length ? missingImages.join(", ") : "нет"}`);

if (result.warnings.length > 0) {
  console.log("\nПредупреждения:");
  for (const warning of result.warnings) console.log(`- [${warning.code}] ${warning.message} (${warning.path})`);
}
if (missingSources.length > 0) {
  errors.push({ level: "error", code: "MISSING_SOURCE", message: "Ссылка на несуществующий источник", path: missingSources.join(", ") });
}
if (duplicateSourceIds > 0) {
  errors.push({ level: "error", code: "DUPLICATE_SOURCE", message: "Дубли источников", path: "sources" });
}
if (missingImages.length > 0) {
  errors.push({ level: "error", code: "MISSING_IMAGE", message: "Отсутствуют файлы изображений", path: missingImages.join(", ") });
}
if (!examReady) {
  errors.push({ level: "error", code: "EXAM_POOL", message: "Меньше 40 проверенных вопросов для экзамена", path: "exam" });
}

if (result.stats.nonVerifiedQuestions > 0) {
  console.log("\nВнимание: есть непроверенные/устаревшие/отклонённые материалы. В активном обучении они не должны попадать.");
}

console.log(`\nИтог: ${errors.length === 0 && result.ok ? "OK" : "ОШИБКИ"}`);
if (errors.length > 0) {
  for (const error of errors) console.error(`- [${error.level}/${error.code}] ${error.message} (${error.path})`);
  process.exit(1);
}
