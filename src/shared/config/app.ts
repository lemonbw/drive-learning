export const examConfig = {
  questionCount: 40,
  timeLimitSec: 40 * 60,
  passingScore: 32,
  oneCorrectAnswer: true,
  sequential: true,
  showExplanationsUntilFinish: false,
  sourceIds: ["src-862-app3-16", "src-862-app3-17", "src-862-app3-20", "src-862-app3-23"],
  sourceNote:
    "Параметры проверены по Приложению 3 к приказу МВД РК от 02.12.2014 № 862 (пп. 16, 17, 20, 23), проверка 2026-12-21.",
} as const;

export const appConfig = {
  name: "DriveLearning",
  supportedLanguage: "ru" as const,
  maxImportBytes: 5 * 1024 * 1024,
  storageDbName: "drive-learning",
  storageSchemaVersion: 1,
  defaultReviewLimit: 15,
  maxReviewLimit: 40,
};