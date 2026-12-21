import { course } from "@/content/course";
import StudyChapterClient from "./StudyChapterClient";

export function generateStaticParams() {
  return course.chapters.map((chapter) => ({ chapterId: chapter.id }));
}

export default function Page() {
  return <StudyChapterClient />;
}
