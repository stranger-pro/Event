# EventCraft: Event Management & Registration Platform

A full-stack MERN application where organizations sign up, create events, build a no-code public landing page for each event, design a custom registration form, define free ticket categories with seat limits, publish a shareable link, and manage and export participants from a dashboard.


---

## Quick Links

| Item | Link |
|---|---|
| Live frontend | https://event-bice-mu.vercel.app/ |
| Live backend API | https://event-o6sh.onrender.com |
| Postman collection | [docs/postman_collection.json](docs/postman_collection.json) |

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack and Reasons](#tech-stack-and-reasons)
3. [Deployment Notes](#deployment-notes)
4. [Features Completed](#features-completed)
5. [Features Skipped and Known Issues](#features-skipped-and-known-issues)
6. [Assumptions](#assumptions)
7. [Local Setup](#local-setup)
8. [Environment Variables](#environment-variables)
9. [Database Schema](#database-schema)
10. [API Overview](#api-overview)
11. [Security Measures](#security-measures)
12. [Deployment Notes](#deployment-notes)

---

## Project Overview

EventCraft has three kinds of users:

- **Organization (organizer):** signs up, builds events and landing pages, and manages only its own events and registrations.
- **Participant (visitor):** browses published events, opens an event page, and registers for a ticket category.
- **Admin (bonus):** platform owner who can view everything, deactivate organizations and take down events.

All registrations are free, so there is no payment gateway. Ticket categories (for example General, Student Pass, VIP) control who registers and how many seats are available.

---

## Tech Stack and Reasons

| Layer | Choice | Why |
|---|---|---|
| Frontend | React (Vite), Tailwind CSS, React Router, Axios | Fast SPA builds, utility-first responsive UI, clean client routing, one central place for the Bearer token and 401 handling |
| Form validation | Zod with `react-hook-form` and `@hookform/resolvers` | Same validation style on client and server, and it allows building a schema at runtime from the custom form fields |
| Backend | Node.js, Express.js (CommonJS) | Simple, readable REST architecture with clean middleware separation |
| Database | MongoDB with Mongoose | Landing pages (ordered, nested sections), dynamic form fields and mixed participant answers fit documents naturally, without rigid migrations |
| File upload | Multer (memory storage) and Cloudinary | Files stay in memory buffers and stream straight to Cloudinary, so it works on stateless free hosting with no local disk |
| Email | Nodemailer (Gmail or Mailtrap SMTP) | Sends HTML confirmation emails with an inline QR ticket attachment |
| Auth and security | JWT, `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Hashed passwords, stateless Bearer auth, security headers, origin-restricted CORS and brute-force protection |
| Extras | `slugify`, `nanoid`, `qrcode`, CSV export | Readable URLs, unique registration IDs, QR tickets and formula-injection-safe CSV |


---

## Features Completed

### Core Modules (1 to 9)

| # | Module | What is built |
|---|---|---|
| 1 | Organization auth | Register with optional logo upload (Cloudinary), login, logout, profile, JWT-protected routes, inactive accounts blocked |
| 2 | Organization dashboard | Stat cards (total events, active published events, total registrations), upcoming and past events, recent registrations, quick "Create Event" action |
| 3 | Event creation | Create draft events with banner and logo, unique readable slug, auto-created default landing page and form, search, filter and pagination, edit, publish, unpublish, close registrations, cancel and cascade delete |
| 4 | Landing page builder | Hero heading and subheading, highlights, add, remove, enable, disable and reorder sections, editors for all 7 section types (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), speaker and sponsor image uploads, template and theme controls, live preview and full-page preview, HTML and script stripping to prevent XSS |
| 5 | Dynamic form builder | One-click preset fields plus custom fields, 9 field types (`text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), custom options, mandatory or optional toggle, validation rules (`min`/`max`, `minLength`/`maxLength`), email field is mandatory and cannot be removed, live preview using the same `DynamicForm` component as the public page |
| 6 | Ticket categories and capacity | Multiple free ticket categories with quantities, remaining seats, event-level `maxRegistrations`, registration start and end dates, guards that block deleting or reducing a category below its registrations |
| 7 | Publishing and public link | Public URL `/event/:slug`, anyone can view the full landing page without logging in, publish rules enforced (name, date, at least one ticket category, and a form) |
| 8 | Participant registration | Dynamic server-side validation from the event's form definition, atomic seat reservation with counter rollback, unique registration ID (`PREFIX-XXXXXX`), stored ticket category, duplicate email protection (`409`), confirmation page `/registration/:registrationId`, confirmation email |
| 9 | Event management dashboard | Per-event stats (total, per category, seats remaining), participant table with debounced search (name, email, phone), ticket and date filters, pagination, full-submission detail modal, CSV export |

Also included: a public home page (`/`) with a header (logo, Login and Sign Up, or Dashboard) and searchable cards of published events, plus SEO `<title>` and meta description on event pages.

### Bonus Features

- **QR code tickets:** generated with `qrcode`, shown (not work currently use download button it will generate QR) on the confirmation page with a download button, and attached to the confirmation email.
- **Registrations-over-time chart:** daily registrations in the event's Participants and Stats tab.
- **Multiple landing page templates:** `ClassicTemplate`, `ModernTemplate` and `MinimalTemplate`, driven by CSS theme variables.
- **Admin panel:** `/admin/login` and `/admin` dashboard with platform totals, organization activate and deactivate, and event takedown and restore.

---

## Features Skipped and Known Issues

### Skipped

- **Drag-and-drop reordering (`@dnd-kit`):** replaced with accessible **Move Up / Move Down** buttons for sections and fields.
- **Binary file-upload form field (`file`):** supported as a file **link** input only. Visitors cannot upload arbitrary files to Cloudinary from the public form.

### Known Issues and Limitations

- **Registration requires login.** Visitors can view an event page without logging in, but submitting the registration form requires a participant account. After login or sign-up the user is redirected back to `/event/:slug`. (See Assumption 6.)
- **Token in `localStorage`.** The JWT is stored in `localStorage` and sent as a Bearer token. This is simple and works across separately hosted frontend and backend, but httpOnly cookies would be more resistant to XSS.
- **Free-tier hosting cold starts.** The first request after inactivity on a free Render or Railway plan can take a while.
- **Email limits.** Gmail SMTP has daily sending limits. Mailtrap is a sandbox and does not deliver to real inboxes.

---

## Assumptions

1. **One registration per email per event.** Enforced with a unique compound index `{ event, email }`.
2. **Bearer JWT auth.** Stored in `localStorage` and attached by an Axios request interceptor. A `401` response triggers automatic logout.
3. **Registration end date** must be on or before the event date (compared against the end of the event's calendar day).
4. **Ticket capacity.** The sum of category quantities cannot exceed `event.maxRegistrations` when it is set.
5. **Admin bootstrap.** If `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `server/.env`, the server ensures an active `admin` account exists on startup.
6. **Participant login before registering.** The assignment allows registering without an account. This project gates the final submit behind login so every registration is tied to an account.
7. **Email delivery is best effort.** If sending fails, the registration still succeeds and `emailSent` is saved as `false`.

---

## Local Setup

### Prerequisites

- Node.js v18 or higher (tested on v24.16.0)
- MongoDB (local `mongod` or a MongoDB Atlas URI)
- A Cloudinary account (image uploads)
- Gmail App Password or Mailtrap SMTP credentials (confirmation emails)

### 1. Clone

```bash
git clone https://github.com/stranger-pro/Event.git
```

### 2. Environment files

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in the values (see [Environment Variables](#environment-variables)).

### 3. Run the backend

```bash
cd server
npm install
npm run dev      # Express + MongoDB on http://localhost:5000
```

Check `http://localhost:5000/api/health`.

### 4. Run the frontend (new terminal)

```bash
cd client
npm install
npm run dev      # Vite on http://localhost:5173
```

### 5. Production build (frontend)

```bash
cd client
npm run build
```

---

## Environment Variables

### `server/.env.example`

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="EventCraft <no-reply@example.com>"

ADMIN_EMAIL=
ADMIN_PASSWORD=
```

| Variable | Purpose |
|---|---|
| `PORT`, `NODE_ENV` | Server port (`5000`) and mode |
| `CLIENT_URL` | Allowed frontend origin for CORS |
| `MONGO_URI` | MongoDB connection string (required) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Secret and expiry for signing JWTs (required) |
| `CLOUDINARY_*` | Credentials for logos, banners, speaker and sponsor images |
| `SMTP_*`, `EMAIL_FROM` | Nodemailer SMTP settings |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account created automatically at startup |

### `client/.env.example`

```env
VITE_API_URL=http://localhost:5000/api
```

> Never commit `.env` files. Only the `.env.example` files are tracked in Git.

---

## Database Schema

Six MongoDB collections (Mongoose models):

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : "organizes"
    EVENT ||--|| LANDING_PAGE : "has one"
    EVENT ||--|| REGISTRATION_FORM : "has one"
    EVENT ||--o{ TICKET_CATEGORY : "offers"
    EVENT ||--o{ REGISTRATION : "receives"
    TICKET_CATEGORY ||--o{ REGISTRATION : "assigned to"

    ORGANIZATION {
        ObjectId _id PK
        String name
        String email UK
        String phone
        String password
        String logoUrl
        String logoPublicId
        String description
        String role
        Boolean isActive
    }

    EVENT {
        ObjectId _id PK
        ObjectId organization FK
        String name
        String description
        String category
        Date date
        String startTime
        String endTime
        String mode
        String venue
        String slug UK
        String status
        Date registrationStart
        Date registrationEnd
        Number maxRegistrations
        Number registrationCount
        Boolean isTakenDown
    }

    LANDING_PAGE {
        ObjectId _id PK
        ObjectId event FK,UK
        String template
        Object theme
        String heroHeading
        String heroSubheading
        Array highlights
        Array sections
    }

    REGISTRATION_FORM {
        ObjectId _id PK
        ObjectId event FK,UK
        Array fields
    }

    TICKET_CATEGORY {
        ObjectId _id PK
        ObjectId event FK
        String name
        String description
        Number quantity
        Number registeredCount
        Number order
    }

    REGISTRATION {
        ObjectId _id PK
        ObjectId event FK
        ObjectId ticketCategory FK
        String registrationId UK
        Mixed data
        String name
        String email
        String phone
        String status
        Boolean emailSent
    }
```

**Design notes**

- `LandingPage.sections` is an ordered array. Reordering means saving the array in its new order.
- `RegistrationForm.fields` stores each field's `key`, `label`, `type`, `required`, `options` and validation rules. Participant answers are saved in `Registration.data`, keyed by the field `key`.
- `name`, `email` and `phone` are also stored as top-level fields on `Registration` for fast search, filtering and CSV export.
- Key indexes: unique `Organization.email`, unique `Event.slug`, unique `Registration.registrationId`, and unique `{ event, email }` on registrations.
- Seat counts live in `TicketCategory.registeredCount` and `Event.registrationCount`, updated atomically.

---

## API Overview

Base path: `/api`. Full collection: [docs/postman_collection.json](docs/postman_collection.json).

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PUT /auth/profile` |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/events`, `GET /dashboard/recent-registrations` |
| Events | `POST /events`, `GET /events`, `GET /events/:id`, `PUT /events/:id`, `DELETE /events/:id`, `PATCH /events/:id/publish`, `/unpublish`, `/close-registrations`, `/cancel` |
| Builders and tickets | `GET/PUT /events/:id/landing-page`, `POST /events/:id/landing-page/upload`, `GET/PUT /events/:id/form`, `GET/POST /events/:id/tickets`, `PUT/DELETE /events/:id/tickets/:ticketId`, `PUT /events/:id/registration-settings` |
| Participants and stats | `GET /events/:id/stats`, `GET /events/:id/participants`, `GET /events/:id/participants/:regId`, `GET /events/:id/participants/export` |
| Public | `GET /public/events`, `GET /public/events/:slug`, `POST /public/events/:slug/register` (auth required), `GET /public/registrations/:registrationId`, `GET /public/registrations/:registrationId/ticket` |
| Admin | `POST /admin/login`, `GET /admin/stats`, `GET /admin/organizations`, `PATCH /admin/organizations/:id/status`, `GET /admin/events`, `PATCH /admin/events/:id/takedown` |

Responses use `{ success, data, message }` for success and `{ success: false, message, errors }` for errors.

---

## Security Measures

- Passwords hashed with `bcryptjs`; never returned by the API.
- JWT-protected routes; inactive organizations are blocked.
- **Server-side ownership checks:** every organization route loads events by `{ _id, organization: currentOrg }`, so one organization can never read or change another's data.
- Zod validation on the server for every input, including a schema generated at runtime from each event's form fields.
- HTML and script stripping on landing page text to prevent XSS.
- Upload limits: file type and size checked in Multer.
- `helmet` security headers, CORS restricted to `CLIENT_URL`, and rate limiting (stricter on auth and registration).
- Atomic seat reservation, so concurrent registrations cannot oversell the last seat.
- CSV export escapes formula-injection characters (`=`, `+`, `-`, `@`).
- Secrets live only in `.env`; `.env.example` contains no real values.

---

## Deployment Notes

**Backend (Render)**
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Set all `server/.env` variables and set `CLIENT_URL` to the deployed frontend URL.

**Frontend (Vercel)**
- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to `https://<your-backend>/api`.
- SPA routing rewrites are included in `client/vercel.json` and `client/public/_redirects`.

**Database:** MongoDB Atlas (allow the hosting provider's IPs in Network Access).



---

**Author:** Aditya Singh
