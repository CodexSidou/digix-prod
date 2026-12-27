import { test, expect } from '@playwright/test';

test.describe('DIGIX storefront', () => {
  test('homepage and key static pages render', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('PLAY.');

    await page.goto('/faq');
    await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();

    await page.goto('/terms');
    await expect(page.getByRole('heading', { name: 'Terms & conditions' })).toBeVisible();

    await page.goto('/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();

    await page.goto('/refund-policy');
    await expect(page.getByRole('heading', { name: 'Refund policy' })).toBeVisible();

    await page.goto('/support');
    await expect(page.getByRole('heading', { name: 'How can we help?' })).toBeVisible();
  });

  test('store page renders a catalog or setup notice', async ({ page }) => {
    await page.goto('/store');
    await expect(page.getByRole('heading', { name: 'Store' })).toBeVisible();
    const hasSetup = await page.getByRole('heading', { name: 'Database not connected' }).isVisible().catch(() => false);
    const hasSearch = await page.getByLabel('Search products').isVisible().catch(() => false);
    expect(hasSetup || hasSearch).toBeTruthy();
  });

  test('admin area is protected from anonymous visitors', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByRole('heading', { name: 'Admin sign in' })).toBeVisible();
  });

  test('login and register pages render', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  });
});

test.describe('configured environment flows', () => {
  test.skip(!process.env.E2E_CONFIGURED, 'Requires configured Supabase + seeded catalog + test accounts');

  test('customer can sign in, add to cart and reach checkout', async ({ page }) => {
    const email = process.env.E2E_CUSTOMER_EMAIL ?? '';
    const password = process.env.E2E_CUSTOMER_PASSWORD ?? '';
    test.skip(!email || !password, 'Missing E2E_CUSTOMER_EMAIL/E2E_CUSTOMER_PASSWORD');

    await page.goto('/login');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/account/);

    await page.goto('/store');
    await page.getByRole('link', { name: /Steam Gift Card/i }).first().click();
    await page.getByRole('button', { name: /Add to cart/i }).click();
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  });
});
