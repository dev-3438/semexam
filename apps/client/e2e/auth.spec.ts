import { expect, test } from '@playwright/test';
import { installApiMocks, STUDENT } from './mock-api.js';

test('protected navigation redirects to sign-in; login restores the student session and enforces the admin route guard', async ({ page }) => {
  const api = await installApiMocks(page);

  await page.goto('/subjects');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in to Semester.ai' })).toBeVisible();

  await page.getByLabel('Email address').fill(STUDENT.email);
  await page.locator('input[name="password"]').fill('semester-ready-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /Your syllabus, one topic at a time\./ })).toBeVisible();
  expect(api.currentUser?.role).toBe('student');

  await page.reload();
  await expect(page.getByRole('heading', { name: /Your syllabus, one topic at a time\./ })).toBeVisible();

  await page.goto('/admin/exams');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Exam schedules' })).not.toBeVisible();
});

test('student registration validates a browser form and authenticates the new account', async ({ page }) => {
  const api = await installApiMocks(page);

  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await page.getByLabel('Full name').fill('Aarav Mehta');
  await page.getByLabel('College email').fill('aarav@example.edu');
  await page.getByLabel('Branch').fill('Computer Science');
  await page.locator('form select').selectOption('4');
  await page.getByLabel('College', { exact: true }).fill('North Campus College');
  await page.locator('input[autocomplete="new-password"]').fill('semester-ready-password');
  await page.getByRole('button', { name: 'Create student account' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /Your syllabus, one topic at a time\./ })).toBeVisible();
  expect(api.lastRegistrationBody).toMatchObject({
    fullName: 'Aarav Mehta',
    email: 'aarav@example.edu',
    branch: 'Computer Science',
    semester: 4,
    college: 'North Campus College'
  });
  expect(api.lastRegistrationBody).not.toHaveProperty('role');
});

test('dashboard exposes a recoverable progress loading error', async ({ page }) => {
  await installApiMocks(page, { initialUser: STUDENT, failFirstProgressRequest: true });
  await page.goto('/');

  await expect(page.getByText('The progress service is temporarily unavailable.')).toBeVisible();
  await page.getByRole('button', { name: 'Retry syllabus overview' }).click();
  await expect(page.getByText('Syllabus completion')).toBeVisible();
  await expect(page.getByText('The progress service is temporarily unavailable.')).not.toBeVisible();
});
