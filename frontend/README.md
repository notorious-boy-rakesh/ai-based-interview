# SkillNex — AI-Based Interview Preparation Platform (Frontend)

SkillNex is a modern, SaaS-grade frontend application designed to help college students, fresh graduates, and job seekers prepare for technical interviews and campus placements through a unified workspace.

> **Current Phase:** **Frontend Only**  
> All authentication, AI feedback, code execution, SQL evaluation, and analytics run through a centralized mock API service layer (`src/services/`) backed by browser `localStorage` (`src/utils/storage.js`). No Node.js/Express backend, MongoDB, Gemini API, or Judge0 API is connected in this phase.

---

## Key Features Implemented

### 1. Public & Authentication Experience
- **Landing Page (`/`)**: Hero section, platform features, 6-module overview, workflow steps, clearly labelled demo statistics, sample testimonials, and navigation.
- **Registration (`/register`)**: Zod schema validation, password strength meter, duplicate email check, college/department/graduation year fields.
- **Login (`/login`) & Password Recovery (`/forgot-password`)**: Remember Me, password visibility toggle, invalid credential handling, and one-click Demo Student / Demo Admin autofill.

### 2. Student Preparation Modules (Unrestricted Navigation)
- **Student Dashboard (`/student/dashboard`)**: Personalized greeting, Interview Readiness Score, Overall Prep Score, KPI metrics, Weekly Trajectory & Module Comparison charts, Strengths/Weaknesses, Recommended Next Steps, and Recent Activity.
- **Aptitude Preparation (`/student/aptitude`)**: Quantitative Aptitude, Logical Reasoning, Verbal Ability; untimed practice and timed assessment with auto-submit on timeout, question palette, mark-for-review, and detailed explanation review.
- **Technical Interview Prep (`/student/technical`)**: 9 CS core topics (C, Java, Python, Data Structures, DBMS, OS, Computer Networks, OOP, Software Engineering) across Beginner/Intermediate/Advanced levels, search, bookmarks, and timed quiz mode.
- **Coding Practice (`/student/coding`)**: Monaco Editor supporting C, C++, Java, Python, and JavaScript; constraints, examples, full-screen toggle, and a **clearly labelled Simulated Execution Environment** (Accepted, Wrong Answer, Compilation Error, Runtime Error).
- **SQL Practice (`/student/sql`)**: Schema & sample tables viewer, Monaco SQL editor, **simulated read-only SELECT evaluator**, expected vs simulated result tables, and submission history across 8 SQL topics.
- **AI Resume Analyzer (`/student/resume`)**: Drag-and-drop PDF/DOCX upload with client-side MIME/extension and 5 MB size validation, simulated progress, and **clearly labelled sample ATS report** across 7 resume sections.
- **AI Mock Interview (`/student/interview`)**: Technical, HR, and Resume-Based interview setup, timed session, instant simulated feedback + follow-up prompts, 5-axis rubric (Technical Accuracy, Relevance, Communication, Completeness, Confidence), and persisted reports.
- **Performance Analytics (`/student/analytics`)**: Recharts Line, Bar, Radar, and Pie charts with timeframe/module filters, assessment history, and printable Final Interview Readiness Report.
- **Personalized Recommendations (`/student/recommendations`)**: Dynamic rule-based recommendation engine that updates as module scores change.
- **Profile & Settings (`/student/profile`, `/student/settings`)**: Profile completion tracker, editable skills/interests, light/dark theme toggle, notification preferences, and local demo reset.

### 3. Admin Portal (Role-Protected)
- **Admin Dashboard (`/admin/dashboard`)**: Cohort overview, readiness stats, and quick links to content banks.
- **Manage Students (`/admin/students`)**: Search, department/status filters, and student activity inspection modal.
- **Manage Question & Problem Banks (`/admin/aptitude`, `/admin/technical`, `/admin/coding`, `/admin/sql`)**: Local frontend CRUD operations persisted in browser storage.

---

## Demo Accounts (Frontend Demonstration Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@skillnex.demo` | `Student@123` |
| **Admin** | `admin@skillnex.demo` | `Admin@123` |

> **Security Note:** Demo authentication is strictly for local frontend demonstration and is not production-secure. Real JWT/session verification and server-side RBAC authorization must be implemented in the backend phase.

---

## Local Setup & Scripts

### Prerequisites
- Node.js `>= 18` (verified on Node `v24.13.0` / npm `11.6.2`)

### Installation & Running Locally
```bash
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

### Available npm Scripts
| Script | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite local development server on `http://localhost:5173` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the built production bundle locally |
| `npm run lint` | Run ESLint across the project |
| `npm run test` | Run Vitest unit, component, and service integration tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |

---

## Documentation
- [Architecture Documentation](./docs/ARCHITECTURE.md)
- [Testing Documentation](./docs/TESTING.md)
