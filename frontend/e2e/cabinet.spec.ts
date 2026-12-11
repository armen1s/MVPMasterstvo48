import { test, expect } from '@playwright/test';

test.describe('Внешний кабинет заявителя', () => {
  test('авторизация и просмотр списка заявок', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Логин').fill('hr_nlmk');
    await page.getByLabel('Пароль').fill('hr123');
    await page.getByRole('button', { name: 'Войти в кабинет' }).click();

    await expect(page).toHaveURL(/\/cabinet/);
    await expect(page.getByRole('heading', { name: 'Заявки организации' })).toBeVisible();
    await expect(page.getByText('REQ-2026-0418')).toBeVisible();
  });

  test('создание черновика заявки', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Логин').fill('hr_nlmk');
    await page.getByLabel('Пароль').fill('hr123');
    await page.getByRole('button', { name: 'Войти в кабинет' }).click();
    await expect(page).toHaveURL(/\/cabinet/);

    await page.getByRole('link', { name: '+ Подать заявку' }).click();
    await expect(page.getByRole('heading', { name: 'Онлайн-подача заявки' })).toBeVisible();

    await page.getByLabel('Фамилия, имя, отчество кандидата *').fill('Автотестов Кандидат Примерович');
    await page.getByLabel('Рабочая профессия *').fill('Электрогазосварщик');
    await page.getByLabel('Реквизиты письма-ходатайства организации *').fill('Исх. № AUTO-1');
    await page.getByLabel('Конкретные показатели, рационализаторские предложения, наставничество *').fill('Стабильные показатели качества и наставничество.');
    await page.getByText('Подтверждаю достоверность представленных сведений').click();

    // Период стажа
    await page.locator('table tbody tr').first().locator('td').nth(1).locator('input').fill('2010-01-01');
    await page.locator('table tbody tr').first().locator('td').nth(2).locator('input').fill('ПАО «НЛМК»');

    await page.getByRole('button', { name: 'Сохранить черновик' }).click();
    await expect(page).toHaveURL(/\/cabinet\/applications\//);
    await expect(page.getByText('Автотестов Кандидат Примерович')).toBeVisible();
  });
});
