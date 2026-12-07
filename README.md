# SkillNex — AI-Based Interview Preparation Platform

This repository contains the **SkillNex** frontend application inside the [`frontend/`](./frontend) directory, structured cleanly for Git hosting and one-click **Vercel** deployment (with room to add a `backend/` folder later).

---

## Repository Structure

```text
.
├── .gitignore
├── README.md
└── frontend/           # React + Vite + Tailwind CSS application (with vercel.json)
```

---

## 1. Upload to Git (GitHub / GitLab / Bitbucket)

From the repository root:

```bash
git status
git add .
git commit -m "feat: initial SkillNex frontend"
git remote add origin <YOUR_GIT_REPOSITORY_URL>
git push -u origin main
```

---

## 2. Deploy to Vercel

### Option A: Vercel Dashboard (Recommended)
1. Go to [vercel.com/new](https://vercel.com/new) and import your Git repository.
2. Under **Configure Project → Root Directory**, click **Edit** and select **`frontend`**.
3. Verify the auto-detected settings (also configured in `frontend/vercel.json`):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. Client-side SPA routes (`/login`, `/student/dashboard`, `/admin/dashboard`, etc.) are automatically rewritten to `/index.html` via `frontend/vercel.json`.

### Option B: Vercel CLI
```bash
cd frontend
npx vercel
```

---

## 3. Run Locally

```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`**.

### Demo Credentials (Frontend Demonstration Mode)
- **Student:** `student@skillnex.demo` / `Student@123`
- **Admin:** `admin@skillnex.demo` / `Admin@123`
