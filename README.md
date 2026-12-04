# Smart Campus – Room Availability Checker

Course project for *AI-Driven Software Engineering* (KBTU), continued across Practices #06–#13.
All rooms, bookings and times are **fictional**. The checker only reads bookings; it never creates or changes them.

## Requirements
- Node.js 22 (tested with 22.23.5) and npm
- No accounts, API keys or databases are needed for the default setup

## Setup
```bash
npm install
```

## Run
```bash
npm run dev          # http://localhost:5173/          – Room 404 checker (Practices #06–#11)
                     # http://localhost:5173/p12.html – Room 204 contract checker (Practices #12–#13)
npm run build        # static build into dist/
npm run preview      # serve the build
```

## Test
```bash
npx vitest run       # all unit tests (same as: npm test)
```
Tests do not depend on the real clock: every check receives a fixed `now`.

## Acceptance criteria (shared)
| ID | Rule |
|---|---|
| AC1 | Start time is in the future. |
| AC2 | Duration is > 0 and ≤ 120 minutes (exactly 120 is allowed). |
| AC3 | Overlapping bookings are unavailable; intervals that only touch at an endpoint are allowed. |
| AC4 | A blocked room is unavailable. |
| AC5 | The result is clear and bookings remain unchanged. |
| AC6 | Invalid inputs show understandable feedback. |

## Layout
| Path | Purpose |
|---|---|
| `src/p12/` | Room 204 checker: `validate.js` (input rules), `availability.js` (decision), `check.js` (contract + messages), `ui.js` (DOM only) |
| `src/booking.js`, `src/availability.js` | Room 404 checker and shared rule constants (`MAX_DURATION = 120`) |
| `src/explain/`, `server/` | Practice #11 "Explain availability" (mock LLM adapter by default) |
| `lowcode/appsmith/` | Practice #12 low-code version of the checker logic |
| `evidence/` | Test output, screenshots and logs from each practice |

## Optional: real LLM for "Explain availability"
Off by default. Put keys only in a local `.env` (git-ignored), never in code:
`LLM_MODE=anthropic ANTHROPIC_API_KEY=... npm run dev`

## Workflow (Practice #13)
Issue → branch (`fix/...`, `test/...`) → commits referencing the issue → pull request into `main`
→ human review → tests pass → merge. Nobody pushes directly to `main`, and no one approves their own PR.
