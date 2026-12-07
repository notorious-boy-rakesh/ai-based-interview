# SkillNex Testing Strategy & Verification Guide

## 1. Unit, Component, & Integration Tests (Vitest + React Testing Library)
Test files reside in `src/tests/`:
- `utils.test.js`: Validates safe storage persistence & corrupted JSON recovery, resume file type/size validation (PDF/DOCX <= 5 MB), password strength calculation, text sanitization, and formatting helpers.
- `services.test.js`: Validates demo authentication & invalid login rejection, duplicate email prevention, aptitude score calculation, deterministic coding & SQL simulation, mock interview evaluation, dynamic analytics/recommendations updates, and admin CRUD persistence.
- `components.test.jsx`: Validates `Button` loading states, `Input` password visibility toggles, `Modal` accessibility, `LoginPage` validation & demo autofill, `RegisterPage` validation, and `ProtectedRoute` / `AdminRoute` guards.

Run with:
```bash
npm run test
```

## 2. End-to-End Tests (Playwright)
E2E specifications reside in `tests/e2e/skillnex.spec.js` and cover:
- Full student journey: Landing -> Register -> Login -> Profile -> Dashboard -> Aptitude Assessment -> Result -> Coding Practice -> SQL Practice -> Resume Analyzer -> Mock Interview -> Analytics -> Recommendations -> Logout.
- Admin journey: Admin Login -> Dashboard -> Students Directory -> Question/Problem Banks -> Logout.
- Responsive viewport checks at `360px`, `390px`, `768px`, `1024px`, `1366px`, and `1920px` verifying zero horizontal overflow.

Prerequisites (one-time browser binary setup if Chromium is not yet installed):
```bash
npx playwright install chromium
```
Run E2E tests:
```bash
npm run test:e2e
```

## 3. Linting & Production Build Verification
```bash
npm run lint
npm run build
```
