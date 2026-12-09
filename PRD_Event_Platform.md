# PRD: Event Management & Registration Platform (MERN)

> Hand this file to your AI coding tool. It describes WHAT to build, HOW to build it, and in WHAT ORDER.
> Source: Addon Shareware Pvt. Ltd. hiring assignment (fresher take-home, 3 days).

---

## 0. Rules the AI Must Follow (Read First)

### 0.1 Create `ai.txt` BEFORE anything else
1. Before writing any code, create a file named `ai.txt` in the repo root.
2. Write the **complete PRD understanding** at the top of it (project goal, stack, the 10 steps, assumptions).
3. After **every action**, append an entry to `ai.txt`. An action is: starting or finishing a step, creating or editing a file, installing a package, running a command, making a decision or assumption, hitting an error and fixing it.
4. Use this format for every entry:

```
[YYYY-MM-DD HH:mm] STEP-<n> <step-name>
ACTION   : what was done
FILES    : files created / changed
COMMAND  : commands run (if any)
REASON   : why this was done
RESULT   : worked / failed + how it was fixed
NEXT     : what comes next
```

5. Never write secrets (API keys, passwords, SMTP credentials, Mongo URI) in `ai.txt`.
6. `ai.txt` is committed to Git along with each step.

### 0.2 Working rules
- Work on **one step at a time**. Finish it, test it, then **stop and tell the user**: "Step N `<step-name>` is complete. Please verify and push."
- Do not start the next step until the user says to continue.
- Use only the stack in Section 1. Do not swap libraries without logging the reason in `ai.txt`.
- Write simple, readable code with clear names. The user must be able to explain every line in the interview.
- If something in the PRD is unclear, make a reasonable assumption, write it in `ai.txt` **and** in the README "Assumptions" section.
- Never hardcode secrets. Use `.env` and keep `.env.example` updated.
- Validate on **both** client and server. Enforce access control **on the server**.
- A smaller app that works well beats a large app that breaks. Finish Core modules first, then Bonus.

### 0.3 Git push convention
Each step has a **step name**. Use it for the branch/tag and the commit:

```
git add .
git commit -m "step-01-project-foundation: init backend, ai.txt, env, db connection"
git push origin main
```

---

## 1. Tech Stack (Fixed)

| Layer | Choice |
|---|---|
| Frontend | React (Vite) + **Tailwind CSS** + React Router + Axios |
| Backend | Node.js + Express.js |
| Database | **MongoDB** (Mongoose ODM) |
| Email | **Nodemailer** (Gmail SMTP or Mailtrap sandbox) |
| File upload | **Multer** (memory storage) + **Cloudinary** (cloud storage) |
| Auth | JWT + bcryptjs |
| Validation | Zod (or express-validator) on server; react-hook-form + Zod on client |
| Extras | helmet, cors, express-rate-limit, morgan, slugify, nanoid, qrcode (bonus), csv generation (json2csv or manual) |

**Why MongoDB (for README):** event pages, form builders and registrations have flexible, nested, per-event structures (dynamic fields, ordered sections). Documents fit this naturally without schema migrations.

**Why Multer + Cloudinary:** Multer parses multipart uploads in Express. Files are held in memory and streamed to Cloudinary, so no files are stored on the server disk (works on Render/Railway free tiers).

---

## 2. Product Summary

Organizations sign up, create events, build a public landing page for each event (no code), design a custom registration form, define free ticket categories with seat limits, publish a public link, and manage participants from a dashboard. Visitors open the link, register, and receive a confirmation email. All registrations are free; no payment gateway.

**Users**
- **Organization (organizer):** manages only its own events and registrations.
- **Visitor/Participant:** no login; registers on the public page.
- **Admin (Bonus):** platform owner.

---

## 3. Module to Step Mapping

| Assignment Module | Priority | Built in Step |
|---|---|---|
| 1. Organization registration & auth | Core | 3, 7 |
| 2. Organization dashboard | Core | 4, 7 |
| 3. Event creation | Core | 4, 8 |
| 4. Landing page builder | Core (most important) | 5, 8, 9 |
| 5. Dynamic registration form builder | Core | 5, 8, 9 |
| 6. Ticket categories & capacity | Core | 5, 6, 8 |
| 7. Publishing & public link | Core | 4, 6, 9 |
| 8. Participant registration | Core | 6, 9 |
| 9. Event management dashboard | Core | 6, 9 |
| 10. Admin panel | Bonus | 10 |
| 11. UI/UX | All | 7, 8, 9, 10 |

---

## 4. The 10 Steps at a Glance

| # | Step Name (use for push) | Area | Outcome |
|---|---|---|---|
| 1 | `step-01-project-foundation` | Backend | Repo, `ai.txt`, Express server, DB connect, env, folder structure |
| 2 | `step-02-database-models` | Backend | All Mongoose models + indexes |
| 3 | `step-03-auth-and-uploads` | Backend | Org signup/login, JWT, middleware, Multer + Cloudinary |
| 4 | `step-04-event-and-dashboard-api` | Backend | Event CRUD, slug, publish/unpublish/close, org dashboard stats |
| 5 | `step-05-builder-and-ticket-api` | Backend | Landing page builder, form builder, ticket categories APIs |
| 6 | `step-06-registration-email-participants-api` | Backend | Public page API, registration, capacity, email, participants, CSV, stats |
| 7 | `step-07-frontend-foundation-auth-dashboard` | Frontend | Vite + Tailwind, routing, auth pages, org dashboard |
| 8 | `step-08-event-wizard-and-builders-ui` | Frontend | Event creation flow, landing page builder, form builder, tickets UI |
| 9 | `step-09-public-page-and-participants-ui` | Frontend | Public event page, registration + confirmation, participant management |
| 10 | `step-10-bonus-polish-deploy-docs` | Final | Bonus features, tests, UI polish, deployment, README, demo |

Steps 1 to 6 = **backend first (fully tested with Postman/Thunder Client)**. Steps 7 to 9 = frontend. Step 10 = finish.

---

## 5. Project Structure

```
event-platform/
├── ai.txt                      # AI activity log (create FIRST)
├── README.md
├── .gitignore
├── server/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js           # entry point
│       ├── app.js              # express app, middleware, routes
│       ├── config/             # db.js, cloudinary.js, mailer.js, env.js
│       ├── models/             # Organization, Event, LandingPage, RegistrationForm,
│       │                       # TicketCategory, Registration
│       ├── controllers/
│       ├── routes/
│       ├── middleware/         # auth.js, error.js, upload.js, validate.js, rateLimit.js
│       ├── validators/         # zod schemas
│       ├── services/           # emailService.js, uploadService.js, registrationService.js
│       ├── utils/              # slug.js, regId.js, csv.js, ApiError.js, asyncHandler.js
│       └── templates/          # email HTML templates
└── client/
    ├── .env.example
    ├── package.json
    └── src/
        ├── main.jsx, App.jsx
        ├── api/                # axios instance + api functions
        ├── context/            # AuthContext
        ├── hooks/
        ├── components/         # ui/, layout/, builder/, form/, public/
        ├── pages/              # auth/, dashboard/, event/, public/, admin/
        ├── templates/          # landing page layouts
        └── utils/
```

---

## 6. Data Model (MongoDB / Mongoose)

### 6.1 Organization
| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | required, unique, lowercase |
| phone | String | required |
| password | String | bcrypt hash, `select: false` |
| logoUrl, logoPublicId | String | Cloudinary |
| description | String | |
| role | String | `org` (default) or `admin` (bonus) |
| isActive | Boolean | default true (admin can deactivate) |
| timestamps | | |

### 6.2 Event
| Field | Type | Notes |
|---|---|---|
| organization | ObjectId ref | required, indexed |
| name, description, category | String | |
| date | Date | event date |
| startTime, endTime | String | `HH:mm` |
| mode | String | `online` or `offline` |
| venue | String | location, or meeting link for online |
| organizer | `{ name, email, phone }` | |
| contact | `{ email, phone }` | |
| bannerUrl, bannerPublicId, logoUrl, logoPublicId | String | Cloudinary |
| gallery[] , videoUrl | | Bonus |
| slug | String | unique, readable, e.g. `techfest-2027` |
| status | String | `draft`, `published`, `unpublished`, `closed`, `cancelled` |
| registrationStart, registrationEnd | Date | |
| maxRegistrations | Number | event-level limit |
| registrationCount | Number | default 0 |
| isTakenDown | Boolean | admin action (bonus) |
| timestamps | | |

### 6.3 LandingPage (one per event)
| Field | Type | Notes |
|---|---|---|
| event | ObjectId ref | unique |
| template | String | `classic` (+ `modern`, `minimal` bonus) |
| theme | `{ primaryColor, secondaryColor, backgroundColor, textColor, fontFamily, buttonStyle }` | |
| heroHeading, heroSubheading | String | |
| highlights[] | `[String]` | |
| sections[] | array | see below |

Each section: `{ id, type, title, enabled, order, content }`
`type` is one of: `about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`
`content` by type:
- about: `{ text, images[] }`
- schedule: `[{ time, title, description }]`
- speakers: `[{ name, role, bio, photoUrl }]`
- sponsors: `[{ name, logoUrl, link }]`
- venue: `{ address, mapLink, notes }`
- faqs: `[{ question, answer }]`
- contact: `{ email, phone, website, socials }`

### 6.4 RegistrationForm (one per event)
| Field | Type | Notes |
|---|---|---|
| event | ObjectId ref | unique |
| fields[] | array | ordered |

Each field: `{ key, label, type, required, placeholder, options[], validation: { minLength, maxLength, min, max }, order, isDefault }`
`type`: `text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date` (+ `file` bonus)
`key` is a stable slug (e.g. `full_name`) used as the key in saved answers.

Preset library (user can add with one click): full name, email, phone, college/university, course/branch, year of study, company, designation, age, gender, address.
Full name, email and phone are always present by default (email is needed for confirmation mail).

### 6.5 TicketCategory
`{ event, name, description, quantity, registeredCount (default 0), order }`

### 6.6 Registration
| Field | Type | Notes |
|---|---|---|
| event | ObjectId ref | indexed |
| ticketCategory | ObjectId ref | |
| registrationId | String | unique, e.g. `TF27-8K3M2Q` |
| data | Mixed (Object) | all submitted form answers keyed by field `key` |
| name, email, phone | String | denormalized for search/filter/CSV |
| status | String | `confirmed` (default), `cancelled` |
| emailSent | Boolean | |
| timestamps | | |

Indexes: `{ event, email }` unique (assumption: one registration per email per event), `{ event, createdAt }`, text/regex search on name/email/phone.

---

## 7. API Design (REST, prefix `/api`)

Response format: `{ success: true, data, message }` or `{ success: false, message, errors? }`.

### Auth
| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | multipart: name, email, phone, password, description, logo |
| POST | `/auth/login` | public | returns JWT + org |
| GET | `/auth/me` | org | current org |
| POST | `/auth/logout` | org | client clears token |
| PUT | `/auth/profile` | org | optional update |

### Organization dashboard
| GET | `/dashboard/stats` | org | total events, active events, total registrations |
| GET | `/dashboard/events` | org | upcoming + past events |
| GET | `/dashboard/recent-registrations` | org | latest registrations |

### Events (org only, ownership enforced)
| POST | `/events` | create (multipart: banner, logo) |
| GET | `/events` | list own events (filter by status/search) |
| GET | `/events/:id` | own event details |
| PUT | `/events/:id` | edit details (+ banner/logo) |
| DELETE | `/events/:id` | delete event + related data |
| PATCH | `/events/:id/publish` | publish |
| PATCH | `/events/:id/unpublish` | unpublish |
| PATCH | `/events/:id/close-registrations` | close |
| PATCH | `/events/:id/cancel` | cancel |

### Builder (org only)
| GET/PUT | `/events/:id/landing-page` | get/save template, theme, hero, highlights, sections order |
| POST | `/events/:id/landing-page/upload` | upload section image (speaker photo, sponsor logo, banner) |
| GET/PUT | `/events/:id/form` | get/save form fields |
| GET | `/events/:id/tickets` | list categories |
| POST | `/events/:id/tickets` | add category |
| PUT | `/events/:id/tickets/:ticketId` | edit category |
| DELETE | `/events/:id/tickets/:ticketId` | delete (blocked if registrations exist) |
| PUT | `/events/:id/registration-settings` | start/end dates, max limit |

### Event management (org only)
| GET | `/events/:id/stats` | totals, per category, seats remaining, (bonus: over time) |
| GET | `/events/:id/participants` | list + `search`, `ticket`, `from`, `to`, `page`, `limit` |
| GET | `/events/:id/participants/:regId` | full details |
| GET | `/events/:id/participants/export` | CSV download |

### Public (no login)
| GET | `/public/events/:slug` | event + landing page + form + tickets with seats remaining (published only) |
| POST | `/public/events/:slug/register` | submit registration |
| GET | `/public/registrations/:registrationId` | confirmation data |
| GET | `/public/registrations/:registrationId/ticket` | (bonus) QR ticket PDF/image |

### Admin (Bonus)
| POST | `/admin/login` (or reuse `/auth/login` with role check) |
| GET | `/admin/organizations`, `/admin/events`, `/admin/stats` |
| PATCH | `/admin/organizations/:id/status` | activate/deactivate |
| PATCH | `/admin/events/:id/takedown` | take down event |

---

## 8. Core Business Rules

1. **Ownership:** every org route loads the event by `{ _id, organization: req.user.id }`. If not found, return 404 (never reveal other orgs' data).
2. **Slug:** `slugify(name)`; if taken, append a short suffix (`techfest-2027-x7k`). Slug is generated at creation and stays stable (editable only while in draft).
3. **Publish rules:** an event can be published only if it has: name, date, at least one ticket category, and a registration form. Unpublished or draft events return 404 on public routes.
4. **Registration allowed only if ALL true:** event `status = published`; now is between `registrationStart` and `registrationEnd`; event `registrationCount < maxRegistrations`; chosen category `registeredCount < quantity`; category belongs to the event; org is active; event not taken down.
5. **Seat safety (no overselling):** reserve a seat with an atomic update, e.g. `TicketCategory.findOneAndUpdate({ _id, registeredCount: { $lt: quantity } }, { $inc: { registeredCount: 1 } })`, and the same for the event counter. If the registration insert fails, roll the counters back.
6. **Auto-stop:** computed at request time (seats gone or end date passed), so no cron is needed. The public page shows "Registrations closed" or "Sold out".
7. **Dynamic validation:** server loads the event's form fields and validates the submitted `data` against them (required, type, email/phone format, number range, option must be one of the allowed options, checkbox values subset of options). Ignore unknown keys.
8. **Registration ID:** `<EVENT-PREFIX>-<6 chars from nanoid uppercase>` (unique index, retry on collision).
9. **Email:** sent after a successful save; failure to send must not fail the registration (set `emailSent=false`, log the error).
10. **Cascade delete:** deleting an event removes its landing page, form, ticket categories, registrations and Cloudinary images.

---

## 9. Environment Variables

`server/.env.example`
```
PORT=5000
NODE_ENV=development
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Event Platform <no-reply@example.com>"

ADMIN_EMAIL=
ADMIN_PASSWORD=
```

`client/.env.example`
```
VITE_API_URL=http://localhost:5000/api
```

---

# THE 10 STEPS

---

## STEP 1: `step-01-project-foundation`
**Area:** Backend | **Goal:** A running Express server connected to MongoDB with clean structure and the AI log in place.

### Tasks
1. **Create `ai.txt` first** (see Section 0.1). Paste the full PRD understanding at the top, then log this step.
2. Create the root folder, `git init`, `.gitignore` (`node_modules`, `.env`, `dist`, uploads), and a placeholder `README.md`.
3. Create `server/`, run `npm init -y`, install: `dotenv express mongoose dotenv cors helmet morgan express-rate-limit bcryptjs jsonwebtoken multer cloudinary nodemailer zod slugify nanoid` and dev: `nodemon`.
4. Create the folder structure from Section 5 (backend part).
5. Build `app.js`: , `cors` (origin = `CLIENT_URL`), `express.json({ limit: '1mb' })`, `morgan`, a global rate limiter, health route `GET /api/health`.
6. Build `config/db.js` (Mongoose connect with error handling) and `env.js` (fail fast if required env vars are missing).
7. Add utilities: `ApiError`, `asyncHandler`, and a global error handler middleware (handles Mongoose validation/duplicate key/cast errors, Zod errors, Multer errors, JWT errors) plus a 404 handler.
8. Add `.env.example`, npm scripts (`dev`, `start`).

### Acceptance checklist
- [ ] `ai.txt` exists, contains the PRD understanding and a log of this step
- [ ] `npm run dev` starts the server and connects to MongoDB
- [ ] `GET /api/health` returns success
- [ ] Unknown route returns a clean JSON 404
- [ ] No secrets committed

**Commit:** `step-01-project-foundation: server setup, db connection, error handling, ai.txt`

---

## STEP 2: `step-02-database-models`
**Area:** Backend | **Goal:** All schemas ready, indexed and documented.

### Tasks
1. Create Mongoose models exactly as in Section 6: `Organization`, `Event`, `LandingPage`, `RegistrationForm`, `TicketCategory`, `Registration`.
2. Add required fields, enums, defaults, `trim`, `lowercase`, and `timestamps`.
3. Add indexes: unique `Organization.email`, unique `Event.slug`, `Event.organization`, unique `Registration.registrationId`, unique `{ event, email }`, `{ event, createdAt }`.
4. `Organization`: hash password in a `pre('save')` hook and add a `comparePassword` method.
5. Add model-level helpers: `Event.isRegistrationOpen()` (checks status, dates, limits), `TicketCategory.remaining` virtual.
6. Write a small seed script `seed.js` (optional) that creates one demo org and one admin.
7. Draw the **ER diagram** (Mermaid in README or an image) and save it for the README.

### Acceptance checklist
- [ ] All six models load without errors
- [ ] Duplicate email / slug / registrationId is rejected by the database
- [ ] ER diagram draft saved
- [ ] `ai.txt` updated

**Commit:** `step-02-database-models: mongoose schemas, indexes, helpers`

---

## STEP 3: `step-03-auth-and-uploads`
**Area:** Backend | **Goal:** Secure organization authentication and cloud uploads.

### Tasks
1. `config/cloudinary.js` and `middleware/upload.js`: Multer with **memory storage**, 2 to 5 MB limit, allow only `image/jpeg, image/png, image/webp`.
2. `services/uploadService.js`: `uploadToCloudinary(buffer, folder)` using `upload_stream`, and `deleteFromCloudinary(publicId)`.
3. `validators/auth.validator.js`: Zod schemas (org name 2 to 100, valid email, phone format, password min 8 with a letter and number, description max length).
4. `POST /auth/register`: validate, check duplicate email, upload logo (optional but supported), create org, return JWT + org (no password).
5. `POST /auth/login`: verify password, block inactive orgs, return JWT. Use a generic "Invalid email or password" message.
6. `middleware/auth.js`: `protect` (verify Bearer JWT, load org, reject if inactive) and `restrictTo('admin')`.
7. `GET /auth/me`, `POST /auth/logout` (stateless acknowledgement), optional `PUT /auth/profile`.
8. Apply a stricter rate limit to login/register.
9. Test every route in Postman/Thunder Client.

### Acceptance checklist
- [ ] Register with logo works; logo URL points to Cloudinary
- [ ] Password is stored hashed
- [ ] Login returns token; wrong password gives a generic error
- [ ] Protected route without a token returns 401
- [ ] Wrong file type or oversized file is rejected with a clear message

**Commit:** `step-03-auth-and-uploads: org auth, jwt middleware, multer + cloudinary`

---

## STEP 4: `step-04-event-and-dashboard-api`
**Area:** Backend | **Goal:** Event lifecycle and the organization dashboard data.

### Tasks
1. `validators/event.validator.js`: name, description, category, date (valid), start/end time (`end > start`), mode, venue, organizer, contact.
2. `POST /events`: create with `status=draft`, upload banner and logo, generate unique slug, auto-create empty `LandingPage` (default template + default sections), default `RegistrationForm` (full name, email, phone) so the builders always have data.
3. `GET /events` (own events, filter by status, search by name, pagination), `GET /events/:id`.
4. `PUT /events/:id`: edit details; replace banner/logo (delete old image from Cloudinary).
5. Status endpoints: `publish`, `unpublish`, `close-registrations`, `cancel`, with the publish rules from Section 8.
6. `DELETE /events/:id`: cascade delete (Section 8, rule 10).
7. Dashboard endpoints: `stats` (total events, active events, total registrations), `events` (upcoming and past based on `date`), `recent-registrations` (latest 10).
8. **Ownership check on every route** (helper `getOwnedEvent(req)`).
9. Test with two different organizations to prove org A cannot read, edit or delete org B's event.

### Acceptance checklist
- [ ] Create, edit, list, delete event works
- [ ] Slug is unique and readable
- [ ] Org A gets 404 on org B's event for every route
- [ ] Publish fails with a helpful message if requirements are missing
- [ ] Dashboard numbers are correct

**Commit:** `step-04-event-and-dashboard-api: event crud, slug, status actions, dashboard stats`

---

## STEP 5: `step-05-builder-and-ticket-api`
**Area:** Backend | **Goal:** Landing page builder, form builder and ticket categories (the most important modules).

### Tasks
1. **Landing page API**
   - `GET /events/:id/landing-page`, `PUT /events/:id/landing-page`.
   - Validate: `template` in allowed list; `theme` colors are valid hex; `fontFamily` from an allowed list; sections have valid `type`, unique `id`, `order`.
   - Section order is stored in `order` (reordering = send the full ordered array).
   - Sanitize text fields (strip HTML/script) to prevent XSS.
   - `POST /events/:id/landing-page/upload`: upload one image (banner, speaker photo, sponsor logo) and return the URL.
2. **Form builder API**
   - `GET/PUT /events/:id/form`.
   - Validate: allowed field types; `key` unique and slug-safe; dropdown/radio/checkbox must have at least one option; labels not empty; validation numbers sensible (`min <= max`).
   - Keep email field mandatory and non-removable (needed for confirmation mail).
3. **Ticket categories API**
   - CRUD routes from Section 7.
   - Sum of category quantities must not exceed `maxRegistrations` (or warn clearly; document your choice).
   - Block deleting a category that already has registrations; block reducing quantity below `registeredCount`.
   - `PUT /events/:id/registration-settings`: `registrationStart < registrationEnd`, `registrationEnd <= event date` (assumption), `maxRegistrations >= 1`.
4. Test full flow in Postman: create event, update landing page, add form fields, add 3 ticket categories.

### Acceptance checklist
- [ ] Sections can be added, removed, disabled and reordered and persist in order
- [ ] Theme and template save correctly
- [ ] Form fields of all 9 types can be saved with options and validation rules
- [ ] Ticket limits and registration dates validate correctly
- [ ] All routes enforce ownership

**Commit:** `step-05-builder-and-ticket-api: landing page, form builder, ticket categories`

---

## STEP 6: `step-06-registration-email-participants-api`
**Area:** Backend | **Goal:** Public pages, safe registration, emails, participant management.

### Tasks
1. `GET /public/events/:slug`: return only published, non-taken-down events. Include event, landing page (enabled sections only, in order), form fields, ticket categories with `remaining`, and a computed `registrationState` (`open`, `not_started`, `closed`, `sold_out`).
2. `services/registrationService.js` with `registerParticipant()`:
   - Run all rules from Section 8 (rule 4).
   - Build a dynamic Zod schema from the form fields and validate `data` (rule 7).
   - Reserve seats atomically (rule 5), generate registration ID (rule 8), save the registration, roll back counters on failure.
   - Duplicate email for the same event returns a friendly 409.
3. `POST /public/events/:slug/register` with a rate limit.
4. `GET /public/registrations/:registrationId` for the confirmation page.
5. **Email (Nodemailer):** `config/mailer.js`, `templates/confirmation.html`, `emailService.sendConfirmation()`. Include event name, date/time, venue, ticket category, registration ID. Handle failures without breaking registration.
6. **Participant management:**
   - `GET /events/:id/participants` with search (name/email/phone, case-insensitive, escape regex input), filter by ticket category and date range, pagination.
   - `GET /events/:id/participants/:regId` full details.
   - `GET /events/:id/participants/export`: CSV with registration ID, ticket, date, plus one column per form field label. Set correct download headers and escape CSV injection characters (`=`, `+`, `-`, `@`).
7. `GET /events/:id/stats`: total registrations, per ticket category counts, seats remaining (overall and per category). Bonus: registrations per day.
8. Test concurrency: fire several simultaneous registrations for the last seat; only one must succeed.

### Acceptance checklist
- [ ] Draft/unpublished event is not visible publicly
- [ ] Registration saves every submitted field and the chosen ticket
- [ ] Validation errors return per-field messages
- [ ] Sold out, not started and ended states block registration
- [ ] Confirmation email arrives (Mailtrap or Gmail)
- [ ] Search, filter and CSV export work
- [ ] Last-seat race test passes

**Commit:** `step-06-registration-email-participants-api: public api, registration, nodemailer, participants, csv`

> **Backend complete here.** Export a Postman collection into `/docs` and note it in `ai.txt`.

---

## STEP 7: `step-07-frontend-foundation-auth-dashboard`
**Area:** Frontend | **Goal:** Working client app with auth and organization dashboard.

### Tasks
1. Create `client/` with Vite + React. Install `tailwindcss`, `react-router-dom`, `axios`, `react-hook-form`, `zod`, `@hookform/resolvers`, `react-hot-toast`, `lucide-react, contextapi `.
2. Configure Tailwind, base theme, and a reusable UI kit: `Button`, `Input`, `Textarea`, `Select`, `Card`, `Modal`, `Badge`, `Spinner`, `EmptyState`, `ErrorMessage`, `ConfirmDialog`.
3. `api/axios.js` with base URL, token interceptor, and auto-logout on 401.
4. `AuthContext` (login, register, logout, persist session) and `ProtectedRoute`.
5. Pages: **Register** (with logo upload + preview), **Login**. Client-side validation mirrors the server.
6. Layout: responsive sidebar/topbar, mobile menu.
7. **Dashboard page:** stat cards (total events, active events, total registrations), upcoming and past events lists, recent registrations table, **"Create Event"** quick action. Loading skeletons, empty states, error states.
8. **My Events** list page with status badges and search.

### Acceptance checklist
- [ ] Register, login, logout work and persist on refresh
- [ ] Unauthenticated users are redirected to login
- [ ] Dashboard shows real backend data
- [ ] Responsive on mobile, tablet, desktop
- [ ] Spinner, empty and error states exist

**Commit:** `step-07-frontend-foundation-auth-dashboard: vite, tailwind, auth pages, dashboard`

---

## STEP 8: `step-08-event-wizard-and-builders-ui`
**Area:** Frontend | **Goal:** Step-by-step event creation and all builders.

### Tasks
1. **Event creation wizard** (progress bar, back/next, save as draft): 
   1. Basic details, 2. Media (banner + logo with preview), 3. Landing page, 4. Registration form, 5. Tickets and dates, 6. Review and publish.
2. **Landing page builder**
   - Edit hero heading/subheading, description, highlights (add/remove).
   - Section manager: add, remove, enable/disable, **move up / move down** buttons (bonus: drag-and-drop with `@dnd-kit`).
   - Section editors for About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact (repeatable rows with add/remove; image upload for speakers and sponsors).
   - Appearance panel: template picker, primary/secondary/background/text colors, font family, button style.
   - **Live preview** pane and a full-page **Preview** button (opens before publishing).
3. **Landing page templates** in `client/src/templates/`: build `ClassicTemplate` first (all sections supported); add `ModernTemplate` and `MinimalTemplate` as bonus. Templates read the theme via CSS variables.
4. **Form builder UI**
   - Preset field picker (full name, college, branch, year, company, designation, age, gender, address, etc.) plus "Add custom field".
   - For each field: label, type (9 types), required toggle, placeholder, options editor (for dropdown/radio/checkbox), validation rules, remove, reorder.
   - Live form preview using the same `DynamicForm` component as the public page.
5. **Ticket categories UI:** add/edit/delete categories (name, description, quantity), max registrations, registration start/end date pickers, seats summary.
6. **Event actions menu** on event page: edit details, edit page, edit tickets, publish/unpublish, close registrations, cancel, delete (with confirm dialog), and copy public link.

### Acceptance checklist
- [ ] A user can build a complete event without touching code
- [ ] Reordering sections changes the preview and persists after reload
- [ ] All 9 field types can be added with options and mandatory toggle
- [ ] Publish blocked with a clear message when requirements are missing
- [ ] Wizard works on mobile

**Commit:** `step-08-event-wizard-and-builders-ui: wizard, landing builder, form builder, tickets ui`

---

## STEP 9: `step-09-public-page-and-participants-ui`
**Area:** Frontend | **Goal:** Visitor experience and event management dashboard.

### Tasks
1. **Public route** `/event/:slug` (no login): renders the chosen template with theme and sections, banner, event details, ticket categories with **remaining seats**, and the registration state badge.
2. **`DynamicForm` component:** renders all 9 field types from the form definition; client validation (required, email, phone, number range, length); ticket category selector; field-level errors from server; submit loading state; disable and show message when closed or sold out.
3. **Confirmation page** `/registration/:registrationId`: success message, registration ID, event info, ticket category, "check your email" note. (Bonus: download QR ticket.)
4. **404 / not available** page for unpublished or missing events.
5. **Event management page** `/dashboard/events/:id`:
   - Stats cards: total registrations, per ticket category, seats remaining. (Bonus: registrations-over-time chart with Recharts.)
   - Participants table with pagination, **search** (name/email/phone, debounced), **filters** (ticket category, date range), participant **detail drawer/modal** with all submitted fields.
   - **Export CSV** button.
   - Event action buttons (publish, unpublish, close, edit, cancel, delete).
6. SEO basics for the public page: `<title>` and meta description from the event.

### Acceptance checklist
- [ ] Public page opens without login on mobile and desktop
- [ ] Visitor can fill the form, pick a ticket and register
- [ ] Remaining seats update after registration
- [ ] Registration closes automatically at seat limit or end date
- [ ] Participants search, filter, view details, export CSV
- [ ] Full flow works end to end

**Commit:** `step-09-public-page-and-participants-ui: public page, dynamic form, confirmation, participants`

---

## STEP 10: `step-10-bonus-polish-deploy-docs`
**Area:** Final | **Goal:** Bonus points, quality, deployment and submission.

### Tasks
1. **Bonus (do in this order, stop when time ends):**
   1. QR code ticket (`qrcode`) shown on confirmation and attached or linked in email.
   2. Registrations-over-time chart.
   3. Drag-and-drop section ordering.
   4. Extra templates (2+).
   5. Admin panel: admin login, list orgs and events, platform totals, activate/deactivate org, take down event.
   6. File-upload form field type; custom validation rules; multiple event images and promo video link.
   7. A few tests (Jest + Supertest for auth, ownership, registration capacity).
2. **Security review:** passwords hashed, JWT secret strong, ownership on every org route, input validation, sanitized text, rate limits, `helmet`, CORS restricted, no secrets in repo (`git log` check), `.env.example` complete.
3. **UI/UX review:** loading, empty and error states on every screen; mobile check; consistent spacing and colors.
4. **Deployment:** backend on Render/Railway, frontend on Vercel/Netlify, MongoDB Atlas, set env vars, configure CORS with the live client URL, add SPA rewrite for React Router.
5. **README.md** must include:
   - Project overview, tech stack and reasons (including why MongoDB)
   - Local setup steps and `.env.example` explanation
   - Database schema / ER diagram
   - Test credentials (org account, and admin if built)
   - Features completed, features skipped, known issues
   - Assumptions (one registration per email per event, Bearer JWT, etc.)
   - Live links and API overview
6. **Demo video (3 to 5 min):** org sign-up, create event, build landing page, build form, set ticket categories, publish, register as a visitor, view participants and export.
7. Final cleanup: remove unused code and console logs, ensure `ai.txt` has the complete log, tidy Git history.

### Acceptance checklist
- [ ] All Core modules (1 to 9) work end to end
- [ ] Live deployment works
- [ ] README is complete and setup works from scratch
- [ ] Demo video recorded
- [ ] No secrets in repo

**Commit:** `step-10-bonus-polish-deploy-docs: bonus features, security review, deployment, readme`

---

## 10. Scoring Cheat Sheet (what reviewers check)

| Area | Weight | Where it is handled |
|---|---|---|
| Core functionality (Modules 1 to 9) | 40 | Steps 3 to 9 |
| Landing page and form builder | 20 | Steps 5, 8, 9 |
| Security and data handling | 10 | Steps 3, 4, 6, 10 |
| Code quality | 10 | All steps (structure, naming, reusable components) |
| Database design | 10 | Step 2 |
| UI/UX | 5 | Steps 7 to 10 |
| Documentation and Git | 5 | Step 10 + a commit per step |
| Bonus (+10) | | Step 10 |

## 11. Interview Preparation Note

The interviewer will ask you to explain and change your code live. After each step, ask the AI: "Explain what you built in this step in simple words and list the key files." Save the answer in `ai.txt`.

---

*End of PRD. Start with Step 1 and remember: create `ai.txt` first.*
