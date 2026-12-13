# Pipeline: Job Application Tracker

A full-stack MERN app for tracking job applications through a pipeline (Applied → Interview → Offer → Rejected).

**Problem it solves:** job seekers lose track of where each application stands. Pipeline keeps every application in one place, shows how many sit in each stage, and lets you filter, search and move them along.

## Features
- Register and log in (JWT authentication, bcrypt-hashed passwords)
- Add, edit, delete job applications (company, role, stage, date, location, link, salary, notes)
- Pipeline overview: proportional bar plus per-stage counts; click a stage to filter
- Search by company or role (debounced), change a stage straight from the list
- Each user sees only their own data
- Validation on both client and server, consistent JSON error responses, loading / empty / error states

## Tech stack
MongoDB + Mongoose, Express.js, React 18 (Vite), Node.js. Also: React Router, Axios, JSON Web Tokens, bcryptjs, Jest + Supertest.

## Architecture
```
job-tracker/
├── server/
│   ├── src/
│   │   ├── config/db.js            MongoDB connection
│   │   ├── models/                 User, Application (Mongoose schemas + validation)
│   │   ├── controllers/            request handling / business logic
│   │   ├── routes/                 URL -> controller mapping
│   │   ├── middleware/             auth (JWT), objectId check, error handler
│   │   ├── utils/                  AppError, asyncHandler
│   │   ├── app.js                  Express app (used by tests too)
│   │   └── server.js               starts DB + HTTP server
│   └── tests/api.test.js           21 API tests
└── client/
    └── src/
        ├── api/client.js           Axios instance, token header, error parsing
        ├── context/AuthContext.jsx login state shared across the app
        ├── components/             PipelineBar, ApplicationTable, ApplicationForm, ConfirmDialog
        └── pages/                  Login, Register, Dashboard
```
Request flow: React form → Axios (adds JWT) → Express route → auth middleware → controller → Mongoose → MongoDB → JSON response → React state update.

## API
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account, returns token + user |
| POST | `/api/auth/login` | Log in, returns token + user |
| GET | `/api/auth/me` | Current user (needs token) |
| GET | `/api/applications?status=&q=` | List own applications, optional filter/search |
| GET | `/api/applications/stats` | Counts per stage |
| POST | `/api/applications` | Create |
| GET/PUT/DELETE | `/api/applications/:id` | Read / update / delete one |

Errors always look like `{ "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.
Status codes: 400 validation, 401 not authenticated, 404 not found (also for other users' records), 409 duplicate email.

## Setup
Requirements: Node.js 18+, MongoDB running locally (or a MongoDB Atlas connection string).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit JWT_SECRET (and MONGO_URI if not local)
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```
Open http://localhost:5173, create an account and add your first application. In development Vite proxies `/api` to port 5000.

## Running the tests
With MongoDB running:
```bash
cd server
npm test
```
Tests use a separate database (`MONGO_URI_TEST`, default `job-tracker-test`) which is dropped afterwards.
They cover: registration, password hashing, duplicate email, validation errors, NoSQL-injection-style input, login, token checks, CRUD, filtering/search, stats, and that one user can never read, change or delete another user's data.

## Screenshots
**Dashboard** (pipeline bar, stage counts, search, stage dropdown per row)
![Dashboard](screenshots/dashboard.png)

**Filtered by stage** (click a stage to filter)
![Filtered](screenshots/dashboard-filtered.png)

**Add form with validation**
![Add form](screenshots/add-form-validation.png)

**Login**
![Login](screenshots/login.png)

_Add a short demo video link here if you record one._

## Known limitations
- No password reset or email verification
- JWT is kept in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger)
- No rate limiting on login
- No pagination (fine for personal use, would be needed for thousands of records)
- No frontend automated tests; the UI was verified manually
- Salary has no currency field

## AI Development Experience (Code0)

I used the Code0 VS Code extension alongside the Claude Code CLI as a development assistant. For each task below, I reviewed the output, ran the code myself, and corrected issues before keeping any changes.

### 1. Understanding the authentication flow
- **Task:** I asked Code0 to explain how a login request travels from the React form through Axios, the Express route, the auth middleware and Mongoose to MongoDB.
- **How Code0 helped:** [what it explained, e.g. which files it pointed to and how it described the flow].
- **What I verified myself:** I traced the same path in the code and added a temporary `console.log` in `authController.js` to confirm [what you observed]. I then removed it.
- **Outcome:** [what you learned or changed, even if it was only a better understanding].

### 2. Adding a new feature: interview date
- **Task:** I asked Code0 to add an optional `interviewDate` field across the Mongoose model, API, add/edit form and table.
- **How Code0 helped:** [which files it changed and how].
- **What I verified myself:** I tested the field in the UI and Postman, checked the stored value in MongoDB, and [bugs or mistakes you found and fixed, or "found no issues"].
- **Outcome:** [final result, e.g. the field is validated and displayed in the table].

### 3. Writing tests
- **Task:** I asked Code0 to write Jest/Supertest tests for the new field, including an invalid date.
- **How Code0 helped:** [what tests it generated].
- **What I verified myself:** I ran `npm test`, read each assertion, and confirmed a test fails when I deliberately break the validation. [Any test you edited or removed.]
- **Outcome:** [number of tests now passing].

### 4. Code review and debugging
- **Task:** I asked Code0 to review the project for bugs, security problems and unclear code.
- **How Code0 helped:** [issues it listed].
- **What I verified myself:** I judged each suggestion, [which ones I accepted and which I rejected, and why], then re-ran the tests.
- **Outcome:** [changes you applied].
