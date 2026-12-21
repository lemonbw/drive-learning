import type { ReactNode } from "react";
import styles from "./ui.module.css";

type Tone = "neutral" | "success" | "danger" | "warning";

interface NoticeProps {
  tone?: Tone;
  title?: string;
  children: ReactNode;
}

export function Notice({ tone = "neutral", title, children }: NoticeProps) {
  return (
    <div className={[styles.notice, styles[tone]].filter(Boolean).join(" ")} role="note">
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}