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

- Dashboard counts for total, completed, pending, and in-progress tasks
- Optional start-by checkpoints alongside final due dates, surfaced in the dashboard
- Upcoming deadlines and recent tasks
- Create, view, edit, delete, and complete tasks
- Search by title, filter by status, priority, and category, and sort by due date or newest
- Mongoose validation and centralized API error handling
- Responsive layout and clear loading, empty, and error states

## Stack and architecture

React + React Router render the interface. A separate Axios service calls the Express REST API. Express controllers use a Mongoose Task model, which persists records in MongoDB. The API does not use browser storage as its database.

```text
TaskFlow/
  backend/ config/ controllers/ middleware/ models/ routes/ server.js
  frontend/ src/ components/ pages/ services/ App.jsx main.jsx
  README.md
```

## Prerequisites

Install Node.js and npm, and have MongoDB running locally or create a MongoDB Atlas database. MongoDB credentials belong only in `backend/.env` and must never be committed.

## Setup

1. In `backend/`, copy `.env.example` to `.env` and set `MONGODB_URI` to your local database or Atlas connection string. Optionally set `PORT` and `CLIENT_URL`.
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

4. Open the Vite URL (normally `http://localhost:5173`). The API listens on port 5000 by default. To change the API URL, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

The API exits with an explanatory message when MongoDB cannot be reached. `GET /api/health` is a basic server health endpoint.

## API

All routes are under `/api/tasks` and use JSON.

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| GET | `/api/tasks` | List tasks, ordered by due date | 200 |
| GET | `/api/tasks/:id` | Read one task | 200 |
| POST | `/api/tasks` | Create task | 201 |
| PUT | `/api/tasks/:id` | Update task fields | 200 |
| PATCH | `/api/tasks/:id/status` | Set status | 200 |
| DELETE | `/api/tasks/:id` | Delete task | 204 |

Task fields: `title` (required, 2–120 characters), `description` (up to 2000 characters), `category` (`Assignment`, `Exam`, `Project`, `Personal`), `priority` (`Low`, `Medium`, `High`), `status` (`Pending`, `In Progress`, `Completed`), `startBy` (optional checkpoint date on or before the due date), and `dueDate` (required date). Invalid fields or a start-by date after the due date return 400; missing records return 404. Example create body:

```json
{"title":"Read chapter 4","description":"Prepare notes","category":"Assignment","priority":"Medium","status":"Pending","startBy":"2026-12-18","dueDate":"2026-12-20"}
```

## Verification

Verified against MongoDB Atlas: task creation (201), get one (200), list and persistence visibility (200), update (200), status update (200), invalid input (400), and cleanup delete (204). For the start-by checkpoint, valid create returned 201, a checkpoint after the due date returned 400 on create and update, and clearing the optional field returned 200. Temporary test records were removed. `npm run build` in `frontend/` completed successfully. These checks ran locally against the configured Atlas cluster; repeat them after changing credentials or network access.

## Screenshots

![TaskFlow dashboard](docs/taskflow-dashboard.png)

The screenshot shows the running local dashboard, including the new checkpoints panel in its empty state. The frontend can also be started locally using the instructions above.

## Code0 AI development experience

The Code0 VS Code extension is installed and signed in, and `copilot login` completed successfully. A read-only API review prompt was submitted, but CodeZero could not complete it: it reports that the Copilot CLI is unavailable, while its Codex provider failed to start because Windows sandbox provisioning is unavailable. No Code0-assisted development activity has been completed, so there are no AI-generated changes to claim or verify. This assessment requirement remains incomplete until CodeZero can run and its 3–5 real development activities, prompts, independent checks, and outcomes are recorded here.

## Running the app in VS Code

Open two terminals at the project root. In Terminal 1, run `cd backend`, press Enter, then run `npm run dev`. In Terminal 2, run `cd frontend`, press Enter, then run `npm run dev`. Open the Local URL printed by Vite (this workspace currently uses port 5175). Run only one backend process at a time. If the terminal says `EADDRINUSE` for port 5000, the API is already running; use that API or stop the other process before starting another. The API health check is `http://localhost:5000/api/health`.

## Known limitations and next steps

- No sign-in or per-student task ownership; tasks are shared by the database.
- No automated test suite or deployment configuration is included.
- Add API integration tests, authentication, and deploy the API and frontend after configuring a hosted MongoDB database.
- Capture current screenshots and complete the Code0 activity log based on your real sessions.




