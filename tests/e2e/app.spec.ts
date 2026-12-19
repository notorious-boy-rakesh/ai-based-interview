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

    // Ensure student cannot enter Admin routes
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard/);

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

    // 10. Student Notifications & Feedback Request -> Analytics & Profile
    await page.goto('/notifications');
    await page.getByLabel('Subject').fill('Mock Panel Prep Question');
    await page.getByPlaceholder(/Describe your question/i).fill('Please review my resume and aptitude pacing.');
    await page.getByRole('button', { name: /Send Request to Admin/i }).click();
    await expect(page.getByText('Mock Panel Prep Question')).toBeVisible();

    await page.goto('/analytics');
    await expect(page.getByText(/Performance & Readiness Analytics/i)).toBeVisible();
    await page.goto('/profile');
    await page.getByLabel('Target Role').fill('Backend Engineer');
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByText(/Profile & Preferences Saved/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('closed-loop Student -> Admin -> Student synchronization across Resume, Question Bank, and Communication', async ({ page }) => {
    // 1. Admin logs in and inspects Student -> Resume Reviews -> Question Bank -> Communication
    await page.goto('/login');
    await page.getByText(/Admin Demo/i).click();
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText('Administration & Content Console')).toBeVisible();
    await expect(page.getByText('Aarav Sharma').first()).toBeVisible();

    // Role isolation: admin visiting student /dashboard is redirected back to /admin
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/admin/);

    // Check Student 360 Detail page
    await page.goto('/admin/students/usr-stu-01');
    await expect(page.getByText(/Candidate 360° Record/i)).toBeVisible();

    // Submit Resume Feedback for Aarav
    await page.goto('/admin/resumes');
    await page.getByRole('button', { name: /Inspect & Review/i }).first().click();
    await page.getByPlaceholder(/Enter specific resume feedback/i).fill('E2E Verified: Add latency numbers to Project 1.');
    await page.getByRole('button', { name: /Submit Feedback & Notify/i }).click();
    await expect(page.getByText(/Resume Review \(Feedback Sent\)/i)).toBeVisible();

    // Broadcast announcement in Communication Center
    await page.goto('/admin/communication');
    await page.getByLabel('Subject / Title').fill('Placement Drive Schedule Updated');
    await page.getByPlaceholder(/Write announcement/i).fill('System Design panel begins Friday 10 AM.');
    await page.getByRole('button', { name: /Dispatch Communication/i }).click();
    await expect(page.getByText('Placement Drive Schedule Updated').first()).toBeVisible();

    // Check Action Center, Engagement Intelligence, Batches, Assessments, Interviews & Reports
    await page.goto('/admin/actions');
    await expect(page.getByText('Admin Action Center')).toBeVisible();
    await page.goto('/admin/engagement');
    await expect(page.getByText('Student Engagement Intelligence')).toBeVisible();
    await page.goto('/admin/batches');
    await expect(page.getByText('2026 CSE Core')).toBeVisible();
    await page.goto('/admin/assessments');
    await expect(page.getByText(/Assessment Builder/i)).toBeVisible();
    await page.goto('/admin/interviews');
    await expect(page.getByText(/Mock Interview Templates/i)).toBeVisible();
    await page.goto('/admin/reports');
    await expect(page.getByText(/Report Category/i)).toBeVisible();
    await page.goto('/admin/settings');
    await expect(page.getByText(/Platform Settings/i)).toBeVisible();

    // Check Theme Toggle inside Admin Portal
    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: /Switch to light theme/i }).click();

    // Sign out Admin and sign in Student to verify received notifications
    await page.getByRole('button', { name: /Priya Nair/i }).click();
    await page.getByRole('button', { name: /Sign Out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByText(/Student Demo/i).click();
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto('/notifications');
    await expect(page.getByText(/Placement Drive Schedule Updated/i).first()).toBeVisible();
    await expect(page.getByText(/Add latency numbers to Project 1/i).first()).toBeVisible();
  });

  test('landing page 3D brain and revolving concepts in light and dark modes', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const stage = page.getByRole('region', { name: /Interactive 3D neural brain with revolving preparation concepts/i });
    await expect(stage).toBeVisible();
    await expect(stage.locator('canvas')).toBeVisible();
    await expect(page.getByText('DSA & Coding').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('SQL Queries').first()).toBeVisible();
    await expect(page.getByText('AI Interview').first()).toBeVisible();

    await page.getByRole('button', { name: /Switch to dark theme/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(stage).toBeVisible();
    await expect(page.getByText('DSA & Coding').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Resume ATS').first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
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
