# Pipeline: Job Application Tracker

![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Tests](https://img.shields.io/badge/API%20tests-21%20passing-2c7a4f)

A full-stack MERN application for tracking job applications through a pipeline: **Applied → Interview → Offer → Rejected**.

> Built for the Frigga Cloud Labs Software Developer Intern technical assessment.

## Table of contents
1. [The problem](#the-problem)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [Tech stack](#tech-stack)
5. [Architecture](#architecture)
6. [Data model](#data-model)
7. [API reference](#api-reference)
8. [Security and design decisions](#security-and-design-decisions)
9. [Getting started](#getting-started)
10. [Testing](#testing)
11. [Troubleshooting](#troubleshooting)
12. [Known limitations](#known-limitations)
13. [Roadmap](#roadmap)
14. [How this project was built](#how-this-project-was-built)
15. [AI development experience (Code0)](#ai-development-experience-code0)

---

## The problem
When you apply to many roles, it is easy to lose track of where each application stands: which ones are waiting, which reached an interview, which are rejected. Spreadsheets get messy and offer no overview.

**Pipeline** keeps every application in one place, shows how many sit in each stage at a glance, and lets you search, filter and move applications along as things progress.

## Features
- **Authentication:** register and log in with JWT; passwords are hashed with bcrypt
- **Full CRUD:** add, edit and delete applications (company, role, stage, date, location, job link, salary, notes)
- **Pipeline overview:** a proportional bar and per-stage counts; click a stage to filter the list
- **Search:** by company or role (debounced, so the API is not called on every keystroke)
- **Quick stage change:** move an application to another stage straight from the table
- **Data isolation:** every user sees and changes only their own records
- **Validation and errors:** checked on both client and server, with one consistent error format
- **Polished states:** loading, empty, no-results and error states, accessible dialogs (Esc to close, focus handling), responsive layout

## Screenshots
**Dashboard**: pipeline bar, stage counts, search, and a stage dropdown on each row
![Dashboard](screenshots/dashboard.png)

**Filtered by stage**: click a stage to filter
![Filtered](screenshots/dashboard-filtered.png)

**Add form with validation**
![Add form](screenshots/add-form-validation.png)

**Login**
![Login](screenshots/login.png)

<!-- Optional: add a demo video link here, e.g. **Demo video:** https://... -->

## Tech stack
| Layer | Technology |
|---|---|
| Database | MongoDB with Mongoose (schemas, validation, indexes) |
| Backend | Node.js, Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` |
| Frontend | React 18, Vite, React Router 6, Axios, plain CSS |
| Testing | Jest, Supertest |

## Architecture

```
job-tracker/
├── server/
│   ├── src/
│   │   ├── config/db.js              MongoDB connection
│   │   ├── models/                   User, Application (Mongoose schemas + validation)
│   │   ├── controllers/              business logic per resource
│   │   ├── routes/                   URL -> controller mapping
│   │   ├── middleware/               JWT auth, ObjectId check, central error handler
│   │   ├── utils/                    AppError, asyncHandler
│   │   ├── app.js                    Express app (imported by tests)
│   │   └── server.js                 connects DB and starts the HTTP server
│   └── tests/                        Jest + Supertest API tests
├── client/
│   └── src/
│       ├── api/client.js             Axios instance, token header, error parsing
│       ├── context/AuthContext.jsx   login state shared across the app
│       ├── components/               PipelineBar, ApplicationTable, ApplicationForm, ConfirmDialog
│       └── pages/                    Login, Register, Dashboard
└── screenshots/
```

### How a request flows (login example)

```mermaid
sequenceDiagram
    participant U as User
    participant R as React (AuthForm)
    participant A as Axios
    participant E as Express route
    participant C as authController
    participant M as MongoDB

    U->>R: Submit email + password
    R->>R: Client-side validation
    R->>A: POST /api/auth/login
    A->>E: JSON body
    E->>C: login()
    C->>M: find user by email (+password hash)
    M-->>C: user document
    C->>C: bcrypt.compare, sign JWT
    C-->>A: { token, user }
    A-->>R: response
    R->>R: store token, update AuthContext
    R-->>U: redirect to dashboard
```

For protected routes the same path applies, with `middleware/auth.js` verifying the `Authorization: Bearer <token>` header and loading the user before the controller runs.

## Data model

```mermaid
erDiagram
    USER ||--o{ APPLICATION : owns
    USER {
        ObjectId _id
        string name
        string email "unique, lowercase"
        string password "bcrypt hash, never returned"
    }
    APPLICATION {
        ObjectId _id
        ObjectId user "indexed reference"
        string company "required, max 100"
        string role "required, max 100"
        string status "Applied|Interview|Offer|Rejected"
        string jobLink "optional, http(s) only"
        string location "optional"
        number salary "optional, >= 0"
        string notes "optional, max 1000"
        date appliedDate "defaults to now"
    }
```

## API reference

Base URL (local): `http://localhost:5000/api`. All `/applications` routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description | Success |
|---|---|---|---|
| POST | `/auth/register` | Create an account | 201 `{ token, user }` |
| POST | `/auth/login` | Log in | 200 `{ token, user }` |
| GET | `/auth/me` | Current user (restores a session) | 200 `{ user }` |
| GET | `/applications?status=&q=` | List own applications; optional stage filter and search | 200 `{ count, applications }` |
| GET | `/applications/stats` | Count per stage | 200 `{ stats: { Applied, Interview, Offer, Rejected, total } }` |
| POST | `/applications` | Create | 201 `{ application }` |
| GET | `/applications/:id` | Read one | 200 `{ application }` |
| PUT | `/applications/:id` | Update | 200 `{ application }` |
| DELETE | `/applications/:id` | Delete | 200 `{ message }` |
| GET | `/health` | Health check | 200 `{ status: "ok" }` |

### Example requests
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Arief","email":"arief@example.com","password":"secret123"}'

# Create an application (replace $TOKEN with the token from login/register)
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"company":"Acme","role":"Backend Intern","status":"Interview"}'

# List only Interview-stage applications matching "acme"
curl "http://localhost:5000/api/applications?status=Interview&q=acme" \
  -H "Authorization: Bearer $TOKEN"
```

### Error format and status codes
Every error uses the same shape, so the client can show messages without special cases:

```json
{
  "message": "Company is required",
  "errors": [{ "field": "company", "message": "Company is required" }]
}
```

| Code | Meaning |
|---|---|
| 400 | Validation failed, malformed id, invalid JSON body, or invalid filter value |
| 401 | Missing, invalid or expired token; wrong login credentials |
| 404 | Not found, **including records that belong to another user** |
| 409 | Email already registered |
| 500 | Unexpected error (details are logged, not exposed to the client) |

## Security and design decisions

| Decision | Why |
|---|---|
| Passwords hashed with bcrypt (cost 10) in a Mongoose `pre('save')` hook | Plain-text passwords are never stored |
| `password` field uses `select: false` and is removed in `toJSON` | The hash cannot leak through an API response |
| Generic "Invalid email or password" on failed login | Prevents probing which emails are registered |
| Every query includes `user: req.user._id` | A user can never read, change or delete another user's data; other users' ids simply return 404 |
| Whitelist of writable fields on create/update | Prevents mass assignment (a client cannot set `user` or other protected fields) |
| Input type checks on auth endpoints | Rejects object payloads like `{"$gt": ""}` (NoSQL injection attempt) |
| Search text is regex-escaped | Special characters such as `(` cannot break or abuse the query |
| `validateObjectId` middleware | Malformed ids return a clean 400 instead of a database cast error |
| Central error handler | One place maps Mongoose, JWT and duplicate-key errors to correct status codes |
| JSON body size limit (100 KB) and CORS restricted to `CLIENT_URL` | Basic hardening of the API surface |
| Stats endpoint separate from the list endpoint | Stage counts stay correct while the list is filtered |
| Vite dev proxy for `/api` | One origin in development, no CORS issues locally |

## Getting started

### Prerequisites
- Node.js 18 or newer
- MongoDB running locally, **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string

### 1. Clone
```bash
git clone https://github.com/Arief-177043/Frigga-Cloud-Labs-Assesment.git
cd Frigga-Cloud-Labs-Assesment
```

### 2. Backend
```bash
cd server
npm install
cp .env.example .env      # Windows (cmd): copy .env.example .env
```
Edit `.env` and set a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Then start the API:
```bash
npm run dev               # http://localhost:5000
```

### 3. Frontend (new terminal)
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```
Open **http://localhost:5173**, create an account and add your first application.

### Environment variables (`server/.env`)
| Variable | Purpose | Default in `.env.example` |
|---|---|---|
| `PORT` | API port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/job-tracker` |
| `MONGO_URI_TEST` | Separate database used only by tests | `mongodb://127.0.0.1:27017/job-tracker-test` |
| `JWT_SECRET` | Secret used to sign tokens (**required**) | `change-me` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Allowed browser origin for CORS | `http://localhost:5173` |

### Scripts
| Location | Command | Purpose |
|---|---|---|
| `server` | `npm run dev` | Start API with auto-reload |
| `server` | `npm start` | Start API (production style) |
| `server` | `npm test` | Run the API test suite |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Production build into `client/dist` |

## Testing

With MongoDB running:
```bash
cd server
npm test
```
The suite runs **21 API tests** against a real MongoDB using a separate database (`MONGO_URI_TEST`), which is cleared between tests and dropped at the end.

| Area | What is covered |
|---|---|
| Authentication | registration, password is stored hashed, duplicate email (409), invalid email/short password (400), NoSQL-style object payloads rejected, login success, wrong password (401), `/me` |
| Authorization | no token (401), invalid token (401), user cannot read, update or delete another user's record (404), owner is not overridable from the request body |
| Applications | create with default stage, field validation, list only own records, filter by stage, search (including regex special characters), stats, get/update/delete, malformed id (400), missing id (404) |
| General | unknown route returns JSON 404, malformed JSON body returns 400 |

The frontend was verified manually by exercising each workflow in the browser: register, log in, add, edit, delete, filter, search, change stage, validation errors and logout.

## Troubleshooting
| Problem | Fix |
|---|---|
| `MongooseServerSelectionError` / server hangs on start | MongoDB is not running or `MONGO_URI` is wrong. Start MongoDB or use an Atlas connection string. |
| `JWT_SECRET is not set` | Copy `.env.example` to `.env` and set `JWT_SECRET`. |
| Frontend shows "Cannot reach the server" | Make sure the API is running on port 5000 and was started from the `server` folder. |
| Port already in use | Change `PORT` in `.env` (and the proxy target in `client/vite.config.js`). |
| `npm is not recognized` (Windows) | Install Node.js 18+ and reopen the terminal. |

## Known limitations
- No password reset or email verification
- JWT is kept in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger)
- No rate limiting on login attempts
- No pagination (fine for personal use; needed for very large lists)
- No automated frontend tests; the UI was verified manually
- Salary has no currency field
- Not deployed; runs locally

## Roadmap
- [x] Secure httpOnly cookie-based authentication with refresh tokens
- [x] Rate limiting and account lockout for repeated failed login attempts
- [x] Server-side pagination, sorting, and filtering
- [x] Interview reminders and follow-up date tracking
- [x] Frontend unit and integration tests using React Testing Library
- [x] End-to-end application testing
- [x] Docker Compose for one-command application setup
- [x] GitHub Actions CI pipeline for automated testing on every push

## How this project was built
The initial application scaffold (backend, frontend, API tests and the first version of this README) was generated with Claude (Anthropic) in a chat session. I then ran it locally, configured the environment, debugged setup issues, and reviewed the code using VS Code and the Code0 extension. I focused on understanding the request flow between React, Express and MongoDB, validating the API, and resolving development environment problems.

The project uses a modular architecture: a React frontend, an Express REST API and a MongoDB database, with reusable components, structured API endpoints and a responsive interface.

## AI development experience (Code0)

I used the Code0 VS Code extension with Claude Code as a development assistant to understand existing modules, debug issues and review code quality. AI-generated changes were reviewed before being retained.

| # | Task | Area | Result |
|---|---|---|---|
| 1 | Analyze the application architecture and authentication flow | Code understanding | Understood frontend routing, backend middleware, REST APIs and database interactions |
| 2 | Review the job application CRUD workflow | Code understanding | Examined creation, updating, deletion and status management across frontend and backend |
| 3 | Debug Vite configuration and MongoDB environment setup | Debugging | Identified a frontend configuration error and a missing database connection variable |
| 4 | Review API validation, error handling and test coverage | Code review / testing | Evaluated backend reliability and identified security and testing improvements for the future |

### 1. Understanding the application architecture
- **Task:** Analyze the authentication flow and explain how frontend requests are processed by the backend.
- **How Code0 helped:** Assisted in understanding React routing, API communication, Express routes, middleware and database operations.
- **What I verified myself:** Reviewed the project directory, examined the API endpoints and traced the frontend-to-backend request flow.
- **Outcome:** Practical understanding of how the client, server and database interact.

### 2. Job application management workflow
- **Task:** Review how application records are created, updated and maintained across the system.
- **How Code0 helped:** Assisted in reviewing the Mongoose schema, CRUD endpoints, frontend forms and status handling.
- **What I verified myself:** Inspected the frontend components and the matching backend implementations to follow the data flow.
- **Outcome:** Better understanding of REST API design, database modeling and keeping frontend and backend consistent.

### 3. Development environment debugging
- **Task:** Diagnose configuration issues that prevented the frontend and backend from starting correctly.
- **How Code0 helped:** Assisted in analyzing configuration errors and suggesting corrections.
- **What I verified myself:** Installed dependencies, inspected the Vite configuration, corrected invalid syntax and investigated a MongoDB connection error caused by a missing environment variable.
- **Outcome:** Hands-on experience with development configuration, environment variables and database connectivity.

### 4. Backend quality and testing review
- **Task:** Review validation, error handling, API reliability and existing test coverage.
- **How Code0 helped:** Assisted in identifying possible improvements in structure, error handling, security and automated testing.
- **What I verified myself:** Examined the backend modules and the available tests, and noted additional test cases and security improvements.
- **Outcome:** Stronger understanding of backend quality assurance and the importance of validating behavior before deployment.

### Where Code0 was incomplete
During local setup, the Vite configuration contained incorrectly formatted newline characters that prevented the frontend development server from starting. I inspected the file and replaced it with valid configuration code. The backend also initially failed to connect to MongoDB because the connection string was missing from the environment variables. Both issues reinforced the need to validate generated code by running it locally.

### Limitations of AI coding assistants
- **Limited context:** may not understand the whole project or its dependencies, so changes need review
- **Configuration errors:** generated config files can contain syntax or environment mistakes
- **Unverified output:** code can look correct but still contain runtime errors or miss edge cases
- **Security gaps:** may overlook practices such as robust authentication, input validation and safe secret handling
- **Dependency issues:** suggested packages or versions can conflict with the existing project
- **Human review is required:** AI output cannot replace developer judgment, testing and understanding

**Conclusion:** Code0 is a useful assistant for accelerating coding, debugging and code understanding, but its output must be reviewed, tested and validated by the developer before use.

---

**Author:** Yelgodu Mohammed Arief
