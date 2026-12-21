"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useProgress } from "@/app/providers";
import { course } from "@/content/course";
import type { Question } from "@/entities/models";
import { createId, gradeQuestion } from "@/domain/questions";
import { getChapterProgress } from "@/domain/progress";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { ChoiceList } from "@/shared/ui/ChoiceList";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import { Spinner } from "@/shared/ui/Spinner";
import styles from "./test.module.css";

interface Result {
  question: Question;
  selected: string[];
  correct: boolean;
}

export default function ChapterTestPage() {
  const params = useParams<{ chapterId: string }>();
  const chapterId = params?.chapterId;
  const { state, hydrated, answerQuestion, finishChapterTest } = useProgress();
  const chapter = useMemo(
    () => course.chapters.find((item) => item.id === chapterId),
    [chapterId],
  );
  const questions = useMemo(
    () => (chapter ? chapter.test.questionIds.map((id) => chapter.questions.find((q) => q.id === id)).filter((q): q is Question => Boolean(q)) : []),
    [chapter],
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [graded, setGraded] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [finished, setFinished] = useState(false);
  const [attemptId] = useState(() => createId("chapter-test"));

  if (!chapterId) return <Spinner label="Загрузка теста..." />;
  if (!chapter || questions.length === 0) {
    return (
      <div className="container-narrow">
        <h1>Тест недоступен</h1>
        <p className="muted">Для этой главы нет проверенных вопросов.</p>
        <LinkButton href="/catalog" variant="secondary">
          В каталог
        </LinkButton>
      </div>
    );
  }

  if (finished) {
    const score = results.filter((item) => item.correct).length;
    const passed = score >= chapter.test.passingScore;
    return (
      <div className="container-narrow">
        <Card>
          <div className="spread">
            <h1>Тест главы завершён</h1>
            <Badge tone={passed ? "success" : "warning"}>{passed ? "Зачтено" : "Не зачтено"}</Badge>
          </div>
          <p className={styles.resultScore}>
            {score} из {questions.length}
          </p>
          <ProgressBar value={score} max={questions.length} label="Результат" />
          <p className="muted">
            Проходной балл: {chapter.test.passingScore} из {questions.length}.{" "}
            {passed ? "Хорошо, повторите материал через интервал повторения." : "Повторите слабые темы и попробуйте снова."}
          </p>
          <div className="row">
            <LinkButton href={`/test/${chapter.id}`}>Пройти снова</LinkButton>
            <LinkButton href={`/study/${chapter.id}`} variant="secondary">
              К материалу
            </LinkButton>
            <LinkButton href="/catalog" variant="ghost">
              Каталог
            </LinkButton>
          </div>
        </Card>

        <section className={styles.review}>
          <h2>Разбор ответов</h2>
          {results.map((item) => (
            <Card key={item.question.id} className={styles.resultItem}>
              <div className="spread">
                <h3>{item.question.prompt}</h3>
                <Badge tone={item.correct ? "success" : "danger"}>{item.correct ? "Верно" : "Неверно"}</Badge>
              </div>
              <ChoiceList
                options={item.question.options}
                selected={item.selected}
                multi={item.question.correctOptionIds.length > 1}
                onToggle={() => undefined}
                disabled
                correctOptionIds={item.question.correctOptionIds}
                showFeedback
                optionExplanations={item.question.optionExplanations}
              />
              <p className="muted small">{item.question.explanation}</p>
            </Card>
          ))}
        </section>
      </div>
    );
  }

  const question = questions[index];
  if (!question) return <Spinner label="Загрузка вопроса..." />;
  const grade = gradeQuestion(question, selected);
  const info = hydrated && state ? getChapterProgress(chapter, state) : undefined;

  return (
    <div className="container-narrow">
      <div className="spread">
        <Link href={`/study/${chapter.id}`}>← Материал</Link>
        <Badge>
          Вопрос {index + 1} из {questions.length}
        </Badge>
      </div>

      <ProgressBar value={index + (graded ? 1 : 0)} max={questions.length} label="Прогресс теста" />

      <Card className={styles.testCard}>
        <div className="row">
          <Badge tone="accent">{question.category}</Badge>
          {info?.testScore !== undefined && (
            <Badge>
              Предыдущий тест: {info.testScore}/{info.testTotal}
            </Badge>
          )}
        </div>
        <h1>{question.prompt}</h1>
        {question.image && (
          <figure className={styles.figure}>
            <Image src={question.image.src} alt={question.image.alt} width={480} height={360} unoptimized />
            <figcaption className="tiny muted">{question.image.source}</figcaption>
          </figure>
        )}

        <ChoiceList
          options={question.options}
          selected={selected}
          multi={question.correctOptionIds.length > 1}
          onToggle={setSelected}
          disabled={graded}
          correctOptionIds={graded ? question.correctOptionIds : undefined}
          showFeedback={graded}
          optionExplanations={question.optionExplanations}
        />

        {graded ? (
          <div className={styles.feedback}>
            <Badge tone={grade.correct ? "success" : "danger"}>{grade.correct ? "Верно" : "Неверно"}</Badge>
            <p>{question.explanation}</p>
            <Button onClick={() => {
              if (index < questions.length - 1) {
                setIndex((value) => value + 1);
                setSelected([]);
                setGraded(false);
              } else {
                const score = results.filter((item) => item.correct).length;
                const passed = score >= chapter.test.passingScore;
                finishChapterTest(chapter.id, attemptId, score, questions.length, passed);
                setFinished(true);
              }
            }}>
              {index < questions.length - 1 ? "Далее" : "Завершить тест"}
            </Button>
          </div>
        ) : (
          <Button onClick={() => {
            if (selected.length === 0) return;
            const result: Result = { question, selected, correct: grade.correct };
            setResults((value) => [...value, result]);
            setGraded(true);
            answerQuestion(question, selected, "chapter-test");
          }} disabled={selected.length === 0 || !hydrated}>
            Проверить ответ
          </Button>
        )}
      </Card>

      <div className="row small muted">
        <span>Правильных в текущей попытке: {results.filter((item) => item.correct).length}</span>
        <span>Проходной: {chapter.test.passingScore}</span>
      </div>
    </div>
  );
}