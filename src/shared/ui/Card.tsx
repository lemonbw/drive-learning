import type { ReactNode } from "react";
import styles from "./ui.module.css";

interface CardProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}

export function Card({ children, className, as: Tag = "section" }: CardProps) {
  return <Tag className={[styles.card, className].filter(Boolean).join(" ")}>{children}</Tag>;
}