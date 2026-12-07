import { expect, test } from '@playwright/test';

test.describe('SkillNex End-to-End Platform Journeys', () => {
  test('complete student preparation journey across all modules and logout', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Landing Page -> Register
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Master Technical Interviews/i })).toBeVisible();
    await page.getByRole('link', { name: /Get Started Free/i }).click();
    await expect(page).toHaveURL(/\/register/);

    // 2. Register a new student
    const uniqueEmail = `e2e.${Date.now()}@skillnex.demo`;
    await page.getByLabel('Full Name').fill('Kavya Menon');
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password', { exact: true }).fill('Student@123');
    await page.getByLabel('Confirm Password').fill('Student@123');
    await page.getByLabel('College / University Name').fill('NIT Trichy');
    await page.getByLabel('Department').fill('Computer Science');
    await page.getByLabel('Graduation Year').fill('2026');
    await page.getByRole('button', { name: /Create Student Account/i }).click();
    await expect(page.getByText(/Account Created Successfully/i)).toBeVisible();
    await page.getByRole('button', { name: /Proceed to Login/i }).click();

    // 3. Login with newly registered account
    await page.getByLabel('Email Address').fill(uniqueEmail);
    await page.getByLabel('Password', { exact: true }).fill('Student@123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.getByText(/Welcome back, Kavya/i)).toBeVisible();

    // 4. Student Profile edit
    await page.goto('/student/profile');
    await page.getByLabel('Target Role').fill('Backend Software Engineer');
    await page.getByRole('button', { name: /Save Profile Changes/i }).click();
    await expect(page.getByText(/Profile Updated/i)).toBeVisible();

    // 5. Aptitude Assessment -> Submit -> View Result
    await page.goto('/student/aptitude');
    await page.getByRole('button', { name: /Start Timed Assessment/i }).click();
    await expect(page).toHaveURL(/\/student\/aptitude\/assessment/);
    await page.getByRole('button', { name: /Submit Test/i }).click();
    await page.getByRole('button', { name: /Submit Now/i }).click();
    await expect(page).toHaveURL(/\/student\/aptitude\/result/);
    await expect(page.getByText(/Answer Review & Explanations/i)).toBeVisible();

    // 6. Coding Practice
    await page.goto('/student/coding/two-sum');
    await expect(page.getByText('Two Sum')).toBeVisible();
    await page.getByRole('button', { name: /Run Code/i }).click();
    await expect(page.getByText(/Accepted \(Simulated\)/i)).toBeVisible();

    // 7. SQL Practice
    await page.goto('/student/sql/sql-1');
    await expect(page.getByText('Active High-Score Students')).toBeVisible();
    await page.getByRole('button', { name: /Run Query/i }).click();
    await expect(page.getByText(/Accepted \(Simulated\)/i)).toBeVisible();

    // 8. Resume Analyzer
    await page.goto('/student/resume');
    await page.setInputFiles('input[type="file"]', {
      name: 'Kavya_Resume.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 sample resume content'),
    });
    await page.getByRole('button', { name: /Generate Sample Analysis Report/i }).click();
    await expect(page).toHaveURL(/\/student\/resume\/report/);
    await expect(page.getByText(/Section-by-Section Diagnostics/i)).toBeVisible();

    // 9. Mock Interview
    await page.goto('/student/interview/setup');
    await page.getByRole('button', { name: /Launch Interview Session/i }).click();
    await expect(page).toHaveURL(/\/student\/interview\/session/);
    await page.getByLabel('Your Response').fill(
      'Hash tables resolve collisions using separate chaining or open addressing, achieving O(1) average lookup when load factor stays low.'
    );
    await page.getByRole('button', { name: /Submit Answer/i }).click();
    await expect(page.getByText(/Sample Follow-up Question/i)).toBeVisible();
    await page.getByRole('button', { name: /End Interview/i }).click();
    await page.getByRole('button', { name: /Finish & View Report/i }).click();
    await expect(page).toHaveURL(/\/student\/interview\/report/);
    await expect(page.getByText(/Overall Interview Score/i)).toBeVisible();

    // 10. Analytics & Recommendations
    await page.goto('/student/analytics');
    await expect(page.getByText(/Final Interview Readiness Report/i)).toBeVisible();
    await page.goto('/student/recommendations');
    await expect(page.getByText(/Personalized Learning Recommendations/i)).toBeVisible();

    // 11. Logout
    await page.getByText('Kavya Menon').first().click();
    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page).toHaveURL(/\/login/);

    expect(consoleErrors).toEqual([]);
  });

  test('admin login, manage students/questions/problems, and logout', async ({ page }) => {
    await page.goto('/login');
    await page.getByText(/Admin Demo/i).click();
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    await page.goto('/admin/students');
    await expect(page.getByText('Aarav Sharma')).toBeVisible();

    await page.goto('/admin/aptitude');
    await expect(page.getByText('Aptitude Question Bank')).toBeVisible();

    await page.goto('/admin/coding');
    await expect(page.getByText('Two Sum')).toBeVisible();

    await page.getByText('Priya Nair').first().click();
    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('responsive layout check across mobile, tablet, and desktop viewports', async ({ page }) => {
    const viewports = [
      { width: 360, height: 780 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
