# AGENTS.md – Smart Campus room availability checker

## Project
Smart Campus room availability checker; one room (Room 404), fictional data, fixed current time 09:00.
Vite + vanilla JavaScript; Vitest for tests. Continues the repaired Practice #08 version.

## Structure
- `src/availability.js` – pure rule constants (`MAX_DURATION`, `DAY_END`) and `violation`; no UI text
- `src/booking.js` – public API: `canBook`, `availabilityLabel`, `explainBooking`, `toMinutes`; re-exports constants
- `src/main.js` – page logic: fixture data (NOW, BOOKINGS), form handling, result messages
- `index.html`, `src/style.css` – page and styles
- `src/booking.test.js` – 38 tests (Practice #07–#09)
- `src/refactor-safety.test.js` + `src/legacy/booking.p8.js` – frozen Practice #08 copy, compares decisions; do not edit

## Acceptance criteria (must be preserved)
- AC1 Reject start >= end and requests that start at or before the current time.
- AC2 Reject durations longer than 120 minutes (exactly 120 is allowed).
- AC3 Reject a blocked room.
- AC4 Reject overlaps; allow bookings that only touch at endpoints.
- AC5 Never mutate booking data (fixtures stay frozen and unchanged).
- AC6 Keep clear validation and result feedback on desktop and mobile.

## Constraints
Preserve AC1–AC6; no backend, login, database or booking creation.
No secrets or credentials in code or config; no external deployments.
Do not add new features or new dependencies.

## Forbidden actions
- Do not publish or deploy: no Publish button, no external hosting.
- Do not push to GitHub.
- Do not add or upgrade dependencies.
- Do not edit `src/legacy/booking.p8.js` or `src/refactor-safety.test.js`.
- Do not weaken or delete test assertions.

## Engineering rules
Prefer pure functions and minimal changes; use at most 2 justified patterns.
Do not mutate booking fixtures; keep responsive UI feedback.
Do not weaken or delete existing test assertions.

## Commands
- Install: `npm install`
- Run page: `npm run dev`
- Build: `npm run build`
- Tests: `npx vitest run`

## Review gate
Show the plan and diff before editing; wait for explicit human approval before applying changes.
Report the exact `npx vitest run` and `npm run build` output before proposing acceptance.

## Verification
Run `npx vitest run` and `npm run build` before proposing acceptance; both must pass.
Add focused regression tests for any changed rule.
Report changed files, rationale and test evidence (exact command, pass/fail counts).
