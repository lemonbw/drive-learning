import { Suspense } from "react";
import { ExamResultPage } from "./ExamResultPage";

export default function Page() {
  return (
    <Suspense fallback={<div className="container-narrow">Загрузка результата…</div>}>
      <ExamResultPage />
    </Suspense>
  );
}