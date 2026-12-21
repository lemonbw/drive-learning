"use client";

import styles from "./ui.module.css";

const options = [
  { value: 0, label: "Ничего не помню" },
  { value: 1, label: "С трудом" },
  { value: 2, label: "Довольно уверенно" },
  { value: 3, label: "Очень уверенно" },
] as const;

interface ConfidencePickerProps {
  value: 0 | 1 | 2 | 3;
  onChange: (value: 0 | 1 | 2 | 3) => void;
  label?: string;
}

export function ConfidencePicker({ value, onChange, label = "Насколько уверен?" }: ConfidencePickerProps) {
  return (
    <fieldset className={styles.confidence}>
      <legend>{label}</legend>
      <div className={styles.confidenceOptions}>
        {options.map((option) => (
          <label key={option.value} className={value === option.value ? styles.confidenceSelected : undefined}>
            <input
              type="radio"
              name="confidence"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}