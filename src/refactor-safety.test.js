// Safety net for Practice #09 – add BEFORE asking Bolt to refactor.
// Compares the current canBook with a frozen copy of the Practice #08 version.
// It only uses canBook's public inputs/outputs, so it works whatever Bolt does inside.
import { test, expect } from 'vitest';
import { canBook } from './booking.js';
import { canBook as canBookP8 } from './legacy/booking.p8.js';

test('S01 refactor keeps every decision identical to Practice 8 (19,012 inputs)', () => {
  const bookings = [{ start: 720, end: 780 }, { start: 600, end: 660 }];
  let n = 0;
  for (let start = 0; start <= 1440; start += 15)
    for (let end = 0; end <= 1455; end += 15)
      for (const blocked of [false, true]) {
        const input = { start, end, now: 540, blocked, bookings };
        expect(canBook(input)).toBe(canBookP8(input));
        n++;
      }
  expect(n).toBe(19012);
});
