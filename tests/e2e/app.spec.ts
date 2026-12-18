import { expect, test } from '@playwright/test';

test.describe('AI-Based Interview Preparation System E2E', () => {
  test('full student workflow across all preparation modules', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Landing Page -> Interactive 3D & Module Stage -> Register
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Structured readiness/i })).toBeVisible();
    await page.getByRole('button', { name: 'algorithms', exact: true }).click();
    await expect(page.getByText(/Mode:.*algorithms/i)).toBeVisible();
    await page.getByRole('button', { name: /M—03/i }).click();
    await expect(page.getByText('5 Languages').first()).toBeVisible();
    await page.getByRole('link', { name: /Begin Preparation/i }).click();
    await expect(page).toHaveURL(/\/register/);

    // 2. Register
    const email = `e2e.${Date.now()}@prep-system.demo`;
    await page.getByLabel('Full Name').fill('Kavya Menon');
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('Student@123');
    await page.getByLabel('Confirm Password').fill('Student@123');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Create Candidate Account/i }).click();
    await expect(page.getByText(/Registration Complete/i)).toBeVisible();
    await page.getByRole('button', { name: /Proceed to Sign In/i }).click();

    // 3. Login -> Dashboard
    await page.getByLabel('Email Address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('Student@123');
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Kavya/i)).toBeVisible();

    // 4. Aptitude Prep & Test
    await page.goto('/aptitude');
    await page.getByRole('button', { name: /Start Practice Assessment/i }).click();
    await expect(page).toHaveURL(/\/aptitude\/test/);
    await page.getByRole('button', { name: /Submit Test/i }).click();
    await page.getByRole('button', { name: /Submit Assessment/i }).click();
    await expect(page.getByText(/Answer Review & Explanations/i)).toBeVisible();

    // 5. Technical Prep & Assessment
    await page.goto('/technical');
    await expect(page.getByText('Technical Interview Preparation')).toBeVisible();
    await page.goto('/technical/assessment?topic=dbms');
    await expect(page.getByRole('heading', { name: /B\+ Trees/i })).toBeVisible();

    // 6. Coding Catalogue & Workspace
    await page.goto('/coding');
    await expect(page.getByText('Two Sum').first()).toBeVisible();
    await page.goto('/coding/two-sum');
    await page.getByRole('button', { name: /Run Code/i }).click();
    await expect(page.getByText(/Accepted \(Simulated\)/i)).toBeVisible();

    // 7. SQL Workspace
    await page.goto('/sql');
    await page.getByRole('button', { name: /Run Query/i }).click();
    await expect(page.getByText(/Accepted \(Simulated\)/i)).toBeVisible();

    // 8. Resume Upload & Editorial Report
    await page.goto('/resume');
    await page.setInputFiles('input[type="file"]', {
      name: 'Kavya_Resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 sample resume'),
    });
    await page.getByRole('button', { name: /Initiate Sample Analysis/i }).click();
    await expect(page).toHaveURL(/\/resume\/report/);
    await expect(page.getByText(/Section-Wise Analysis/i)).toBeVisible();

    // 9. Mock Interview Setup -> Session -> Feedback Report
    await page.goto('/interview/setup');
    await page.getByRole('button', { name: /Start Mock Interview/i }).click();
    await expect(page).toHaveURL(/\/interview\/session/);
    await page.getByLabel('Your Response').fill(
      'Hash tables handle collisions via chaining or open addressing, achieving O(1) average lookup.'
    );
    await page.getByRole('button', { name: /Submit Answer/i }).click();
    await expect(page.getByText(/Simulated Turn Feedback/i)).toBeVisible();
    await page.getByRole('button', { name: /End Interview/i }).click();
    await page.getByRole('button', { name: /Finish & View Report/i }).click();
    await expect(page).toHaveURL(/\/interview\/report/);
    await expect(page.getByText(/Question-Wise Feedback/i)).toBeVisible();

    // 10. Analytics & Profile
    await page.goto('/analytics');
    await expect(page.getByText(/Performance & Readiness Analytics/i)).toBeVisible();
    await page.goto('/profile');
    await page.getByLabel('Target Role').fill('Backend Engineer');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByText(/Profile & Preferences Saved/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('admin login and CRUD console verification', async ({ page }) => {
    await page.goto('/login');
    await page.getByText(/Admin Demo/i).click();
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Administration & Content Console')).toBeVisible();
    await expect(page.getByText('Aarav Sharma')).toBeVisible();
  });

  test('responsive check across mobile, tablet, and desktop viewports', async ({ page }) => {
    const viewports = [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow).toBe(false);
    }
  });
});
