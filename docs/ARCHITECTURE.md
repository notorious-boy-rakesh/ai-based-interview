# Architecture — AI-Based Interview Preparation System

## 1. System Scope (Frontend-Only Phase)
This application implements the complete frontend of the **AI-Based Interview Preparation System** using React, TypeScript, Vite, Tailwind CSS, Three.js / React Three Fiber, GSAP + ScrollTrigger, Motion for React, Recharts, and Monaco Editor.

All authentication, assessment scoring, simulated code execution, simulated SQL querying, sample resume diagnostics, and simulated interview conversations run locally via a clean service boundary (`src/services/`) backed by deterministic mock datasets (`src/data/mock/`) and safe browser persistence (`src/utils/storage.ts`).

## 2. Folder Structure
```text
src/
├── app/
│   ├── App.tsx                # Root composition with ErrorBoundary & Providers
│   ├── providers/             # AuthContext, ThemeContext (Carbon palette), ToastContext
│   └── router/                # Centralized routes, ProtectedRoute, AdminRoute
├── components/
│   ├── charts/                # Carbon-themed Recharts visualizations
│   ├── layout/                # Editorial TopNav, Workspace Rail, Mobile Drawer
│   ├── motion/                # Motion wrappers & GSAP ScrollTrigger reveal helpers
│   ├── three/                 # Lazy-loaded Three.js / R3F scenes + WebGL fallback
│   └── ui/                    # Design system primitives (Button, Input, Dialog, Tabs, etc.)
├── data/
│   └── mock/                  # Deterministic mock data (users, aptitude, technical, coding, sql, interview)
├── features/                  # 19 pages across 10 domain modules
│   ├── admin/
│   ├── analytics/
│   ├── aptitude/
│   ├── auth/
│   ├── coding/
│   ├── dashboard/
│   ├── interview/
│   ├── landing/
│   ├── profile/
│   ├── resume/
│   ├── sql/
│   └── technical/
├── hooks/                     # Custom hooks (useReducedMotion, useCountdown, useWebGLSupport)
├── services/                  # Replaceable API-ready service abstractions
├── styles/                    # Tailwind CSS, font imports, Carbon × Acid × Copper CSS tokens
├── types/                     # Strict TypeScript interfaces for every domain model
└── utils/                     # Safe storage wrapper, formatters, validators
```

## 3. Route Map (19 Pages Across 10 Modules)
| Module | Route | Page |
| :--- | :--- | :--- |
| Public | `/` | Landing Page (3D Hero + GSAP Storytelling) |
| Auth | `/register` | Registration (Asymmetric Editorial Composition) |
| Auth | `/login` | Login + Password Recovery Drawer |
| Dashboard | `/dashboard` | Student Main Workspace |
| Aptitude | `/aptitude` | Aptitude Preparation Hub |
| Aptitude | `/aptitude/test` | Distraction-Free Timed Aptitude Test |
| Technical | `/technical` | Technical Preparation Topics |
| Technical | `/technical/assessment` | Technical MCQ Assessment & Review |
| Coding | `/coding` | Coding Challenge Catalogue |
| Coding | `/coding/:problemId` | Coding Workspace (Monaco + Simulated Judge) |
| SQL | `/sql` | SQL Practice Workspace (Schema + Query + Result Table) |
| Resume | `/resume` | Resume Upload & Validation |
| Resume | `/resume/report` | Editorial Resume Analysis Report |
| Interview | `/interview/setup` | Mock Interview Setup |
| Interview | `/interview/session` | Live Conversation Mock Interview |
| Interview | `/interview/report` | Interview Feedback Report |
| Analytics | `/analytics` | Performance Analytics & Trends |
| User | `/profile` | Profile & Preferences Settings |
| Admin | `/admin` | Administration Console |

## 4. Future Backend Integration Strategy
- `src/services/apiClient.ts` configures an Axios instance ready for `VITE_API_BASE_URL`.
- Each domain service (`authService`, `aptitudeService`, `technicalService`, `codingService`, `sqlService`, `resumeService`, `interviewService`, `analyticsService`, `adminService`) exposes async typed methods returning predictable envelopes so REST endpoints (Node.js/Express, MongoDB, JWT, Judge0, Gemini API, PostgreSQL sandbox) can replace mock implementations without modifying UI components.
