import type { Course, Question, SourceRef } from "@/entities/models";

export interface ContentIssue {
  level: "error" | "warning";
  code: string;
  message: string;
  path: string;
}

export interface ContentValidationResult {
  ok: boolean;
  errors: ContentIssue[];
  warnings: ContentIssue[];
  stats: {
    chapters: number;
    questions: number;
    verifiedQuestions: number;
    nonVerifiedQuestions: number;
    sources: number;
  };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateQuestion(
  question: Question,
  sourceIds: Set<string>,
  issues: ContentIssue[],
) {
  const path = `questions:${question.id}`;
  if (!isNonEmptyString(question.id)) issues.push({ level: "error", code: "QUESTION_ID", message: "Пустой ID вопроса", path });
  if (!isNonEmptyString(question.prompt)) issues.push({ level: "error", code: "QUESTION_PROMPT", message: "Нет текста вопроса", path });
  if (question.options.length === 0) issues.push({ level: "error", code: "QUESTION_OPTIONS", message: "Нет вариантов ответа", path });
  if (question.correctOptionIds.length === 0) {
    issues.push({ level: "error", code: "QUESTION_ANSWER", message: "Нет правильного ответа", path });
  }
  for (const option of question.options) {
    if (!isNonEmptyString(option.id) || !isNonEmptyString(option.text)) {
      issues.push({ level: "error", code: "QUESTION_OPTION", message: "Некорректный вариант ответа", path: `${path}/options` });
    }
  }
  for (const correctId of question.correctOptionIds) {
    if (!question.options.some((option) => option.id === correctId)) {
      issues.push({ level: "error", code: "QUESTION_ANSWER_ID", message: `Правильный ответ не найден: ${correctId}`, path });
    }
  }
  if (!isNonEmptyString(question.explanation)) {
    issues.push({ level: "error", code: "QUESTION_EXPLANATION", message: "Нет объяснения правильного ответа", path });
  }
  for (const option of question.options) {
    if (!isNonEmptyString(question.optionExplanations[option.id])) {
      issues.push({ level: "error", code: "QUESTION_OPTION_EXPLANATION", message: `Нет объяснения варианта ${option.id}`, path });
    }
  }
  if (question.sourceIds.length === 0) {
    issues.push({ level: "error", code: "QUESTION_SOURCES", message: "Нет нормативного основания", path });
  }
  for (const sourceId of question.sourceIds) {
    if (!sourceIds.has(sourceId)) {
      issues.push({ level: "error", code: "QUESTION_SOURCE", message: `Источник не найден: ${sourceId}`, path });
    }
  }
  if (question.image && (!isNonEmptyString(question.image.alt) || !isNonEmptyString(question.image.source))) {
    issues.push({ level: "error", code: "QUESTION_IMAGE", message: "У изображения нет alt или источника", path });
  }
  if (question.lastVerifiedAt && Number.isNaN(Date.parse(question.lastVerifiedAt))) {
    issues.push({ level: "error", code: "QUESTION_DATE", message: "Некорректная дата проверки", path });
  }
  if (question.status === "verified" && question.lastVerifiedAt === undefined) {
    issues.push({ level: "error", code: "QUESTION_VERIFIED_DATE", message: "У verified-вопроса нет даты проверки", path });
  }
  if (question.correctOptionIds.length > 1 && question.type !== "multi") {
    issues.push({ level: "warning", code: "QUESTION_MULTI_TYPE", message: "Несколько правильных ответов при типе от одного", path });
  }
}

export function validateCourseContent(
  course: Course,
  sources: SourceRef[],
): ContentValidationResult {
  const issues: ContentIssue[] = [];
  const sourceIds = new Set(sources.map((source) => source.id));
  const chapterIds = new Set<string>();
  const materialIds = new Set<string>();
  const questionIds = new Set<string>();
  const optionIdsByQuestion = new Map<string, Set<string>>();
  const prompts = new Map<string, string>();
  let verifiedQuestions = 0;

  for (const chapter of course.chapters) {
    const chapterPath = `chapters:${chapter.id}`;
    if (chapterIds.has(chapter.id)) {
      issues.push({ level: "error", code: "DUPLICATE_CHAPTER", message: "Дублирующийся ID главы", path: chapterPath });
    }
    chapterIds.add(chapter.id);
    if (!isNonEmptyString(chapter.title) || !isNonEmptyString(chapter.summary)) {
      issues.push({ level: "error", code: "CHAPTER_TITLE", message: "У главы нет названия или описания", path: chapterPath });
    }
    if (chapter.materials.length === 0) {
      issues.push({ level: "warning", code: "CHAPTER_MATERIALS", message: "У главы нет учебных материалов", path: chapterPath });
    }
    if (chapter.questions.length === 0) {
      issues.push({ level: "warning", code: "CHAPTER_QUESTIONS", message: "У главы нет вопросов", path: chapterPath });
    }

    const materialIdsInChapter = new Set<string>();
    for (const material of chapter.materials) {
      if (materialIdsInChapter.has(material.id)) {
        issues.push({ level: "error", code: "DUPLICATE_MATERIAL", message: "Дублирующийся ID материала", path: `${chapterPath}/${material.id}` });
      }
      materialIdsInChapter.add(material.id);
      materialIds.add(material.id);
      if (material.blocks.length === 0) {
        issues.push({ level: "error", code: "MATERIAL_BLOCKS", message: "У материала нет блоков", path: `${chapterPath}/${material.id}` });
      }
      const blockIds = new Set<string>();
      for (const block of material.blocks) {
        if (blockIds.has(block.id)) {
          issues.push({ level: "error", code: "DUPLICATE_BLOCK", message: "Дублирующийся ID блока", path: `${chapterPath}/${material.id}/${block.id}` });
        }
        blockIds.add(block.id);
        if (block.kind === "image" && (!isNonEmptyString(block.alt) || !isNonEmptyString(block.imageSource))) {
          issues.push({ level: "error", code: "BLOCK_IMAGE", message: "У изображения блока нет alt или источника", path: `${chapterPath}/${material.id}/${block.id}` });
        }
      }
    }

    const testIds = new Set(chapter.test.questionIds);
    if (testIds.size !== chapter.test.questionIds.length) {
      issues.push({ level: "error", code: "CHAPTER_TEST_DUPLICATE", message: "В тесте главы есть дубли вопросов", path: chapterPath });
    }
    if (chapter.test.passingScore > chapter.test.questionIds.length) {
      issues.push({ level: "error", code: "CHAPTER_TEST_PASS", message: "Проходной балл больше количества вопросов", path: chapterPath });
    }

    for (const question of chapter.questions) {
      if (questionIds.has(question.id)) {
        issues.push({ level: "error", code: "DUPLICATE_QUESTION", message: "Дублирующийся ID вопроса", path: `questions:${question.id}` });
      }
      questionIds.add(question.id);
      if (!testIds.has(question.id)) {
        issues.push({ level: "warning", code: "QUESTION_NOT_IN_TEST", message: "Вопрос не включён в тест главы", path: `questions:${question.id}` });
      }
      if (!optionIdsByQuestion.has(question.id)) optionIdsByQuestion.set(question.id, new Set());
      for (const option of question.options) optionIdsByQuestion.get(question.id)?.add(option.id);
      validateQuestion(question, sourceIds, issues);
      if (question.status === "verified") {
        verifiedQuestions += 1;
        if (!question.lastVerifiedAt) {
          issues.push({ level: "error", code: "QUESTION_VERIFIED_DATE", message: "У verified-вопроса нет даты проверки", path: `questions:${question.id}` });
        }
      }
      const key = question.prompt.trim().toLowerCase();
      const previousPrompt = prompts.get(key);
      if (previousPrompt && previousPrompt !== question.id) {
        issues.push({ level: "warning", code: "DUPLICATE_PROMPT", message: "Похожий текст вопроса уже используется", path: `questions:${question.id}` });
      }
      prompts.set(key, question.id);
    }
  }

  for (const section of course.sections) {
    if (!isNonEmptyString(section.id)) issues.push({ level: "error", code: "SECTION_ID", message: "Пустой ID раздела", path: "sections" });
    for (const chapterId of section.chapterIds) {
      if (!chapterIds.has(chapterId)) {
        issues.push({ level: "error", code: "SECTION_CHAPTER", message: `Раздел ссылается на неизвестную главу: ${chapterId}`, path: `sections:${section.id}` });
      }
    }
  }

  const nonVerifiedQuestions = course.chapters.reduce(
    (sum, chapter) => sum + chapter.questions.filter((question) => question.status !== "verified").length,
    0,
  );

  const errors = issues.filter((issue) => issue.level === "error");
  return {
    ok: errors.length === 0,
    errors,
    warnings: issues.filter((issue) => issue.level === "warning"),
    stats: {
      chapters: course.chapters.length,
      questions: questionIds.size,
      verifiedQuestions,
      nonVerifiedQuestions,
      sources: sources.length,
    },
  };
}