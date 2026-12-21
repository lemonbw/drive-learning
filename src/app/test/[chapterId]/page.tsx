import { course } from "@/content/course";
import ChapterTestClient from "./ChapterTestClient";

export function generateStaticParams() {
  return course.chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export default function Page() {
  return <ChapterTestClient />;
}
