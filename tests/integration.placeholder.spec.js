const { test, expect } = require('@playwright/test');
const { Client } = require('pg');

const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:5432/playwright_ci';

test.describe('UI + API + SQL placeholder integration', () => {
  test('loads user rows into UI from API response', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByTestId('title')).toHaveText('Integration Placeholder App');
    await page.getByRole('button', { name: 'Load users' }).click();

    const items = page.getByTestId('user-item');
    await expect(items).toHaveCount(3);
    await expect(items.first()).toContainText('Ada Lovelace');
  });

  test('API data exists in SQL and matches expected seed set', async ({ request }) => {
    const apiResponse = await request.get('/api/users');
    expect(apiResponse.ok()).toBeTruthy();
    const apiUsers = await apiResponse.json();

    const db = new Client({ connectionString: DATABASE_URL });
    await db.connect();
    const { rows } = await db.query('SELECT id, name FROM users ORDER BY id ASC;');
    await db.end();

    expect(apiUsers.map(({ id, name }) => ({ id, name }))).toEqual(rows);
  });
});
