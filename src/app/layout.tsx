import type { Metadata, Viewport } from "next";
import { ProgressProvider as Providers } from "./providers";
import { ServiceWorkerRegistration } from "./service-worker-registration";
import { AppShell } from "./app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "DriveLearning — подготовка к экзамену ПДД Казахстана",
  description:
    "Персональная офлайн-платформа подготовки к теоретическому экзамену категории B по Правилам дорожного движения Республики Казахстан.",
  applicationName: "DriveLearning",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#1769a8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <Providers>
          <ServiceWorkerRegistration />
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}