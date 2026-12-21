"use client";

import { useState } from "react";
import Image from "next/image";
import { useProgress } from "@/app/providers";
import type { Question } from "@/entities/models";
import { gradeQuestion } from "@/domain/questions";
import { Button, LinkButton } from "@/shared/ui/Button";
import { Badge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { ChoiceList } from "@/shared/ui/ChoiceList";
import { ConfidencePicker } from "@/shared/ui/ConfidencePicker";
import { Notice } from "@/shared/ui/Notice";
import { ProgressBar } from "@/shared/ui/ProgressBar";
import styles from "./review-session.module.css";

interface ReviewSessionProps {
  questions: Question[];
  onClose: () => void;
}

export function ReviewSession({ questions, onClose }: ReviewSessionProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [graded, setGraded] = useState(false);
  const [confidence, setConfidence] = useState<0 | 1 | 2 | 3>(2);
  const [results, setResults] = useState<Array<{ question: Question; selected: string[]; correct: boolean }>>([]);
  const [finished, setFinished] = useState(false);
  const { answerQuestion } = useProgress();

  const question = questions[index];
  if (!question) return null;

  const grade = gradeQuestion(question, selected);

  function answerNext() {
    answerQuestion(question!, selected, "review", confidence);
    const correct = grade.correct;
    setResults((value) => [...value, { question: question!, selected, correct }]);
    if (index < questions.length - 1) {
      setIndex((value) => value + 1);
      setSelected([]);
      setGraded(false);
      setConfidence(2);
    } else {
      setFinished(true);
    }
  }

  if (finished) {
    const score = results.filter((item) => item.correct).length;
    return (
      <div className={styles.wrap}>
        <Card>
          <div className="spread">
            <h1>Повторение завершено</h1>
            <Badge tone={score >= questions.length ? "success" : "warning"}>
              {score} из {questions.length}
            </Badge>
          </div>
          <ProgressBar value={score} max={questions.length} label="Результат" />
          <p className="muted">
            Правильных ответов: {score}. Пропущенные вопросы будут попасть в следующий повтор с интервалом 1 день.
          </p>
          <div className="row">
            <Button onClick={onClose}>К повторению</Button>
            <LinkButton href="/catalog" variant="secondary">
              Каталог
            </LinkButton>
          </div>
        </Card>
        <section className={styles.breakdown}>
          <h2>Разбор</h2>
          {results.map((item) => (
            <Card key={item.question.id} className={styles.item}>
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

  return (
    <div className={styles.wrap}>
      <div className="spread">
        <Button variant="ghost" onClick={onClose}>
          ← Прервать
        </Button>
        <Badge>
          Вопрос {index + 1} из {questions.length}
        </Badge>
      </div>
      <ProgressBar value={index + (graded ? 1 : 0)} max={questions.length} label="Прогресс повторения" />
      <Card className={styles.card}>
        <div className="row">
          <Badge tone="accent">{question.category}</Badge>
          <Badge>{question.chapterId}</Badge>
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
            <ConfidencePicker value={confidence} onChange={setConfidence} />
            <Button onClick={answerNext}>
              {index < questions.length - 1 ? "Далее" : "Завершить"}
            </Button>
          </div>
        ) : (
          <Button
            onClick={() => setGraded(true)}
            disabled={selected.length === 0}
          >
            Проверить ответ
          </Button>
        )}
      </Card>
      <Notice>
        Интервал повторения зависит от уверенности: ошибочный ответ возвращает вопрос к повторению примерно через 10 минут,
        верный — к интервалу 1/3/7/14/30/60/90/180/365 дней.
      </Notice>
    </div>
  );
}