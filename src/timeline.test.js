// Regression tests for two confirmed defects.
// Helpers barRange and endOfDay will live in src/timeline.js (not yet created).
// These tests are EXPECTED TO FAIL until timeline.js is implemented.
import { describe, test, expect } from 'vitest';
import { barRange, endOfDay, TIMELINE_START, TIMELINE_END } from './timeline.js';
import { canBook } from './booking.js';

// Defect 1 — Timeline rendering: the page clamps --to to 960 (16:00), so a
// 17:00–18:00 request (1020–1080) gets --from=1020, --to=960 — an inverted
// (negative-width) bar that is not drawn. barRange must return the actual
// times so the bar renders fully inside the timeline.
describe('Timeline rendering (defect: bar beyond 16:00)', () => {
  test('TL1: 17:00–18:00 (1020–1080) is drawn fully inside the timeline', () => {
    const r = barRange(1020, 1080);
    expect(r.from).toBeLessThanOrEqual(r.to);
    expect(r.from).toBe(1020);
    expect(r.to).toBe(1080);
    expect(r.from).toBeGreaterThanOrEqual(TIMELINE_START);
    expect(r.to).toBeLessThanOrEqual(TIMELINE_END);
    expect(TIMELINE_END).toBeGreaterThanOrEqual(1440);
  });
});

// Defect 2 — End-of-day conversion: toMinutes("00:00") returns 0, so a
// 23:00–00:00 request becomes start=1380, end=0, which canBook rejects as
// start >= end. endOfDay must convert 0 to 1440 when it follows a positive
// start, while leaving 00:00–00:00 as 0 so it stays rejected.
describe('End-of-day conversion (defect: 00:00 end after a start)', () => {
  test('TL2: endOfDay(0, 1380) returns 1440 (midnight)', () => {
    expect(endOfDay(0, 1380)).toBe(1440);
  });

  test('TL3: endOfDay(0, 0) returns 0 (same-time stays rejected)', () => {
    expect(endOfDay(0, 0)).toBe(0);
  });

  test('TL4: 23:00–00:00 is bookable via canBook with endOfDay', () => {
    const start = 1380;
    const end = endOfDay(0, start);
    expect(canBook({ start, end, now: 540, blocked: false, bookings: [] })).toBe(true);
  });

  test('TL5: 00:00–00:00 stays rejected via canBook with endOfDay', () => {
    const start = 0;
    const end = endOfDay(0, start);
    expect(canBook({ start, end, now: 540, blocked: false, bookings: [] })).toBe(false);
  });
});
