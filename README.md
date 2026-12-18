# AI-Based Interview Preparation System (Frontend)

An original, editorial, 3D-enhanced frontend application for technical interview preparation and performance assessment, featuring a **Buttercream × Pistachio × Acid Lime** light theme and a **Carbon × Acid × Copper** dark theme.

> **Current Development Stage:** Frontend-Only Implementation  
> All authentication, code execution, SQL evaluation, resume diagnostics, and mock interview conversations operate through replaceable mock service abstractions (`src/services/`) and local browser persistence (`src/utils/storage.ts`). No backend server, MongoDB database, Judge0 runner, or Gemini API key is required to run this frontend.

---

## Technology Stack

- **Core:** React 18, TypeScript, Vite, Tailwind CSS, React Router DOM
- **3D Visuals:** Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei` (with lazy loading and WebGL fallback)
- **Motion:** GSAP + ScrollTrigger (hero & scroll choreography) and Motion for React (`motion/react`)
- **Charts & Code IDE:** Recharts, `@monaco-editor/react`
- **Forms & Validation:** React Hook Form, Zod, Axios (API client ready for backend swap)
- **Testing & Quality:** Vitest, React Testing Library, Jest DOM, Playwright, ESLint, TypeScript (`tsc --noEmit`)

---

## Features & Routes

- `/` — Bespoke 3D Landing Page with GSAP ScrollTrigger storytelling
- `/register` — Account Registration with password strength indicator
- `/login` — Login with Remember Me, Forgot Password simulation, and Demo Autofill
- `/dashboard` — Student Workspace with Recharts trends, progress bars, resume & interview status, achievements, and recommendations
- `/aptitude` & `/aptitude/test` — Aptitude Preparation & Distraction-Free Timed Test
- `/technical` & `/technical/assessment` — 12 CS Domains & Technical MCQ Assessment
- `/coding` & `/coding/:problemId` — Coding Catalogue & Monaco Coding Workspace (Simulated Execution)
- `/sql` — SQL Practice Workspace (Schema viewer, Monaco SQL editor, Simulated Result Table)
- `/resume` & `/resume/report` — PDF/DOCX Validation & Editorial Sample Analysis Report
- `/interview/setup`, `/interview/session`, `/interview/report` — Mock Interview Setup, Live Conversation, & 4-Axis Simulated Feedback Report
- `/analytics` — Longitudinal Recharts Analytics & Activity History
- `/profile` — Profile Editing, Preferences, & Password Change Simulation
- `/admin` — Role-Protected Administration & Local CRUD Console

---

## Demo Accounts (Frontend Demonstration Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@prep-system.demo` | `Student@123` |
| **Admin** | `admin@prep-system.demo` | `Admin@123` |

---

## Local Development & Deployment

### Prerequisites
- Node.js `>= 18`

### Commands
```bash
cd frontend
npm install
npm run dev          # Starts local dev server at http://localhost:5173
npm run typecheck    # Runs tsc --noEmit
npm run lint         # Runs ESLint
npm run test         # Runs Vitest unit/component/service tests
npm run test:e2e     # Runs Playwright E2E browser tests
npm run build        # Runs typecheck + production Vite build into dist/
```

### Deploying to Vercel from GitHub
1. Push the repository to GitHub (the entire frontend app lives inside `frontend/`).
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Under **Root Directory**, select `frontend`.
4. `frontend/vercel.json` is pre-configured with Vite framework settings (`npm run build` → `dist`) and SPA client-side route rewrites (`/(.*)` → `/index.html`).

---

## Documentation
- [Architecture](./docs/ARCHITECTURE.md)
- [Design System](./docs/DESIGN_SYSTEM.md)
- [Testing & QA](./docs/TESTING.md)
- [Implementation Status](./docs/IMPLEMENTATION_STATUS.md)
