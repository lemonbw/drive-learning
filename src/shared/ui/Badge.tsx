import type { ReactNode } from "react";
import styles from "./ui.module.css";

type Tone = "neutral" | "success" | "danger" | "warning" | "accent";

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
}

export function Badge({ tone = "neutral", children }: BadgeProps) {
  return <span className={[styles.badge, styles[tone]].filter(Boolean).join(" ")}>{children}</span>;
}