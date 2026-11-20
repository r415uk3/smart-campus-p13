// Practice #07 suite – expected results come from AC1–AC5, not from current output.
import { describe, test, expect } from 'vitest';
import { canBook, availabilityLabel, toMinutes, explainBooking } from './booking.js';

// Fresh fixture per test: now = 09:00, one booking 10:00–11:00
const fixture = (over = {}) => ({
  now: 540,
  blocked: false,
  bookings: [{ start: 600, end: 660 }],
  ...over,
});

// Arrange → Act → Assert decision AND unchanged booking data
function check(input, expected) {
  const before = JSON.stringify(input.bookings);
  expect(canBook(input)).toBe(expected);
  expect(JSON.stringify(input.bookings)).toBe(before);
}

describe('Boundary plan (AC1, AC2, AC4)', () => {
  test('T01 AC4: 660–720 touching after is available', () => check(fixture({ start: 660, end: 720 }), true));
  test('T02 AC1: 540–570 starts now is rejected', () => check(fixture({ start: 540, end: 570 }), false));
  test('T03 AC1: 720–720 zero duration is rejected', () => check(fixture({ start: 720, end: 720 }), false));
  test('T04 AC1: 750–720 reversed is rejected', () => check(fixture({ start: 750, end: 720 }), false));
  test('T05 AC1: 1380–1441 past day end is rejected', () => check(fixture({ start: 1380, end: 1441 }), false));
  test('T06 AC2: 720–840 exactly 120 min is allowed', () => check(fixture({ start: 720, end: 840 }), true));
  test('T07 AC2: 720–841 121 min is rejected', () => check(fixture({ start: 720, end: 841 }), false));
});

describe('Overlap and state plan (AC3, AC4)', () => {
  test('T08 AC4: 570–600 touching before is available', () => check(fixture({ start: 570, end: 600 }), true));
  test('T09 AC4: 630–690 partial overlap is rejected', () => check(fixture({ start: 630, end: 690 }), false));
  test('T10 AC4: 570–690 contains booking is rejected', () => check(fixture({ start: 570, end: 690 }), false));
  test('T11 AC4: 615–645 inside booking is rejected', () => check(fixture({ start: 615, end: 645 }), false));
  test('T12 AC4: 600–660 identical interval is rejected', () => check(fixture({ start: 600, end: 660 }), false));
  test('T13 AC3: 660–720 blocked room is rejected', () => check(fixture({ start: 660, end: 720, blocked: true }), false));
  test('T14 AC4: 630–690 with no bookings is available', () => check(fixture({ start: 630, end: 690, bookings: [] }), true));
});

describe('AC5 data preservation and own justified cases', () => {
  test('T15 AC5: repeated checks leave bookings deeply equal and same reference', () => {
    const input = fixture();
    const ref = input.bookings;
    const copy = structuredClone(input.bookings);
    canBook({ ...input, start: 660, end: 720 }); // available
    canBook({ ...input, start: 630, end: 690 }); // overlap
    canBook({ ...input, start: 720, end: 900 }); // too long
    expect(input.bookings).toBe(ref);
    expect(input.bookings).toEqual(copy);
  });
  // Own case 1: the last valid minute of the day (AC1 upper boundary, complements T05)
  test('T16 AC1: 1380–1440 ending exactly at midnight is allowed', () => check(fixture({ start: 1380, end: 1440 }), true));
  // Own case 2: a gap that touches two bookings at both ends (AC4 with several bookings)
  test('T17 AC4: 660–720 between 600–660 and 720–780 is available', () =>
    check(fixture({ start: 660, end: 720, bookings: [{ start: 600, end: 660 }, { start: 720, end: 780 }] }), true));
});

describe('AC5 label and page helper', () => {
  test('T18 AC5: label is "Available" / "Unavailable"', () => {
    expect(availabilityLabel(fixture({ start: 660, end: 720 }))).toBe('Available');
    expect(availabilityLabel(fixture({ start: 630, end: 690 }))).toBe('Unavailable');
  });
  test('T19 AC6: empty time input becomes NaN and is rejected', () => {
    expect(toMinutes('')).toBeNaN();
    expect(toMinutes('11:00')).toBe(660);
    check(fixture({ start: toMinutes(''), end: 720 }), false);
  });
});

// Practice #08 regression tests – written BEFORE the fixes, each must fail on the buggy code.
describe('Practice 8 regressions (BUG-A, BUG-B)', () => {
  test('R01 BUG-B/AC5: unsorted bookings keep their original order after a check', () => {
    const input = fixture({ start: 900, end: 960, bookings: [{ start: 720, end: 780 }, { start: 600, end: 660 }] });
    check(input, true); // check() asserts the decision AND JSON-identical bookings
  });
  test('R02 BUG-B/AC5: a read-only (frozen) bookings list, as the page uses, is accepted', () => {
    const bookings = Object.freeze([Object.freeze({ start: 720, end: 780 }), Object.freeze({ start: 600, end: 660 })]);
    expect(() => canBook(fixture({ start: 900, end: 960, bookings }))).not.toThrow();
    expect(canBook(fixture({ start: 900, end: 960, bookings }))).toBe(true);
  });
  test('R03 BUG-A/AC4: 660–720 touching two unsorted bookings at both ends is available', () =>
    check(fixture({ start: 660, end: 720, bookings: [{ start: 720, end: 780 }, { start: 600, end: 660 }] }), true));
});

describe('explainBooking (Practice #09 refactor – single-source reason)', () => {
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const input = (over = {}) => ({ now: 540, blocked: false, bookings: [{ start: 600, end: 660 }], ...over });

  test('E01: null when available', () =>
    expect(explainBooking(input({ start: 660, end: 720 }), fmt)).toBeNull());
  test('E02 AC1: order reason for reversed times', () =>
    expect(explainBooking(input({ start: 750, end: 720 }), fmt)).toBe('End time must be later than start time.'));
  test('E03 AC1: past reason includes formatted now', () =>
    expect(explainBooking(input({ start: 540, end: 570 }), fmt)).toBe('Start must be after the current time (09:00).'));
  test('E04 AC2: duration reason for 121 min', () =>
    expect(explainBooking(input({ start: 720, end: 841 }), fmt)).toBe('Bookings can be at most 2 hours long.'));
  test('E05 AC3: blocked reason', () =>
    expect(explainBooking(input({ start: 660, end: 720, blocked: true }), fmt)).toBe('The room is blocked for maintenance.'));
  test('E06 AC4: overlap reason includes formatted booking times', () =>
    expect(explainBooking(input({ start: 630, end: 690 }), fmt)).toBe('It overlaps the booking 10:00–11:00.'));
  test('E07 AC1: range reason past day end (previously misreported as overlap)', () =>
    expect(explainBooking(input({ start: 1380, end: 1441 }), fmt)).toBe('Bookings must stay within the same day.'));
  test('E08 AC5: never mutates bookings', () => {
    const bookings = Object.freeze([Object.freeze({ start: 720, end: 780 }), Object.freeze({ start: 600, end: 660 })]);
    const before = JSON.stringify(bookings);
    explainBooking(input({ start: 660, end: 720, bookings }), fmt);
    expect(JSON.stringify(bookings)).toBe(before);
  });
});

// Practice #09 focused regressions – each case ties a concrete input to the AC
// that demands the result, and cross-checks canBook against explainBooking.
describe('Practice 9 regressions (AC1–AC6)', () => {
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  // AC1: a start at or before the current time (09:00 = 540) is in the past and
  // must be rejected. 09:00–10:00 starts exactly "now", so canBook is false.
  test('P01 AC1: start at current time is rejected and explained as past', () => {
    const i = fixture({ start: 540, end: 600 });
    check(i, false);
    expect(explainBooking(i, fmt)).toBe('Start must be after the current time (09:00).');
  });

  // AC1: end before start is not a valid interval; the request is rejected and
  // explained as an ordering problem, not an overlap.
  test('P02 AC1: reversed interval is rejected and explained as order', () => {
    const i = fixture({ start: 750, end: 720 });
    check(i, false);
    expect(explainBooking(i, fmt)).toBe('End time must be later than start time.');
  });

  // AC2: 121 minutes exceeds the 120-minute cap; exactly 120 is allowed (T06),
  // but 720–841 must be rejected and explained as a duration problem.
  test('P03 AC2: 121-minute duration is rejected and explained as duration', () => {
    const i = fixture({ start: 720, end: 841 });
    check(i, false);
    expect(explainBooking(i, fmt)).toBe('Bookings can be at most 2 hours long.');
  });

  // AC3: a blocked room is unavailable regardless of the time slot; the reason
  // must mention maintenance, not an overlap.
  test('P04 AC3: blocked room is rejected and explained as blocked', () => {
    const i = fixture({ start: 660, end: 720, blocked: true });
    check(i, false);
    expect(explainBooking(i, fmt)).toBe('The room is blocked for maintenance.');
  });

  // AC4: a request that partially overlaps the 10:00–11:00 booking is rejected;
  // the reason must name the overlapped booking's formatted times.
  test('P05 AC4: partial overlap is rejected and explained as overlap', () => {
    const i = fixture({ start: 630, end: 690 });
    check(i, false);
    expect(explainBooking(i, fmt)).toBe('It overlaps the booking 10:00–11:00.');
  });

  // AC4: touching endpoints are allowed, not treated as overlaps. 09:30–10:00
  // ends exactly where the booking starts, so it must be available.
  test('P06 AC4: touching before a booking is available with no reason', () => {
    const i = fixture({ start: 570, end: 600 });
    check(i, true);
    expect(explainBooking(i, fmt)).toBeNull();
  });

  // AC4: same rule on the other side — 11:00–12:00 starts exactly where the
  // booking ends, so it must be available.
  test('P07 AC4: touching after a booking is available with no reason', () => {
    const i = fixture({ start: 660, end: 720 });
    check(i, true);
    expect(explainBooking(i, fmt)).toBeNull();
  });

  // AC5: the fixture array and its elements must stay byte-identical and the
  // same reference after multiple mixed canBook + explainBooking calls.
  test('P08 AC5: repeated checks leave bookings deeply equal, same reference', () => {
    const input = fixture();
    const ref = input.bookings;
    const copy = structuredClone(input.bookings);
    canBook({ ...input, start: 660, end: 720 }); // available
    canBook({ ...input, start: 630, end: 690 }); // overlap
    explainBooking({ ...input, start: 750, end: 720 }, fmt); // order
    explainBooking({ ...input, start: 720, end: 841 }, fmt); // duration
    expect(input.bookings).toBe(ref);
    expect(input.bookings).toEqual(copy);
  });
});
