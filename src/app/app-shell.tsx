"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useProgress } from "@/app/providers";
import { useNow } from "@/shared/lib/useNow";
import { Button, LinkButton } from "@/shared/ui/Button";
import styles from "./app-shell.module.css";

const nav = [
  { href: "/", label: "Главная", mobileLabel: "Главная" },
  { href: "/catalog", label: "Каталог", mobileLabel: "Каталог" },
  { href: "/review", label: "Повторение", mobileLabel: "Повтор." },
  { href: "/exam", label: "Экзамен", mobileLabel: "Экзамен" },
  { href: "/statistics", label: "Статистика", mobileLabel: "Стат." },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, hydrated, updateSettings } = useProgress();
  const now = useNow();
  const due = state && now > 0
    ? Object.values(state.questionProgress).filter(
        (item) => item.nextReviewAt && new Date(item.nextReviewAt).getTime() <= now,
      ).length
    : 0;

  return (
    <div className={styles.app}>
      <a href="#main" className="sr-only">
        Перейти к содержанию
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand} aria-label="DriveLearning — главная">
            <Image src="/logo.svg" alt="" className={styles.logoImg} aria-hidden="true" width={40} height={40} />
            <span>
              <strong>DriveLearning</strong>
              <span className={styles.brandSub}>ПДД Казахстана · категория B</span>
            </span>
          </Link>
          <nav className={styles.desktopNav} aria-label="Основная навигация">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={pathname === item.href || pathname.startsWith(`${item.href}/`) ? styles.activeLink : undefined}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/mistakes">Мои ошибки</Link>
          </nav>
          <div className={styles.headerActions}>
            {hydrated && due > 0 ? (
              <span className={`badge badge-accent ${styles.dueBadge}`}>К повторению: {due}</span>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => updateSettings({ theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" })}
            >
              Тема
            </Button>
            <LinkButton href="/settings" variant="secondary" size="sm">
              Настройки
            </LinkButton>
          </div>
        </div>
      </header>
      <main id="main" className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>DriveLearning · офлайн-first обучение</span>
          <span className={styles.footerNote}>
            Тренировочные вопросы собственные, не являются официальными тестами МВД. Правила и экзамен проверены по ПДД
            (приказ № 534) и Приложению 3 к приказу № 862.
          </span>
        </div>
      </footer>
      <nav className={styles.mobileNav} aria-label="Мобильная навигация">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-label={item.label}
            className={pathname === item.href || pathname.startsWith(`${item.href}/`) ? styles.activeMobile : undefined}
          >
            {item.mobileLabel}
          </Link>
        ))}
      </nav>
    </div>
  );
}
