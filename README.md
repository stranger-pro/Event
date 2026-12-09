# Event Management & Registration Platform (MERN)

An event management and registration platform where organizations can sign up, create events, build custom landing pages and registration forms, manage free ticket categories with seat limits, and export participant lists.

## Current Progress
- Step 1 (`step-01-project-foundation`) complete — ready for local verification.

## Assumptions
- Backend uses simple CommonJS (`require` / `module.exports`) in a clean fresher-friendly structure (`server/index.js` + `server/src/...`).
- Environment variables are loaded with `require("dotenv").config()` and read via `process.env.*`.
- One registration per email per event.
- Registration end date must be on or before the event date.
