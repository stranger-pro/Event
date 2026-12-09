# Event Management & Registration Platform (MERN)

An event management and registration platform where organizations can sign up, create events, build custom landing pages and registration forms, manage free ticket categories with seat limits, and export participant lists.

## Current Progress
- Step 1 (`step-01-project-foundation`) complete.
- Step 2 (`step-02-database-models`) complete.
- Step 3 (`step-03-auth-and-uploads`) complete.
- Step 4 (`step-04-event-and-dashboard-api`) complete.
- Step 5 (`step-05-builder-and-ticket-api`) complete.
- Step 6 (`step-06-registration-email-participants-api`) complete — backend API complete (including `/api/admin` & startup admin bootstrap from `.env`) & Postman collection exported to `/docs`.
- Step 7 (`step-07-frontend-foundation-auth-dashboard`) complete — Vite + React + Tailwind CSS, UI kit, Axios + AuthContext, auth pages, Dashboard, My Events.
- Step 8 (`step-08-event-wizard-and-builders-ui`) complete — 6-step Event Wizard, Landing Page Builder + 3 templates, Form Builder + DynamicForm, Ticket Builder, Event Management actions.
- Step 9 (`step-09-public-page-and-participants-ui`) complete — Public Event Page (`/event/:slug`), Registration Confirmation, 404 page, Stats & Participants Manager + CSV Export.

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

## Assumptions
- Backend uses simple CommonJS (`require` / `module.exports`) in a clean fresher-friendly structure (`server/index.js` + `server/src/...`).
- Environment variables are loaded with `require("dotenv").config()` and read via `process.env.*`.
- One registration per email per event (enforced by unique compound index `{ event, email }`).
- Registration end date must be on or before the event date (compared against the end of the event calendar day so same-day registration cutoffs work cleanly).
- Sum of ticket category quantities for an event cannot exceed `event.maxRegistrations` when `maxRegistrations` is configured.
