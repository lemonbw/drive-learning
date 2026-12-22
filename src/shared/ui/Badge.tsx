import type { ReactNode } from "react";
import styles from "./ui.module.css";

type Tone = "neutral" | "success" | "danger" | "warning" | "accent";

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", children, className }: BadgeProps) {
  return <span className={[styles.badge, styles[tone], className].filter(Boolean).join(" ")}>{children}</span>;
}
