"use client";

import type { ChangeEvent } from "react";
import { useMemo } from "react";
import type { Option } from "@/entities/models";
import { shuffle } from "@/domain/questions";
import styles from "./choice.module.css";

interface ChoiceListProps {
  options: Option[];
  selected: string[];
  multi: boolean;
  onToggle: (ids: string[]) => void;
  disabled?: boolean;
  correctOptionIds?: string[];
  showFeedback?: boolean;
  optionExplanations?: Record<string, string>;
}

export function ChoiceList({
  options,
  selected,
  multi,
  onToggle,
  disabled = false,
  correctOptionIds,
  showFeedback = false,
  optionExplanations,
}: ChoiceListProps) {
  const selectedSet = new Set(selected);
  const correctSet = new Set(correctOptionIds ?? []);

  const shuffledOptions = useMemo(() => shuffle([...options]), [options]);

  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend className="sr-only">Варианты ответа</legend>
      {shuffledOptions.map((option) => {
        const isSelected = selectedSet.has(option.id);
        const isCorrect = correctSet.has(option.id);
        const showState = showFeedback && correctOptionIds !== undefined;
        const stateClass = showState
          ? isCorrect
            ? styles.correct
            : isSelected
              ? styles.wrong
              : ""
          : "";
        return (
          <label key={option.id} className={[styles.option, isSelected && styles.selected, stateClass].filter(Boolean).join(" ")}>
            <input
              type={multi ? "checkbox" : "radio"}
              name="answer-option"
              checked={isSelected}
              onChange={(event: ChangeEvent<HTMLInputElement>) => {
                if (multi) {
                  const next = event.target.checked
                    ? [...selected, option.id]
                    : selected.filter((id) => id !== option.id);
                  onToggle(next);
                } else if (event.target.checked) {
                  onToggle([option.id]);
                }
              }}
              disabled={disabled}
            />
            <span>{option.text}</span>
          </label>
        );
      })}
      {showFeedback && correctOptionIds !== undefined && optionExplanations && (
        <div className={styles.explanations}>
          {options
            .filter((option) => selected.includes(option.id) || correctSet.has(option.id))
            .map((option) => (
              <p key={option.id} className={correctOptionIds?.[0] === option.id ? styles.explainCorrect : styles.explainWrong}>
                {optionExplanations[option.id] ?? ""}
              </p>
            ))}
        </div>
      )}
    </fieldset>
  );
}