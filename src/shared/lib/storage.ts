import type {
  AnswerRecord,
  AppState,
  ChapterProgress,
  ExamAttempt,
  LearningSession,
  QuestionProgress,
} from "@/entities/progress";
import { APP_SCHEMA_VERSION } from "@/entities/progress";
import { parseAppState, serializeAppState } from "@/domain/importExport";
import { transactionDone, requestToPromise } from "@/shared/lib/idb";
import { appConfig } from "@/shared/config/app";

const CONTENT_VERSION_FALLBACK = "2026.12.1";

const DB_NAME = appConfig.storageDbName;
const DB_VERSION = appConfig.storageSchemaVersion;

const STORE_META = "meta";
const STORE_CHAPTER_PROGRESS = "chapterProgress";
const STORE_QUESTION_PROGRESS = "questionProgress";
const STORE_ANSWER_HISTORY = "answerHistory";
const STORE_EXAM_RESULTS = "examResults";
const STORE_CURRENT_EXAM = "currentExam";
const STORE_LEARNING_SESSIONS = "learningSessions";
const STORE_SETTINGS = "settings";

let dbPromise: Promise<IDBDatabase> | null = null;

function createStores(database: IDBDatabase): void {
  if (!database.objectStoreNames.contains(STORE_META)) {
    database.createObjectStore(STORE_META, { keyPath: "key" });
  }
  if (!database.objectStoreNames.contains(STORE_CHAPTER_PROGRESS)) {
    database.createObjectStore(STORE_CHAPTER_PROGRESS, { keyPath: "chapterId" });
  }
  if (!database.objectStoreNames.contains(STORE_QUESTION_PROGRESS)) {
    database.createObjectStore(STORE_QUESTION_PROGRESS, { keyPath: "questionId" });
  }
  if (!database.objectStoreNames.contains(STORE_ANSWER_HISTORY)) {
    database.createObjectStore(STORE_ANSWER_HISTORY, { keyPath: "id" });
  }
  if (!database.objectStoreNames.contains(STORE_EXAM_RESULTS)) {
    database.createObjectStore(STORE_EXAM_RESULTS, { keyPath: "id" });
  }
  if (!database.objectStoreNames.contains(STORE_CURRENT_EXAM)) {
    database.createObjectStore(STORE_CURRENT_EXAM, { keyPath: "id" });
  }
  if (!database.objectStoreNames.contains(STORE_LEARNING_SESSIONS)) {
    database.createObjectStore(STORE_LEARNING_SESSIONS, { keyPath: "id" });
  }
  if (!database.objectStoreNames.contains(STORE_SETTINGS)) {
    database.createObjectStore(STORE_SETTINGS, { keyPath: "key" });
  }
}

export function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Браузер не поддерживает IndexedDB. Прогресс не может быть сохранён."));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      createStores(database);
      const tx = request.transaction!;
      const meta = tx.objectStore(STORE_META);
      const schema = meta.put({ key: "schemaVersion", value: DB_VERSION });
      void schema;
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Не удалось открыть хранилище прогресса."));
    request.onblocked = () => reject(new Error("Хранилище прогресса занято другим окном. Закройте его и повторите."));
  });

  return dbPromise;
}

async function withDatabase<T>(operation: (database: IDBDatabase) => Promise<T>): Promise<T> {
  const database = await openDatabase();
  return operation(database);
}

async function getAll<T>(database: IDBDatabase, storeName: string): Promise<T[]> {
  const transaction = database.transaction(storeName, "readonly");
  const request = transaction.objectStore(storeName).getAll() as IDBRequest<T[]>;
  const [result] = await Promise.all([requestToPromise(request), transactionDone(transaction)]);
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseChapterProgress(value: unknown): ChapterProgress {
  if (!isRecord(value) || typeof value.chapterId !== "string" || !Array.isArray(value.readBlockIds)) {
    throw new Error("Повреждённая запись прогресса главы.");
  }
  return value as unknown as ChapterProgress;
}

function parseQuestionProgress(value: unknown): QuestionProgress {
  if (!isRecord(value) || typeof value.questionId !== "string" || typeof value.answerCount !== "number") {
    throw new Error("Повреждённая запись прогресса вопроса.");
  }
  return value as unknown as QuestionProgress;
}

function parseAnswer(value: unknown): AnswerRecord {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.questionId !== "string") {
    throw new Error("Повреждённая запись истории ответов.");
  }
  return value as unknown as AnswerRecord;
}

function parseExamAttempt(value: unknown): ExamAttempt {
  if (!isRecord(value) || typeof value.id !== "string" || !Array.isArray(value.answers)) {
    throw new Error("Повреждённая запись экзамена.");
  }
  return value as unknown as ExamAttempt;
}

function parseSession(value: unknown): LearningSession {
  if (!isRecord(value) || typeof value.id !== "string" || !Array.isArray(value.questionIds)) {
    throw new Error("Повреждённая запись занятия.");
  }
  return value as unknown as LearningSession;
}

export async function loadState(): Promise<AppState | null> {
  try {
    return await withDatabase(async (database) => {
      const meta = await getAll<{ key: string; value: unknown }>(database, STORE_META);
      const schemaEntry = meta.find((entry) => entry.key === "schemaVersion");
      if (schemaEntry && schemaEntry.value !== DB_VERSION) {
        throw new Error("Версия схемы хранилища не совпадает. Прогресс не был изменён.");
      }

      const [chapterRows, questionRows, answerRows, examRows, currentExamRows, sessionRows, settingRows] = await Promise.all([
        getAll<ChapterProgress>(database, STORE_CHAPTER_PROGRESS),
        getAll<QuestionProgress>(database, STORE_QUESTION_PROGRESS),
        getAll<AnswerRecord>(database, STORE_ANSWER_HISTORY),
        getAll<ExamAttempt>(database, STORE_EXAM_RESULTS),
        getAll<ExamAttempt>(database, STORE_CURRENT_EXAM),
        getAll<LearningSession>(database, STORE_LEARNING_SESSIONS),
        getAll<{ key: string; value: unknown }>(database, STORE_SETTINGS),
      ]);

      const chapterProgress: Record<string, ChapterProgress> = {};
      for (const row of chapterRows) chapterProgress[row.chapterId] = parseChapterProgress(row);
      const questionProgress: Record<string, QuestionProgress> = {};
      for (const row of questionRows) questionProgress[row.questionId] = parseQuestionProgress(row);

      const settingsEntry = settingRows.find((entry) => entry.key === "app");
      let settingsFromDb: AppState["settings"] | null = null;
      if (settingsEntry && typeof settingsEntry.value === "object" && settingsEntry.value !== null) {
        settingsFromDb = settingsEntry.value as AppState["settings"];
      }
      // Fallback: тема из localStorage, если IndexedDB не вернул настройки.
      const themeFromLocal =
        typeof localStorage !== "undefined" ? localStorage.getItem("drive-learning-theme") : null;
      const settings: AppState["settings"] =
        settingsFromDb
          ? {
              theme: settingsFromDb.theme === "dark" ? "dark" : "light",
              reviewLimit:
                typeof settingsFromDb.reviewLimit === "number" && settingsFromDb.reviewLimit > 0
                  ? settingsFromDb.reviewLimit
                  : 15,
              reduceMotion: Boolean(settingsFromDb.reduceMotion),
            }
          : {
              theme: (themeFromLocal === "dark" ? "dark" : "light") as "light" | "dark",
              reviewLimit: 15,
              reduceMotion: false,
            };

      const contentVersion =
        meta.find((entry) => entry.key === "contentVersion")?.value ?? CONTENT_VERSION_FALLBACK;

      return {
        schemaVersion: APP_SCHEMA_VERSION,
        contentVersion: typeof contentVersion === "string" ? contentVersion : CONTENT_VERSION_FALLBACK,
        settings,
        chapterProgress,
        questionProgress,
        answerHistory: answerRows.map(parseAnswer),
        examResults: examRows.map(parseExamAttempt),
        currentExamAttempt: currentExamRows.length > 0 ? parseExamAttempt(currentExamRows[0]) : undefined,
        learningSessions: sessionRows.map(parseSession),
      };
    });
  } catch (error) {
    console.error("Не удалось загрузить прогресс:", error);
    return null;
  }
}

export async function saveState(state: AppState): Promise<void> {
  await withDatabase(async (database) => {
    const transaction = database.transaction(
      [
        STORE_CHAPTER_PROGRESS,
        STORE_QUESTION_PROGRESS,
        STORE_ANSWER_HISTORY,
        STORE_EXAM_RESULTS,
        STORE_CURRENT_EXAM,
        STORE_LEARNING_SESSIONS,
        STORE_SETTINGS,
        STORE_META,
      ],
      "readwrite",
    );

    const chapterStore = transaction.objectStore(STORE_CHAPTER_PROGRESS);
    const questionStore = transaction.objectStore(STORE_QUESTION_PROGRESS);
    const answerStore = transaction.objectStore(STORE_ANSWER_HISTORY);
    const examStore = transaction.objectStore(STORE_EXAM_RESULTS);
    const currentExamStore = transaction.objectStore(STORE_CURRENT_EXAM);
    const sessionStore = transaction.objectStore(STORE_LEARNING_SESSIONS);
    const settingsStore = transaction.objectStore(STORE_SETTINGS);
    const metaStore = transaction.objectStore(STORE_META);

    chapterStore.clear();
    questionStore.clear();
    answerStore.clear();
    examStore.clear();
    currentExamStore.clear();
    for (const value of Object.values(state.chapterProgress)) chapterStore.put(value);
    for (const value of Object.values(state.questionProgress)) questionStore.put(value);
    for (const answer of state.answerHistory) answerStore.put(answer);
    for (const attempt of state.examResults) examStore.put(attempt);
    if (state.currentExamAttempt) currentExamStore.put(state.currentExamAttempt);
    for (const session of state.learningSessions) sessionStore.put(session);
    settingsStore.put({ key: "app", value: state.settings });
    metaStore.put({ key: "schemaVersion", value: DB_VERSION });
    metaStore.put({ key: "contentVersion", value: state.contentVersion });

    await transactionDone(transaction);
  });
}

export async function resetState(): Promise<void> {
  await withDatabase(async (database) => {
    const transaction = database.transaction(
      [
        STORE_CHAPTER_PROGRESS,
        STORE_QUESTION_PROGRESS,
        STORE_ANSWER_HISTORY,
        STORE_EXAM_RESULTS,
        STORE_CURRENT_EXAM,
        STORE_LEARNING_SESSIONS,
        STORE_SETTINGS,
        STORE_META,
      ],
      "readwrite",
    );
    for (const storeName of [
      STORE_CHAPTER_PROGRESS,
      STORE_QUESTION_PROGRESS,
      STORE_ANSWER_HISTORY,
      STORE_EXAM_RESULTS,
      STORE_CURRENT_EXAM,
      STORE_LEARNING_SESSIONS,
      STORE_SETTINGS,
      STORE_META,
    ]) {
      transaction.objectStore(storeName).clear();
    }
    await transactionDone(transaction);
  });
}

export async function exportState(state: AppState): Promise<string> {
  return JSON.stringify(serializeAppState(state), null, 2);
}

export async function importState(json: string): Promise<AppState> {
  const parsed = JSON.parse(json) as unknown;
  const state = parseAppState(parsed);
  await saveState(state);
  return state;
}
