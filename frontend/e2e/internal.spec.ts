import { test, expect } from '@playwright/test';

test.describe('Внутренний контур МПИН', () => {
  test('авторизация и просмотр очереди заявок', async ({ page }) => {
    await page.goto('/login/internal');
    await page.getByLabel('Логин').fill('mpin');
    await page.getByLabel('Пароль').fill('mpin123');
    await page.getByRole('button', { name: 'Войти в систему' }).click();

    await expect(page).toHaveURL(/\/internal/);
    await expect(page.getByRole('heading', { name: 'Реестр заявок и представлений' })).toBeVisible();
    await expect(page.getByText('REQ-2026-0418')).toBeVisible();
  });

  test('карточка заявки: формирование заключения и просмотр стажа', async ({ page }) => {
    await page.goto('/login/internal');
    await page.getByLabel('Логин').fill('mpin');
    await page.getByLabel('Пароль').fill('mpin123');
    await page.getByRole('button', { name: 'Войти в систему' }).click();
    await expect(page).toHaveURL(/\/internal/);

    await page.getByRole('link', { name: 'Открыть' }).first().click();
    await expect(page.getByRole('heading', { name: 'Предприятие и специалист' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '1.1 Периоды стажа' })).toBeVisible();

    await page.getByRole('button', { name: 'Сформировать заключение' }).click();
    await expect(page.getByText(/Кандидат:/)).toBeVisible();
  });

  test('разделы мониторинга, реестра и предприятий доступны', async ({ page }) => {
    await page.goto('/login/internal');
    await page.getByLabel('Логин').fill('minister');
    await page.getByLabel('Пароль').fill('min123');
    await page.getByRole('button', { name: 'Войти в систему' }).click();

    await page.getByRole('link', { name: 'Мониторинг' }).click();
    await expect(page.getByRole('heading', { name: 'Мониторинг' })).toBeVisible();
    await expect(page.getByText('Воронка по статусам')).toBeVisible();

    await page.getByRole('link', { name: 'Реестр актов' }).click();
    await expect(page.getByRole('heading', { name: 'Реестр награждённых' })).toBeVisible();

    await page.getByRole('link', { name: 'Предприятия' }).click();
    await expect(page.getByRole('heading', { name: 'Предприятия и наградные квоты' })).toBeVisible();
  });
});
