# Testing & Quality Assurance Strategy

## 1. Static & Type Safety Checks
- TypeScript compiler verification: `npm run typecheck` (`tsc --noEmit`)
- Linting: `npm run lint` (`eslint .`)

## 2. Unit, Component, & Service Integration Tests (Vitest + Testing Library)
- Safe storage & validation utilities (`src/tests/utils.test.ts`)
- Mock service layer (`authService`, `aptitudeService`, `technicalService`, `codingService`, `sqlService`, `resumeService`, `interviewService`, `analyticsService`, `adminService`) (`src/tests/services.test.ts`)
- UI primitives, registration/login forms, route guards, and test timer behavior (`src/tests/components.test.tsx`)

## 3. End-to-End Browser Tests (Playwright)
- End-to-end verification across Landing, Register, Login, Dashboard, Aptitude Test, Technical Prep, Coding Workspace, SQL Workspace, Resume Upload & Report, Mock Interview Setup/Session/Report, Analytics, Profile, Admin Console, and responsive viewports (`375px`, `768px`, `1280px`, `1440px`).
- Command: `npm run test:e2e`
