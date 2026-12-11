import { test, expect } from '@playwright/test';

test.describe('Публичный портал', () => {
  test('главная страница отображает ключевые блоки и переход в кабинет', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Профессиональные конкурсы, отраслевой рейтинг и региональные награды/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Направления работы портала' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Номинации конкурса «Лучший по профессии»' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Отраслевой рейтинг специалистов региона' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Войти в кабинет →' })).toBeVisible();
  });

  test('проверка статуса заявки по номеру', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Номер заявки').fill('REQ-2026-0418');
    await page.getByRole('button', { name: 'Проверить' }).click();
    await expect(page.getByText(/REQ-2026-0418:/)).toBeVisible();
  });

  test('переход к авторизации заявителя', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Войти в кабинет →' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /Вход в личный кабинет заявителя/ })).toBeVisible();
  });
});
