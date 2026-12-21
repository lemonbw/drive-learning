import styles from "./ui.module.css";

interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showLabel = false,
  className,
}: ProgressBarProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const safeValue = Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0;
  const percent = safeMax > 0 ? (safeValue / safeMax) * 100 : 0;
  return (
    <div className={[styles.progressWrap, className].filter(Boolean).join(" ")}>
      <div className={styles.progress} role="progressbar" aria-valuenow={safeValue} aria-valuemin={0} aria-valuemax={safeMax} aria-label={label}>
        <span style={{ width: `${percent}%` }} />
      </div>
      {showLabel && <span className={styles.progressLabel}>{safeValue}/{safeMax}</span>}
    </div>
  );
}
