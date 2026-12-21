export type ContentStatus = "draft" | "needs-review" | "verified" | "outdated" | "rejected";

export type QuestionType = "single" | "multi" | "scenario" | "sign" | "marking";

export type Confidence = 0 | 1 | 2 | 3;

export interface SourceRef {
  id: string;
  document: string;
  documentNumber: string;
  article: string;
  paragraph?: string;
  appendix?: string;
  url: string;
  retrievedAt: string;
  checkedAt: string;
  /** Date of the consolidated legal text, separate from the date we reviewed it. */
  editionDate?: string;
  status: "verified" | "needs-review" | "outdated";
  note?: string;
  version: string;
}

export interface Option {
  id: string;
  text: string;
  image?: string;
}

export interface QuestionImage {
  src: string;
  alt: string;
  source: string;
  width?: number;
  height?: number;
}

export interface Question {
  id: string;
  chapterId: string;
  category: string;
  type: QuestionType;
  prompt: string;
  image?: QuestionImage;
  options: Option[];
  correctOptionIds: string[];
  explanation: string;
  optionExplanations: Record<string, string>;
  sourceIds: string[];
  difficulty: 1 | 2 | 3 | 4 | 5;
  status: ContentStatus;
  lastVerifiedAt: string;
  version: string;
  tags?: string[];
}

export interface TableRow {
  header?: string[];
  cells?: string[];
}

export interface MaterialBlock {
  id: string;
  kind:
    | "paragraph"
    | "list"
    | "table"
    | "image"
    | "example"
    | "workedExample"
    | "check"
    | "note"
    | "selfExplanation";
  title?: string;
  paragraphs?: string[];
  items?: string[];
  rows?: TableRow[];
  src?: string;
  alt?: string;
  imageSource?: string;
  caption?: string;
  text?: string;
  sourceIds?: string[];
}

export interface Material {
  id: string;
  chapterId: string;
  title: string;
  blocks: MaterialBlock[];
}

export interface Chapter {
  id: string;
  sectionId: string;
  order: number;
  title: string;
  summary: string;
  sourceIds: string[];
  materials: Material[];
  questions: Question[];
  test: {
    questionIds: string[];
    passingScore: number;
    timeLimitMin?: number;
  };
  status: ContentStatus;
  lastVerifiedAt: string;
  version: string;
}

export interface Section {
  id: string;
  order: number;
  title: string;
  description: string;
  chapterIds: string[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  language: "ru";
  country: "KZ";
  category: "B";
  contentVersion: string;
  updatedAt: string;
  sections: Section[];
  chapters: Chapter[];
}
