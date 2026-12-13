# Semester.ai — Phases 1–7

Semester.ai is a focused MERN semester-exam preparation platform. **Phases 1–6 are implemented; Phase 7 final testing and deployment preparation are complete.** Phase 6 adds admin-managed exam timetables, semester-scoped student views, and live countdowns. Phase 7 added production cookie/CORS/CSRF readiness checks, regression tests, browser-flow coverage, and deployment documentation. The application has **not** been deployed to production. Broader performance analytics and expanded account management remain on the roadmap.

See [`PHASE-7-REPORT.md`](PHASE-7-REPORT.md) for the verification record and [`DEPLOYMENT.md`](DEPLOYMENT.md) for Vercel, Render, Atlas, Cloudinary, Gemini, cookie, and CORS setup.

## Requirements analysis

The complete project has three responsibilities:

- **Students:** prepare using syllabus progress, study materials, practice, mock tests, AI help, exam schedules, and performance insights.
- **Administrators:** manage academic content and schedules, provision accounts, and view platform information.
- **Platform:** protect student-owned records, restrict official content changes to admins, validate uploads, handle AI context safely, and use real records rather than demo statistics.

Phases 1–6 provide identity, syllabus/progress, PDF study materials, question practice, timed mock tests, a PDF-aware AI doubt solver, and exam schedules/countdowns. Broader performance analytics and expanded account management remain future modules.

## Architecture

```text
Browser
  └─ React + TypeScript + Vite + Tailwind
       ├─ React Router route / role guards
       ├─ Axios requests to /api (HttpOnly cookies)
       ├─ Syllabus and private topic progress
       ├─ Notes & PYQ PDF library
       ├─ Semester question bank and timed test runner
       ├─ Gemini academic tutor with source labels
       ├─ Student exam calendar and countdowns
       └─ Admin academic-content, exam-schedule, and mock-test tools
              │ same-origin Vite proxy during development
              ▼
       Express + TypeScript REST API
         ├─ Zod input validation, Multer upload limits, centralized errors
         ├─ JWT session in an HttpOnly cookie (SameSite=Lax in dev; Secure + SameSite=None in production)
         ├─ Role and semester enforcement; attempts scoped to their owner
         ├─ Server-side mock-test timers, answer secrecy, and grading
         ├─ Semester-scoped exam schedule CRUD and time filters
         ├─ Subject/unit-scoped PDF retrieval and Gemini calls, rate-limited
         ├─ Mongoose → MongoDB (content, private progress, attempts, schedules)
         ├─ Cloudinary (PDF bytes; API credentials stay server-side)
         └─ Google Gemini API (key stays server-side; prompt/chat is not persisted)
```

Students only see subjects, library items, and exam schedules for their authenticated semester. Progress records are keyed by the authenticated student and topic. Admin-only middleware protects content mutations. Syllabus percentages are calculated server-side from completed topics. PDFs are validated and stored in Cloudinary; MongoDB stores only metadata and the Cloudinary reference. Exam schedule timestamps are stored as UTC instants and displayed in India Standard Time. The tutor re-checks student semester access, retrieves at most two relevant course PDFs for the selected subject/unit, and sends them with the prompt to Gemini. The chat is kept in client memory and is not stored by Semester.ai.

## Project structure

```text
semester-ai/
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
├── DEPLOYMENT.md
├── PHASE-7-REPORT.md
├── playwright.config.ts
├── tsconfig.e2e.json
└── apps/
    ├── client/
    │   ├── .env.example
    │   ├── index.html
    │   ├── package.json
    │   ├── postcss.config.cjs
    │   ├── tailwind.config.cjs
    │   ├── tsconfig.json
    │   ├── tsconfig.app.json
    │   ├── tsconfig.node.json
    │   ├── vite.config.ts
    │   ├── e2e/
    │   │   ├── auth.spec.ts
    │   │   ├── mock-api.ts
    │   │   └── student-flows.spec.ts
    │   └── src/
    │       ├── App.tsx
    │       ├── main.tsx
    │       ├── index.css
    │       ├── vite-env.d.ts
    │       ├── components/
    │       │   ├── academic/EmptyState.tsx
    │       │   ├── academic/ProgressBar.tsx
    │       │   ├── academic/SubjectForm.tsx
    │       │   ├── academic/SubjectProgressCard.tsx
    │       │   ├── academic/TopicForm.tsx
    │       │   ├── academic/TopicStatusSelect.tsx
    │       │   ├── academic/UnitForm.tsx
    │       │   ├── auth/AuthPageLayout.tsx
    │       │   ├── layout/AppShell.tsx
    │       │   ├── layout/Sidebar.tsx
    │       │   ├── layout/Topbar.tsx
    │       │   ├── ui/BrandMark.tsx
    │       │   ├── ui/Button.tsx
    │       │   ├── ui/InlineAlert.tsx
    │       │   └── ui/LoadingScreen.tsx
    │       ├── features/auth/AuthContext.tsx
    │       ├── features/auth/LoginPage.tsx
    │       ├── features/auth/RegisterPage.tsx
    │       ├── features/auth/RouteGuards.tsx
    │       ├── lib/
    │       │   ├── api.ts
    │       │   ├── errors.ts
    │       │   ├── exam-time.ts
    │       │   └── format.ts
    │       ├── pages/
    │       │   ├── AcademicDoubtPage.tsx
    │       │   ├── AdminExamSchedulesPage.tsx
    │       │   ├── AdminPage.tsx
    │       │   ├── AdminPracticePage.tsx
    │       │   ├── AdminSubjectEditorPage.tsx
    │       │   ├── AdminSubjectsPage.tsx
    │       │   ├── DashboardPage.tsx
    │       │   ├── ExamSchedulePage.tsx
    │       │   ├── MockTestAttemptPage.tsx
    │       │   ├── MySubjectsPage.tsx
    │       │   ├── PracticePage.tsx
    │       │   ├── ProfilePage.tsx
    │       │   ├── StudyMaterialsPage.tsx
    │       │   ├── SubjectDetailPage.tsx
    │       │   └── SyllabusTrackerPage.tsx
    │       └── types/
    │           ├── academic.ts
    │           ├── ai.ts
    │           ├── auth.ts
    │           ├── exams.ts
    │           ├── materials.ts
    │           └── practice.ts
    └── server/
        ├── .env.example
        ├── package.json
        ├── tsconfig.json
        ├── tsconfig.build.json
        └── src/
            ├── app.ts
            ├── server.ts
            ├── config/cloudinary.ts
            ├── config/database.ts
            ├── config/env.ts
            ├── config/env.test.ts
            ├── config/gemini.ts
            ├── config/session-cookie.ts
            ├── controllers/ai.controller.ts
            ├── controllers/auth.controller.ts
            ├── controllers/exam-schedule.controller.ts
            ├── controllers/material.controller.ts
            ├── controllers/mock-test.controller.ts
            ├── controllers/progress.controller.ts
            ├── controllers/question.controller.ts
            ├── controllers/subject.controller.ts
            ├── controllers/test-attempt.controller.ts
            ├── controllers/topic.controller.ts
            ├── controllers/unit.controller.ts
            ├── middleware/auth.middleware.ts
            ├── middleware/error.middleware.ts
            ├── middleware/origin.middleware.ts
            ├── middleware/origin.middleware.test.ts
            ├── middleware/pdf-upload.middleware.ts
            ├── models/ExamSchedule.ts
            ├── models/MockTest.ts
            ├── models/Question.ts
            ├── models/StudentProgress.ts
            ├── models/StudyMaterial.ts
            ├── models/Subject.ts
            ├── models/TestAttempt.ts
            ├── models/Topic.ts
            ├── models/Unit.ts
            ├── models/User.ts
            ├── routes/admin.routes.ts
            ├── routes/ai.routes.ts
            ├── routes/auth.routes.ts
            ├── routes/exam-schedules.routes.ts
            ├── routes/health.routes.ts
            ├── routes/materials.routes.ts
            ├── routes/mock-tests.routes.ts
            ├── routes/progress.routes.ts
            ├── routes/questions.routes.ts
            ├── routes/subjects.routes.ts
            ├── routes/test-attempts.routes.ts
            ├── routes/topics.routes.ts
            ├── routes/units.routes.ts
            ├── schemas/academic.schemas.ts
            ├── schemas/ai.schemas.ts
            ├── schemas/auth.schemas.test.ts
            ├── schemas/auth.schemas.ts
            ├── schemas/exam-schedule.schemas.ts
            ├── schemas/material.schemas.ts
            ├── schemas/practice.schemas.ts
            ├── scripts/createAdmin.ts
            ├── services/academic.service.ts
            ├── services/gemini.service.ts
            ├── services/study-context.service.ts
            ├── services/test-attempt.service.ts
            ├── types/express.d.ts
            ├── utils/http.ts
            ├── integration/auth.integration.test.ts
            └── integration/production-security.integration.test.ts
```

## Implemented features

### Phase 1 — foundation

- Student registration, login, logout, persistent signed session, and current-user restoration.
- JWT in an HttpOnly cookie; bcrypt password hashing; normalized email; strict Zod request validation.
- Public registration is student-only. Admins are provisioned through a server-side bootstrap command.
- Responsive dashboard shell, profile page, protected routes, and administrator account overview.

### Phase 2 — academic management and syllabus tracking

- Admin subject CRUD with name, code, semester, description, search, filters, and pagination.
- Admin unit and topic CRUD.
- Student subjects and syllabus views filtered to the signed-in student's semester.
- Per-student `not_started`, `in_progress`, and `completed` topic status.
- Subject, unit, and overall completion calculated from real topic/progress documents.

### Phase 3 — PDF library

- Admin uploads PDF notes and previous-year papers, assigns subject and optional unit, and adds title, description, and category.
- PDF bytes stream from memory storage to Cloudinary; file content is not stored in MongoDB.
- Server checks PDF extension, MIME type, `%PDF-` signature, and a 15 MB size limit. Uploads are rate-limited.
- Students browse and filter by subject, unit, and category, search titles/descriptions, paginate, preview in an embedded PDF viewer, and open/download.
- Students cannot upload or delete official materials. Library results and single-material access are semester-scoped.
- Removing a subject deletes linked PDF assets and metadata. Removing a unit clears the unit association on its materials.

### Phase 4 — question bank and timed MCQ tests

- Admins create, edit, and delete topic-linked MCQ, short-answer, long-answer, and numerical questions. Question placement is validated against the selected subject/unit/topic hierarchy.
- Students see only questions in their registered semester, with search, subject/unit/topic/type/difficulty filters and pagination. Correct answers and explanations are omitted from student question-list responses; published mock-test questions cannot be revealed from the question bank, and all in-progress attempt responses omit answer keys.
- Admins assemble published or draft timed MCQ mock tests from questions in one subject. A test records its question set, duration, instructions, and total marks.
- Starting a test creates a server-timed attempt with immutable question snapshots. Refreshing or returning resumes the same active attempt; answer and review-flag changes are saved to MongoDB.
- The server rejects changes after the expiry time, automatically grades on submission or expiry, and reveals answer keys/explanations only after the attempt ends.
- Attempt history and detail endpoints are restricted to the authenticated student who owns the attempt. Cross-semester tests are hidden and cannot be started.
- Content deletion preserves history: questions in tests or saved attempts cannot be deleted; subjects with saved mock attempts cannot be removed.

### Phase 5 — Gemini-powered academic doubt solving

- Added a student-only `/tutor` page with semester subjects, optional unit filter, accessible chat UI, recent-turn context, retry, and in-memory conversations.
- `POST /api/ai/doubts` validates the current student, subject semester, optional unit ownership, question, and bounded history before making a provider call.
- The server ranks PDF material metadata for the selected subject and optional unit, and sends at most two relevant PDFs (15 MB each, 18 MB combined before base64 encoding) with the question to Gemini. PDFs must come from trusted HTTPS Cloudinary raw-upload URLs and pass a `%PDF-` signature check.
- Answers label available materials as `[Source 1]` etc. When no notes are available—or retrieval fails—the UI discloses that the answer uses general knowledge. Provider instructions treat PDF contents as untrusted reference data and disallow invented source/page citations.
- Requests are limited to 10 per student per 15 minutes. Gemini credentials remain server-side. Semester.ai does not persist chat history; the current question, recent conversation, and selected PDF bytes are sent to the configured Google Gemini API. The UI discloses that questions, recent chat context, and retrieved PDFs go to Google Gemini; it directs students to check their institution’s approved provider plan and not to include personal or confidential information.
- Gemini configuration is optional. If `GEMINI_API_KEY` is empty, the tutor endpoint returns a clear `503` while other modules continue to work. `GEMINI_MODEL` can override the default.

### Phase 6 — exam schedules and countdowns

- Admins create, edit, and delete exam entries attached to a semester subject, with title, exam type, start time, duration, optional venue, and student-facing details.
- Schedule mutations are admin-only; the server validates the subject and protects subjects from deletion until their schedules are removed.
- Students can only retrieve schedules for subjects in their own semester. The API supports subject, upcoming, and past filters.
- The student `/exams` page highlights the next exam, updates countdowns, labels in-progress/completed exams, and shows venue/duration details.
- Admins manage schedules from `/admin/exams`. Admin-entered times are explicitly interpreted as India Standard Time (UTC+05:30), stored as UTC instants, and displayed in IST.

### API routes added in Phase 6

| Method | Route | Access |
|---|---|---|
| `GET` | `/api/exam-schedules?page=&limit=&subjectId=&period={all,upcoming,past}` | Authenticated; students are semester-scoped |
| `POST` | `/api/exam-schedules` | Admin |
| `PATCH` / `DELETE` | `/api/exam-schedules/:scheduleId` | Admin |

### API routes added in Phase 5

| Method | Route | Access |
|---|---|---|
| `POST` | `/api/ai/doubts` | Student; semester-scoped subject/unit and bounded chat history; rate-limited |

### API routes added in Phase 4

| Method | Route | Access |
|---|---|---|
| `GET` | `/api/questions?page=&limit=&search=&subjectId=&unitId=&topicId=&type=&difficulty=` | Authenticated; student results are semester-scoped and answer-free |
| `GET` | `/api/questions/:questionId/answer` | Authenticated; semester-scoped; published-test answer keys are withheld |
| `POST` | `/api/questions` | Admin |
| `PATCH` / `DELETE` | `/api/questions/:questionId` | Admin; referenced questions are protected |
| `GET` | `/api/mock-tests?page=&limit=&subjectId=` | Authenticated; students see only published tests for their semester |
| `POST` | `/api/mock-tests` | Admin |
| `PATCH` / `DELETE` | `/api/mock-tests/:testId` | Admin; tests with attempts cannot be deleted |
| `GET` | `/api/test-attempts?page=&limit=` | Student; only the signed-in student's attempts |
| `POST` | `/api/test-attempts` | Student; starts or resumes a semester-eligible published test |
| `GET` | `/api/test-attempts/:attemptId` | Student; owner only |
| `PATCH` | `/api/test-attempts/:attemptId/answers` | Student; owner only, active attempt and server timer enforced |
| `POST` | `/api/test-attempts/:attemptId/submit` | Student; owner only; server grades the saved answers |

### API routes added in Phase 3

| Method | Route | Access |
|---|---|---|
| `GET` | `/api/materials?page=&limit=&search=&subjectId=&unitId=&category=` | Authenticated; students are semester-scoped |
| `GET` | `/api/materials/:materialId` | Authenticated; student semester access enforced |
| `POST` | `/api/materials` | Admin; multipart fields plus one `file` PDF |
| `DELETE` | `/api/materials/:materialId` | Admin |

### Phase 2 academic routes

| Method | Route | Access |
|---|---|---|
| `GET` | `/api/subjects?page=&limit=&search=&semester=` | Authenticated; students are always semester-scoped |
| `GET` | `/api/subjects/:subjectId` | Authenticated; student semester access enforced |
| `POST` | `/api/subjects` | Admin |
| `PATCH` / `DELETE` | `/api/subjects/:subjectId` | Admin |
| `POST` | `/api/subjects/:subjectId/units` | Admin |
| `PATCH` / `DELETE` | `/api/units/:unitId` | Admin |
| `POST` | `/api/units/:unitId/topics` | Admin |
| `PATCH` / `DELETE` | `/api/topics/:topicId` | Admin |
| `GET` | `/api/progress` | Student; only the current student's summary |
| `PATCH` | `/api/progress/topics/:topicId` | Student; updates only the current student's status |


## Requirements

- Node.js **20.19 or newer**.
- npm 10 or newer.
- MongoDB local instance or MongoDB Atlas connection string.
- Cloudinary account to enable PDF upload and deletion.
- Google Gemini API key to enable the optional AI doubt solver.

## Setup

1. Install dependencies from the project root:

   ```bash
   npm install
   ```

2. Create the server environment file:

   ```bash
   cp apps/server/.env.example apps/server/.env
   ```

   Set `MONGO_URI` to a MongoDB connection string that includes an explicit database name (for example, `/semester_ai`) and set a private `JWT_SECRET` (generate with `openssl rand -base64 48`). The startup log reports the MongoDB database name separately from `NODE_ENV`; a database called `test` does not mean the server is running in test mode. For Phase 3 uploads, also set the Cloudinary credentials. Set `GEMINI_API_KEY` to enable the Phase 5 tutor; optionally override `GEMINI_MODEL`. In production, set `CLIENT_ORIGIN` to one or more exact HTTPS browser origins. Keep all secrets out of source control and frontend variables.

3. (Optional) Provision the first administrator by setting `ADMIN_FULL_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `apps/server/.env`, then run:

   ```bash
   npm run seed:admin
   ```

   The command creates an admin account if that email is unused and will not modify an existing account.

4. Start the API and Vite client together:

   ```bash
   npm run dev
   ```

   - Client: `http://localhost:5173`
   - API: `http://localhost:5000`
   - Vite proxies `/api` to Express during development.

5. Register a student or sign in as admin. Create subjects, units and topics; publish dates from **Exam schedules**; add questions and timed tests from **Question bank & tests**; upload PDFs from **Notes & PYQs**. Students can track countdowns from **Exam schedule**, ask **AI tutor** for subject-scoped explanations, and use **Practice & mock tests**.

## Environment variables

`apps/server/.env`:

| Variable | Required | Purpose |
|---|---:|---|
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | API port; defaults to `5000` |
| `MONGO_URI` | Yes | MongoDB connection string with an explicit database name, e.g. `mongodb://127.0.0.1:27017/semester_ai`; a missing name defaults to `test` and is rejected |
| `JWT_SECRET` | Yes | At least 32 characters; use a random secret |
| `JWT_TTL_DAYS` | No | Cookie/JWT lifetime, 1–30 days; defaults to 7 |
| `BCRYPT_ROUNDS` | No | Hash work factor, 10–15; defaults to 12 |
| `CLIENT_ORIGIN` | Yes in production | Comma-separated exact HTTPS browser origins; no paths or wildcards |
| `CLOUDINARY_CLOUD_NAME` | To enable uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | To enable uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | To enable uploads | Cloudinary API secret |
| `GEMINI_API_KEY` | To enable AI tutor | Private Google Gemini API key; never expose to the client |
| `GEMINI_MODEL` | No | Gemini model ID; defaults to `gemini-3.8-flash` |
| `ADMIN_FULL_NAME` | For admin setup | Name for bootstrap command only |
| `ADMIN_EMAIL` | For admin setup | Email for bootstrap command only |
| `ADMIN_PASSWORD` | For admin setup | Strong bootstrap password only |

Without Cloudinary credentials, the API still starts and the academic app works, but PDF uploads/deletions return a configuration error. Without `GEMINI_API_KEY`, the app still works and the AI tutor explains that it is not configured. `apps/client/.env` is optional; `VITE_API_BASE_URL` defaults to `/api` and `VITE_API_PROXY_TARGET` to `http://127.0.0.1:5000`.

## Test and build

Run from the project root:

```bash
npm run typecheck
npm run typecheck:e2e
npm test
npm run test:e2e
npm run build
npm audit
```

`npm test` runs schema and API integration tests against a temporary MongoDB instance using `mongodb-memory-server`. It verifies auth and role boundaries, bcrypt hashing/comparison, cookie session restoration/logout, production cookie/CORS/origin rules, semester scoping, student progress/attempt isolation, upload validation, answer secrecy during active tests, server-timed expiry, saved answers, grading, AI tutor access checks, subject/unit PDF selection, Gemini request construction, health readiness, and exam schedule administration/time filtering. Gemini and Cloudinary network calls are stubbed; no real provider credentials or uploads are used. First test run may download a MongoDB binary.

`npm run test:e2e` starts a local Vite server on port 5174 and runs Chromium browser tests. Install the browser once with `npx playwright install chromium`. Browser tests mock `/api` and provider responses; they exercise sign-in/registration, session restoration and role guards, recoverable dashboard errors, mobile navigation/overflow, PDF preview shell, tutor UI, IST schedule entry, answer saving, and timer-driven test submission. They do not verify a live backend or third-party account.

## Deployment preparation

The app has not been deployed. Follow [`DEPLOYMENT.md`](DEPLOYMENT.md) for the prepared Vercel + Render + MongoDB Atlas configuration, Cloudinary/Gemini variables, same-origin API rewrite, production CORS/origin allowlist, secure cookie behavior, admin bootstrap, and required live smoke tests. [`PHASE-7-REPORT.md`](PHASE-7-REPORT.md) records the checks actually completed and what remains unverified.

## Phase boundary / known limitations

Phases 1–6 are functionally implemented; Phase 7 testing and deployment preparation are complete, but live production setup remains unverified. Broader performance analytics dashboards and expanded account-management workflows remain future modules. Subject catalogs are currently shared by semester because the brief did not define branch- or college-specific catalogs. Cloudinary delivery URLs are returned to authorized library users; users who share a file URL may allow others to access that PDF. The tutor currently retrieves at most two PDFs using metadata relevance heuristics and does not persist conversations. Exam schedule times are stored in UTC and displayed as IST; there is no per-user timezone setting.
# semexam
