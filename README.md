# TaskFlow

TaskFlow is a student task and assignment planner built with React, Express, Node.js, and MongoDB. Students can track academic tasks, deadlines, status, categories, and priority from a responsive dashboard.

Public source repository: [github.com/haritha74/taskflow-student-task-manager](https://github.com/haritha74/taskflow-student-task-manager).

## Problem statement

Students often keep assignments, exams, projects, and personal tasks in separate places. TaskFlow provides one place to add work, see deadlines, and track progress.

## Research-informed design

A small counterbalanced study in two university psychology classes (33 students) found fewer delays and missed deadlines when students worked against earlier assignment milestones. TaskFlow adapts that idea as an optional, student-chosen **Start by** date before the final due date; it does not use penalties or claim that a reminder alone prevents procrastination. The study's intervention was different from this feature, so this is a design hypothesis to evaluate with students, not a guaranteed outcome. A separate experiment with 177 undergraduates found that SMART-goal and implementation-intention exercises did not significantly reduce procrastination over three weeks, which is another reason to treat the checkpoint as a planning aid rather than a proven academic intervention.

- Johnson et al., [Use of an explicit rule decreases procrastination in university students](https://pubmed.ncbi.nlm.nih.gov/26814154/), *Journal of Applied Behavior Analysis* (2016).
- Gustavson & Miyake, [Academic procrastination and goal accomplishment](https://pubmed.ncbi.nlm.nih.gov/28943742/), *Learning and Individual Differences* (2017).

## Features

- Database-backed dashboard counts, completion percentage, upcoming deadlines, and recent task activity
- Optional start-by checkpoints alongside final due dates, surfaced in the dashboard
- Upcoming deadlines and recent tasks
- Create, view, edit, delete, and change status among Pending, In Progress, and Completed
- Search titles and descriptions, filter by status, priority, and category, and sort by due date or newest
- Mongoose validation and centralized API error handling
- Responsive layout and clear loading, empty, and error states
- Email and password registration and sign-in, with per-account task privacy
- Protected task API and signed, `HttpOnly` session cookies
- Sign-in request rate limiting, password hashing, and security headers

## Stack and architecture

React renders the interface and uses Axios to call the Express REST API. Express authenticates users, scopes task and activity queries to the signed-in account, and persists users, tasks, and task activity with Mongoose in MongoDB. Sessions use signed `HttpOnly` cookies; browser JavaScript cannot read the session token.

```text
TaskFlow/
  api/ auth/ health.js tasks/             # Vercel serverless entry points
  backend/
    config/ controllers/ middleware/ models/ routes/ utils/
    test/api.integration.test.js app.js server.js vercelHandler.js
  frontend/
    src/ services/ App.jsx AuthGate.jsx LoginPage.jsx main.jsx styles.css
    test/taskData.test.js index.html vite.config.js
  docs/taskflow-dashboard.png
  vercel.json render.yaml README.md
```

## Prerequisites

Install Node.js and npm, and have MongoDB running locally or create a MongoDB Atlas database. MongoDB credentials belong only in `backend/.env` and must never be committed.

## Setup

1. In `backend/`, copy `.env.example` to `.env`. Set `MONGODB_URI` to your local database or Atlas connection string. Replace `JWT_SECRET` with a random secret of at least 32 characters. On PowerShell, generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Keep `.env` private and out of Git.
2. Install and start the API:

   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. In another terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Open the Vite URL (normally `http://localhost:5173`) and create an account. The API listens on port 5000 by default; Vite proxies `/api` to it. To change the API URL, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

The API exits with an explanatory message when MongoDB cannot be reached. `GET /api/health` is a basic server health endpoint. Backend environment variables are `MONGODB_URI` (required database URI), `JWT_SECRET` (required, at least 32 characters), `PORT` (optional, defaults to 5000), and `CLIENT_URL` (optional comma-separated allowed browser origins). The frontend uses `VITE_API_URL` (optional, defaults to `/api`). Never put server secrets in a `VITE_` variable.

## API

Authentication routes are under `/api/auth`: `POST /register`, `POST /login`, `GET /me`, and `POST /logout`. Task routes are under `/api/tasks`, require a signed-in session, and only return or change tasks owned by that account.

All task routes use JSON.

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| GET | `/api/tasks` | List tasks, ordered by due date | 200 |
| GET | `/api/tasks/:id` | Read one task | 200 |
| POST | `/api/tasks` | Create task | 201 |
| PUT | `/api/tasks/:id` | Update task fields | 200 |
| PATCH | `/api/tasks/:id/status` | Set status | 200 |
| DELETE | `/api/tasks/:id` | Delete task | 204 |
| GET | `/api/tasks/activities` | List the signed-in user's latest eight task activities | 200 |

Task fields: `title` (required, 2–120 characters), `description` (up to 2000 characters), `category` (`Assignment`, `Exam`, `Project`, `Personal`), `priority` (`Low`, `Medium`, `High`), `status` (`Pending`, `In Progress`, `Completed`), `startBy` (optional checkpoint date on or before the due date), and `dueDate` (required date). Invalid fields or a start-by date after the due date return 400; missing records return 404. Errors use the shape `{"error":{"code":"VALIDATION_ERROR","message":"..."}}`. Example create body:

```json
{"title":"Read chapter 4","description":"Prepare notes","category":"Assignment","priority":"Medium","status":"Pending","startBy":"2026-12-18","dueDate":"2026-12-20"}
```

## Tests and current verification

Run frontend logic tests and a production build from the project root:

```bash
npm test --prefix frontend
npm run build --prefix frontend
```

The backend integration test exercises registration, login, invalid credentials, cookie authentication, CRUD, validation, status changes, user isolation, activity persistence, and cleanup against MongoDB. Run it from `backend/`:

```bash
cd backend
npm test
```

It reads `MONGODB_URI` from `backend/.env` and uses the separate database name `taskflow_test` by default (override with `MONGODB_TEST_DB`). Ensure the MongoDB account can access that test database. Test users and records are uniquely named and removed when the suite completes. Do not point the test database at production data.

Latest verification in this workspace: frontend logic tests **4 passed**; frontend production build **passed**. Backend integration tests were attempted but could not authenticate to the configured Atlas account (`bad auth`), so registration, CRUD, activity persistence, and MongoDB persistence are **not verified in this run**. Update the local database URI after rotating its password, then rerun `cd backend; npm test`. No frontend browser automation suite is installed; the frontend tests cover dashboard statistics, search/filter/sort logic, and upcoming dates.

## Screenshots

![TaskFlow dashboard](docs/taskflow-dashboard.png)

The screenshot shows the local dashboard and checkpoints panel. Start the app using the instructions above; the app opens at the sign-in screen until you register or log in.

## Deploy free on Vercel

Vercel Hobby is free for personal projects. The included `vercel.json` builds the React frontend as static files, sends unknown browser routes to `index.html` for React Router, and keeps the `/api/*` function files. Push the repository to GitHub, import it into Vercel, keep the repository root as the project root, and deploy. In Project Settings → Environment Variables, set `MONGODB_URI` and `JWT_SECRET` as Secret values for Production, then redeploy. Generate a JWT secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

Atlas only permits source IP addresses on its access list. Vercel's free functions do not provide a fixed egress IP, so a strict Atlas allow-list cannot be configured for this deployment. A broad `0.0.0.0/0` rule would allow network attempts from any IP and weakens database protection; avoid it for real or sensitive data. For a safer production network rule, use a host/plan with fixed egress IPs and allow only those addresses. Rotate any Atlas password that has been exposed, and enter the fresh connection string directly into Vercel. Never commit `.env` or put database credentials in source code. See [Vercel Hobby plan](https://vercel.com/docs/plans/hobby), [Express on Vercel](https://vercel.com/docs/frameworks/backend/express), and [MongoDB Atlas network security guidance](https://www.mongodb.com/docs/atlas/architecture/current/network-security/).

The Render Blueprint in `render.yaml` is also available for a host with fixed egress IPs, but Render required a payment method and a temporary $1 authorization in this account before allowing a Blueprint deployment.

## Code0 AI development experience and activities

No Code0-assisted implementation or verification activity has been completed for these improvements. A prior read-only API review prompt was submitted, but Code0 could not complete it because its configured providers were unavailable. Therefore this project currently documents **zero completed Code0 development activities**; the assessment's request for 3–5 real activities remains outstanding. Do not count work done with other tools as Code0 usage. Add dated tasks, prompts, independent checks, and outcomes here only after actually completing them with Code0.

## Running the app in VS Code

Open two terminals at the project root. In Terminal 1, run `cd backend`, press Enter, then run `npm run dev`. In Terminal 2, run `cd frontend`, press Enter, then run `npm run dev`. Open the Local URL printed by Vite (this workspace currently uses port 5175). Run only one backend process at a time. If the terminal says `EADDRINUSE` for port 5000, the API is already running; use that API or stop the other process before starting another. The API health check is `http://localhost:5000/api/health`.

## Known limitations

- There is no email verification or self-service password reset yet.
- There is no full browser end-to-end test suite. Frontend data/filter logic has automated tests; API integration tests require valid MongoDB credentials and were blocked in the latest run.
- The Code0 assessment activity requirement is not complete; record only work actually performed through Code0.
- The Code0 assessment activity log below is incomplete: an initial review prompt was attempted, but the extension could not run because its configured providers were unavailable. Record only activities actually completed with Code0 before submitting the assessment.




