# EventCraft — Event Management & Registration Platform (MERN)

A full-stack MERN platform where organizations sign up, create events, design no-code public landing pages, build custom dynamic registration forms, manage free ticket categories with seat capacities, publish shareable event URLs, and track/export participant registrations.

---

## Tech Stack & Why

| Layer | Choice | Why |
|---|---|---|
| Frontend | React (Vite) + Tailwind CSS + React Router + Axios | Fast SPA builds, utility-first responsive UI, clean client routing, centralized Bearer token & 401 handling |
| Validation | Zod (`react-hook-form` + `@hookform/resolvers` on client) | Shared validation logic across client & server, plus dynamic runtime schema generation for custom forms |
| Backend | Node.js + Express.js (CommonJS) | Simple, readable REST API architecture with clean middleware separation |
| Database | MongoDB + Mongoose ODM | Event landing pages (ordered nested sections), dynamic form fields, and mixed participant answers fit document schemas naturally without rigid migrations |
| File Upload | Multer (memory storage) + Cloudinary | Files stay in memory buffers and stream directly to Cloudinary — works cleanly on stateless/free hosting without local disk storage |
| Email | Nodemailer (Gmail / Mailtrap SMTP) | Sends HTML confirmation emails with inline QR code ticket attachments |
| Auth & Security | JWT + `bcryptjs` + `helmet` + `cors` + `express-rate-limit` | Hashed passwords, stateless Bearer auth, security headers, origin-restricted CORS, and brute-force protection |
| Extras | `slugify`, `nanoid`, `qrcode`, CSV export | Readable slugs/IDs, QR tickets, formula-injection-safe CSV exports |

---

## Features Completed

### Core Modules (1–9)
- **Organization Auth:** Register (with optional Cloudinary logo upload), Login, Profile, Logout, JWT protection, inactive account blocking.
- **Organization Dashboard:** Live stat cards (total events, active published events, total registrations), upcoming & past event lists, recent registrations table.
- **Event Management:** Create draft events (banner/logo upload, unique slug, auto-created default landing page & form), search/filter/paginate own events, edit, publish (enforcing name, date, ≥1 ticket tier, and form), unpublish, close registrations, cancel, and cascade delete.
- **Landing Page Builder:** Hero heading/subheading, highlights, add/remove/enable/disable/reorder sections, editors for all 7 section types (`about`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`), speaker/sponsor image uploads, theme/template appearance controls, live preview & full-page preview, XSS HTML/script stripping.
- **Dynamic Form Builder:** One-click preset field library + custom fields across all 9 core types (`text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), options & validation rules (`min`/`max`, `minLength`/`maxLength`), mandatory non-removable `email` field, and live `DynamicForm` preview.
- **Ticket Categories & Limits:** Free ticket tiers with quantities, remaining seats virtual, delete/reduce guards when registrations exist, registration start/end dates, and `maxRegistrations`.
- **Public Event Directory, Event Page & Registration:** Application landing page (`/`) with header (logo, Login/Sign Up or Dashboard) and searchable published event cards; unauthenticated `/event/:slug` viewing; login-gated registration (`POST /public/events/:slug/register` protected by JWT, redirecting back to `/event/:slug` after login/signup); registration state computation (`open`, `not_started`, `closed`, `sold_out`), dynamic server Zod validation, atomic `$expr` seat reservation with counter rollback, unique registration ID (`PREFIX-XXXXXX`), duplicate email protection (`409`), confirmation page `/registration/:registrationId`, and SEO `<title>` / meta description.
- **Participant Dashboard & Export:** Per-category stats, debounced search, ticket & date filters, pagination, full-submission detail modal, and CSV export with formula-injection escaping (`=`, `+`, `-`, `@`).

### Bonus Features Implemented
- **QR Code Tickets:** Generated via `qrcode` on `GET /api/public/registrations/:registrationId/ticket`, displayed on the confirmation page with download button, and attached (`cid:ticketqr`) in confirmation emails.
- **Registrations-Over-Time Chart:** Visual daily registration breakdown in the event's `Participants & Stats` tab.
- **Multiple Landing Page Templates:** `ClassicTemplate`, `ModernTemplate`, and `MinimalTemplate` driven by CSS theme variables.
- **Admin Panel:** Startup admin bootstrap from `.env`, `/admin/login`, `/admin` dashboard with platform totals, organization activate/deactivate, and event takedown/restore.

### Features Skipped / Known Notes
- **Drag-and-drop reordering (`@dnd-kit`):** Replaced with accessible **Move Up / Move Down** buttons for simpler, dependency-light section and field reordering.
- **Binary file-upload form field (`file`):** Supported in schema/UI as a file link input rather than arbitrary public visitor file uploads to Cloudinary.

---

## Assumptions
1. **One registration per email per event** — enforced via unique compound index `{ event, email }`.
2. **Bearer JWT auth** — stored in `localStorage` on the client and attached via Axios request interceptor; `401` responses trigger auto-logout.
3. **Registration end date** — must be on or before the event date (compared against the end of the event calendar day).
4. **Ticket category capacity sum** — sum of category quantities cannot exceed `event.maxRegistrations` when `maxRegistrations` is configured.
5. **Admin bootstrap** — if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `server/.env`, the server ensures an active `admin` account exists on startup.

---

## Local Setup

### 1. Prerequisites
- Node.js v18+ (tested on v24.16.0)
- MongoDB (local `mongod` or MongoDB Atlas URI)
- Cloudinary account (for image uploads)
- Gmail App Password or Mailtrap SMTP credentials (for confirmation emails)

### 2. Environment Variables
Copy the example files and fill in your credentials:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

**`server/.env.example`:**
- `PORT`, `NODE_ENV`, `CLIENT_URL` — Server port (`5000`), mode, and allowed frontend CORS origin (`http://localhost:5173`).
- `MONGO_URI` — MongoDB connection string (required).
- `JWT_SECRET`, `JWT_EXPIRES_IN` — Secret key for signing JWTs (required).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Cloudinary credentials for logos, banners, speaker/sponsor images.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` — Nodemailer SMTP settings.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Admin account credentials bootstrapped automatically on server startup.

**`client/.env.example`:**
- `VITE_API_URL` — Backend API base URL (`http://localhost:5000/api`).

### 3. Install & Run

```bash
# Backend
cd server
npm install
npm run dev    # starts Express + MongoDB on http://localhost:5000

# Frontend (new terminal)
cd client
npm install
npm run dev    # starts Vite on http://localhost:5173
```

### 4. Production Build

```bash
cd client
npm run build
```

---

## Account Access
- **Organization Account:** Register a new organization directly at `/register`.
- **Admin Account:** Configured via `ADMIN_EMAIL` & `ADMIN_PASSWORD` in `server/.env` (created automatically on server startup) and accessed at `/admin/login`.

---

## Database Schema (ER Diagram)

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

---

## API Overview (Prefix `/api`)

Full Postman collection available at [docs/postman_collection.json](docs/postman_collection.json).

- **Health:** `GET /health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PUT /auth/profile`
- **Dashboard:** `GET /dashboard/stats`, `GET /dashboard/events`, `GET /dashboard/recent-registrations`
- **Events:** `POST /events`, `GET /events`, `GET /events/:id`, `PUT /events/:id`, `DELETE /events/:id`, `PATCH /events/:id/publish`, `/unpublish`, `/close-registrations`, `/cancel`
- **Builders & Tickets:** `GET/PUT /events/:id/landing-page`, `POST /events/:id/landing-page/upload`, `GET/PUT /events/:id/form`, `GET/POST /events/:id/tickets`, `PUT/DELETE /events/:id/tickets/:ticketId`, `PUT /events/:id/registration-settings`
- **Participants & Stats:** `GET /events/:id/stats`, `GET /events/:id/participants`, `GET /events/:id/participants/:regId`, `GET /events/:id/participants/export`
- **Public:** `GET /public/events`, `GET /public/events/:slug`, `POST /public/events/:slug/register` (auth required), `GET /public/registrations/:registrationId`, `GET /public/registrations/:registrationId/ticket`
- **Admin:** `POST /admin/login`, `GET /admin/stats`, `GET /admin/organizations`, `PATCH /admin/organizations/:id/status`, `GET /admin/events`, `PATCH /admin/events/:id/takedown`

---

## Deployment Notes
- **Backend (Render / Railway):** Root directory `server`, build command `npm install`, start command `npm start`. Set all `server/.env` variables and set `CLIENT_URL` to your deployed frontend URL.
- **Frontend (Vercel / Netlify):** Root directory `client`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL` to `https://<your-backend>/api`. SPA routing rewrites are included via `client/vercel.json` and `client/public/_redirects`.
- **Live Links:** *(Add deployed Frontend, Backend, and Demo Video links here after deploying.)*
