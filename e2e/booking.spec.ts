import { expect, test, type Page } from '@playwright/test';

const API = `${process.env.E2E_API_URL ?? 'http://localhost:4000'}/api/v1`;
const PASSWORD = 'pass1234'; // the test password published in the exam paper

async function logIn(page: Page, username: string) {
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
}

const created: number[] = [];

// Staff cancel what the tests booked, so units never run out however often the tests are run.
test.afterAll(async ({ request }) => {
  const login = await request.post(`${API}/auth/login`, { data: { username: 'staff1', password: PASSWORD } });
  const { accessToken } = await login.json();
  for (const id of created) {
    await request.patch(`${API}/bookings/${id}/status`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { status: 'cancelled' },
    });
  }
});

test('student1 logs in, creates a booking and sees it in the list', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
  await logIn(page, 'student1');
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByLabel('Equipment').selectOption({ label: await optionLabel(page, 'ESP32 Development Board') });
  await page.getByLabel('Units').fill('2');
  const response = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Request loan' }).click();
  const { data } = await (await response).json();
  created.push(data.id);
  await expect(page.getByText('Loan requested')).toBeVisible();

  // After a reload only what the server saved is left, so this is not just the optimistic row.
  await page.reload();
  const newest = page.getByRole('list', { name: 'My loans' }).getByRole('listitem').first();
  await expect(newest).toContainText('ESP32 Development Board');
  await expect(newest).toContainText('2 units');
  await expect(newest).toContainText('Pending');
});

test('a 409 shows the API message and removes the optimistic row', async ({ page }) => {
  await page.goto('/login');
  await logIn(page, 'student1');
  const label = await optionLabel(page, 'Jetson Nano');
  // Hold the request for a moment, so the optimistic row can be seen.
  await page.route('**/api/bookings', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });

  await page.getByLabel('Equipment').selectOption({ label });
  await page.getByLabel('Units').fill('999');
  await page.getByRole('button', { name: 'Request loan' }).click();

  const optimistic = page.getByRole('listitem').filter({ hasText: '999 units' });
  await expect(optimistic).toContainText('Saving');
  await expect(page.getByRole('alert').filter({ hasText: 'Not enough units left' })).toBeVisible();
  await expect(optimistic).toHaveCount(0);
});

test('/staff: a visitor is sent to log in, a student gets 403, staff get the list', async ({ page }) => {
  await page.goto('/staff');
  await expect(page).toHaveURL(/\/login/);
  await logIn(page, 'student1');
  await expect(page.getByRole('heading', { name: 'This area is for lab staff' })).toBeVisible();
  expect((await page.goto('/staff'))?.status()).toBe(403);

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/staff');
  await logIn(page, 'staff1');
  await expect(page.getByRole('heading', { name: 'All loans' })).toBeVisible();
});

/** The options include the live unit count, so the full label is looked up by name. */
async function optionLabel(page: Page, name: string): Promise<string> {
  const option = page.getByRole('option', { name: new RegExp(name) });
  await option.waitFor({ state: 'attached' });
  return (await option.textContent()) ?? '';
}
