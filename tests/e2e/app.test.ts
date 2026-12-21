import { test, expect } from "@playwright/test";

test.use({ baseURL: "http://localhost:3000" });

test.describe("Первый запуск и навигация", () => {
  test("главная страница загружается и показывает прогресс", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/DriveLearning/);
    await expect(page.getByRole("heading", { name: /Подготовка к экзамену категории B/ })).toBeVisible();
    await expect(page.getByText(/Офлайн-first/).first()).toBeVisible();
  });

  test("переход между страницами работает", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Каталог/ }).first().click();
    await expect(page).toHaveURL(/\/catalog/);
    await expect(page.getByRole("heading", { name: /Главы курса/ })).toBeVisible();

    await page.getByRole("link", { name: /Статистика/ }).first().click();
    await expect(page).toHaveURL(/\/statistics/);

    await page.getByRole("link", { name: /Настройки/ }).first().click();
    await expect(page).toHaveURL(/\/settings/);
  });
});

test.describe("Изучение главы", () => {
  test("просмотр главы по прямому URL", async ({ page }) => {
    await page.goto("/study/ch-01");
    await expect(page.getByRole("heading", { name: /Общие положения/ })).toBeVisible();
    await expect(page.getByText(/правостороннему/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Тест главы/ })).toBeVisible();
  });

  test("каталог показывает главы", async ({ page }) => {
    await page.goto("/catalog");
    await expect(page.getByRole("heading", { name: /Главы курса/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Общие положения/ }).first()).toBeVisible();
  });
});

test.describe("Ошибки и повторение", () => {
  test("страница ошибок загружается", async ({ page }) => {
    await page.goto("/mistakes");
    await expect(page.getByRole("heading", { name: /Вопросы, на которые вы ошиблись/ })).toBeVisible();
  });

  test("страница повторения загружается", async ({ page }) => {
    await page.goto("/review");
    await expect(page.getByRole("heading", { name: /Вопросы к повторению/ })).toBeVisible();
  });
});

test.describe("Экзаменационный режим", () => {
  test("страница экзамена загружается и показывает параметры", async ({ page }) => {
    await page.goto("/exam");
    await expect(page.getByRole("heading", { name: /Теоретический экзамен категории B/ })).toBeVisible();
    await expect(page.getByText(/40 вопросов, 40 минут/).first()).toBeVisible();
    await expect(page.getByText(/32/).first()).toBeVisible();
  });
});

test.describe("Сохранение прогресса при перезагрузке", () => {
  test("страница статистики загружается после перезагрузки", async ({ page }) => {
    await page.goto("/statistics");
    await expect(page.getByRole("heading", { name: /Ваш прогресс/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: /Ваш прогресс/ })).toBeVisible();
  });
});

test.describe("Экспорт и импорт", () => {
  test("экспорт создаёт JSON-файл", async ({ page }) => {
    const downloadPromise = page.waitForEvent("download");
    await page.goto("/settings");
    await page.getByRole("button", { name: /Экспортировать JSON/ }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.json$/);
  });
});

test.describe("Мобильная навигация", () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test("нижняя навигация отображается на мобильном", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByLabel("Мобильная навигация")).toBeVisible();
  });
});
