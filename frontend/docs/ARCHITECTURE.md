# SkillNex Frontend Architecture

## Overview
SkillNex follows a modular, feature-based React architecture that cleanly separates UI presentation, form validation, global state, mock API services, static seed datasets, and browser persistence.

## Directory Structure
```text
src/
├── components/
│   ├── charts/        # Recharts Line, Bar, Radar, and Pie visualizations
│   ├── common/        # Reusable design system (Button, Input, Card, Modal, CodeEditorWrapper, etc.)
│   └── navigation/    # Sidebar and Topbar components
├── context/           # AuthContext, ThemeContext, ToastContext
├── data/              # Seed mock datasets (users, aptitude, technical, coding, sql, interview, analytics)
├── layouts/           # PublicLayout, StudentLayout, AdminLayout
├── pages/             # Lazy-loaded feature pages (landing, auth, dashboard, 6 prep modules, analytics, admin)
├── routes/            # AppRoutes, ProtectedRoute, AdminRoute
├── schemas/           # Zod validation schemas (authSchema, assessmentSchema)
├── services/          # Centralized API service abstraction (apiClient + domain services)
├── store/             # Zustand store for reactive cross-module metrics refresh & notifications
├── styles/            # Tailwind base CSS and centralized design tokens
├── tests/             # Vitest setup and unit/component/service test suites
└── utils/             # Safe localStorage wrapper, formatters, validators
```

## Key Architectural Decisions
1. **Service Boundary (`src/services/`)**: Components never import or mutate raw mock datasets directly. All reads/writes go through `authService`, `aptitudeService`, `technicalService`, `codingService`, `sqlService`, `resumeService`, `interviewService`, `analyticsService`, and `adminService`, wrapped around `apiClient.js` (Axios) for straightforward backend migration.
2. **Isolated Persistence (`src/utils/storage.js`)**: All `localStorage` reads/writes use a namespaced key (`skillnex_v1_`) with `try/catch` JSON recovery so corrupted or missing entries gracefully fall back to defaults.
3. **Code Splitting & Lazy Loading**: All route pages (`AppRoutes.jsx`) and Monaco Editor (`CodeEditorWrapper.jsx`) use `React.lazy` + `Suspense`, and Vite splits `react-vendor`, `charts-vendor`, `motion-vendor`, and `editor-vendor` chunks.
4. **Honest Simulation Labeling**: Coding, SQL, Resume Analyzer, and Mock Interview views explicitly display `DemoBanner` notices identifying simulated outputs and readiness for future Judge0 / SQL Engine / Gemini API integration.

## Backend Integration Requirements (Next Phase)
To connect a real backend without rebuilding UI components:
1. Set `VITE_API_BASE_URL` in `.env` and toggle `USE_MOCK_API = false` in `src/services/apiClient.js`.
2. Replace simulated service methods in `src/services/*.js` with `apiClient.get/post/put/delete` calls.
3. Attach real HTTP-only cookie or bearer token interceptors in `apiClient.js` and enforce role authorization on the backend server.
4. Connect `/coding` to Judge0 sandbox workers, `/sql` to an isolated read-only database container, and `/resume` + `/interview` to Gemini API endpoints on the backend.
