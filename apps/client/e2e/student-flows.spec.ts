import { expect, test } from '@playwright/test';
import { ADMIN, EXAM_SCHEDULE, installApiMocks, STUDENT } from './mock-api.js';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth
  }));
  expect(dimensions.documentWidth, `horizontal overflow: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
}

async function openMobileWorkspaceLink(page: import('@playwright/test').Page, label: string) {
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  const link = page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name: label });
  await expect(link).toBeVisible();
  await link.click();
}

test('mobile student navigation covers exam countdown, tutor reply, PDF preview, and page width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date('2026-12-13T12:00:00.000Z') });
  await installApiMocks(page, {
    initialUser: STUDENT,
    examSchedules: [{ ...EXAM_SCHEDULE, startAt: '2026-12-13T12:02:00.000Z' }]
  });
  await page.route('https://cdn.example.edu/calculus-notes.pdf', (route) => route.fulfill({
    status: 200,
    contentType: 'application/pdf',
    body: Buffer.from('%PDF-1.4\n% e2e preview stub\n%%EOF')
  }));

  await page.goto('/exams');
  await expect(page.getByRole('heading', { name: 'Exam schedule' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Next exam countdown' }).getByRole('heading', { name: 'End-semester mathematics examination' })).toBeVisible();
  const countdownRegion = page.getByRole('region', { name: 'Next exam countdown' });
  await expect(countdownRegion.getByText('in 2m')).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(countdownRegion.getByText('in 1m')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await openMobileWorkspaceLink(page, 'Ask AI tutor');
  await expect(page.getByRole('heading', { name: 'Ask an academic doubt' })).toBeVisible();
  await expect(page.getByText(/configured account’s data-use terms/)).toBeVisible();
  await page.getByLabel('Ask an academic question').fill('Explain continuity at a point.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText(/A function is continuous at a point/)).toBeVisible();
  await expect(page.getByText('Differential Calculus Notes')).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await openMobileWorkspaceLink(page, 'Notes & PYQs');
  await expect(page.getByRole('heading', { name: 'Notes & PYQs' })).toBeVisible();
  await page.getByRole('button', { name: 'Preview Differential Calculus Notes' }).click();
  const dialog = page.getByRole('dialog', { name: 'Differential Calculus Notes' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTitle('PDF preview: Differential Calculus Notes')).toHaveAttribute('src', 'https://cdn.example.edu/calculus-notes.pdf');
  await expectNoHorizontalOverflow(page);
  await dialog.getByRole('button', { name: 'Close PDF preview' }).click();
  await expect(dialog).not.toBeVisible();
});

test('mock-test answers save and the client timer automatically submits and displays the result', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-13T12:00:00.000Z') });
  const api = await installApiMocks(page, { initialUser: STUDENT, attemptExpiresAt: '2026-12-13T12:02:00.000Z' });

  await page.goto('/practice');
  await expect(page.getByRole('heading', { name: 'Practice & mock tests' })).toBeVisible();
  await page.getByRole('button', { name: 'Mock tests' }).click();
  await expect(page.getByRole('heading', { name: 'Unit 1 practice test' })).toBeVisible();
  await page.getByRole('button', { name: 'Start timed test' }).click();

  await expect(page).toHaveURL(/\/practice\/attempts\/attempt-1$/);
  await expect(page.getByText('Question 1 of 1')).toBeVisible();
  await expect(page.getByText('02:00')).toBeVisible();
  await page.getByRole('radio').first().check();
  await expect.poll(() => api.answerSaveCalls).toBe(1);
  await expect(page.getByRole('radio').first()).toBeChecked();

  await page.clock.fastForward(121_000);
  await expect(page.getByText('Attempt submitted')).toBeVisible();
  await expect(page.getByText('100% overall')).toBeVisible();
  await expect(page.getByText('A function is continuous at a when its limit exists and equals its value there.')).toBeVisible();
  expect(api.submitCalls).toBe(1);
});

test('administrator schedule form converts IST input to UTC and publishes a schedule', async ({ page }) => {
  const api = await installApiMocks(page, { initialUser: ADMIN, examSchedules: [] });

  await page.goto('/admin/exams');
  await expect(page.getByRole('heading', { name: 'Exam schedules' })).toBeVisible();
  await page.getByRole('button', { name: 'Add exam' }).click();
  await expect(page.getByRole('heading', { name: 'Schedule an exam' })).toBeVisible();

  await page.getByLabel('Exam title').fill('End-semester mathematics examination');
  await page.getByLabel(/Start date & time/).fill('2027-01-15T09:00');
  await page.getByLabel(/Venue/).fill('North Campus, Hall 2');
  await page.getByRole('button', { name: 'Publish exam schedule' }).click();

  await expect(page.getByRole('status')).toContainText('Exam schedule created.');
  await expect(page.getByRole('heading', { name: 'End-semester mathematics examination' })).toBeVisible();
  expect(api.lastScheduleBody).toMatchObject({
    subjectId: 'subject-1',
    title: 'End-semester mathematics examination',
    startAt: '2027-01-15T03:30:00.000Z',
    durationMinutes: 180,
    venue: 'North Campus, Hall 2'
  });
});
