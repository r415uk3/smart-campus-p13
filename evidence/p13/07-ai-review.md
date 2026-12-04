## Simulated AI-agent review (Task 07), read-only

**Reviewer:** Claude Opus 5.5 (Anthropic), `claude-opus-5-5`, used as an AI assistant. Read-only mode: it read the PR #3 diff (`afbf3e0..e740fae`) and ran probes. It made **no edits, gave no approval and did no merge**.
**Perspectives:** security · performance · tests. Each claim was checked independently, with a probe script (`evidence/p13/07-ai-review-probes.txt`), a test run or a code search.
**Classification:** *confirmed* = reproduced; *unverified* = can't be checked from here; *unsupported* = checked, and the evidence contradicts it.

| ID | Perspective | Claim | Evidence (file:line / probe) | Severity | Classification |
|---|---|---|---|---|---|
| SEC-1 | Security | The new message echoes user input, so it could allow HTML/script injection | Message uses `Number(raw)`, not the raw string (`validate.js:32,35`); UI writes with `textContent` only (`ui.js:2,41`). Probe: `121<script>…` and `<img onerror>` give the generic message, no markup | – | **Unsupported** |
| SEC-2 | Security | No secrets, config, permission or dependency changes | Diff touches 4 source/test files + evidence. `package.json` unchanged; secret grep is clean | Info | **Confirmed** |
| SEC-3 | Security | Extreme inputs give odd text: `1e21` → "1e+21 minutes…", `9007199254740993` → "9007199254740992 minutes…" | Probe rows 4 and 11. Cosmetic only: decision is still `INVALID_DURATION`, and the browser number field limits typing | Low | **Confirmed** (not blocking) |
| PERF-1 | Performance | The extra validation branch slows checks | One O(1) comparison. Probe: 100 000 checks of "121" took 23 ms (~0.2 µs each) | – | **Unsupported** (no measurable cost) |
| PERF-2 | Performance | The message template should be cached or memoized | Built only on invalid input, cost measured above. Caching would add complexity for no gain | – | **Unsupported** |
| TEST-1 | Tests | R3/R4 really guard #1 | They fail against baseline `check.js` (`evidence/p13/04-regression-against-old-code.txt`) and pass on the branch | Info | **Confirmed** |
| TEST-2 | Tests | Browser rendering of the new message isn't covered by anything committed. The Playwright check lived outside the repo | `git ls-files` had no p13 browser script | Low | **Confirmed**: fixed in follow-up commit (adds `evidence/p13/e2e_p13.py`) |
| TEST-3 | Tests / maintainability | Generic message still hard-codes "120" while the new one uses `limit`. If `MAX_DURATION` changes, the two disagree | `check.js:14`, `Checker.js:19` | Low | **Confirmed** (pre-existing text; follow-up) |
| TEST-4 | Tests | Hex strings pass validation: `"0x3c"` → 60 → `OK` | Probe row 7; `Number("0x3c") === 60` at `validate.js:32`. Same on baseline, so not caused by this PR | Low | **Confirmed, pre-existing**: out of scope (issue says don't change decisions). Proposed as a new issue |
| TEST-5 | Tests | The deployed Appsmith app still shows the old message | Repo copy is synced (probe: "appsmith same msg: true" for all rows). The live Appsmith app can't be read from here | Medium | **Unverified**: author must update the JS Object in Appsmith or record the drift |
| TEST-6 | Tests | R8 "11:30 + 90 min" overlaps B-2 and the test is wrong | 11:30–13:00 ends exactly when B-2 starts (13:00). Half-open intervals allow it (`p12/availability.js`); R8 passes, consistent with T7 | – | **Unsupported** |
| TEST-7 | Tests | Room 404 page (`booking.js:32`) still says "Bookings can be at most 2 hours long." | Confirmed by code search | Info | **Confirmed**, out of scope (#1 targets the Room 204 checker) |

**Summary:** 12 claims: 7 confirmed (1 fixed in a follow-up commit, 2 out of scope or pre-existing), 1 unverified, 4 unsupported. No blocking security or performance problem. **Recommendation to the human reviewer:** acceptable once TEST-5 is handled or documented. *This is advice only. The merge decision belongs to the human reviewer.*
