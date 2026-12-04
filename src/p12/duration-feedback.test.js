// Practice #13 – Issue #2: regression tests for the duration boundary and the 121-minute message (Issue #1).
// Fixed "now" and fictional bookings only; these tests read data and never change it.
import { describe, it, expect } from 'vitest';
import { checkRequest } from './check.js';
import { BOOKINGS } from './data.js';

const NOW = new Date('2026-12-04T12:00');
const FREE = '2027-03-01T15:00'; // free until end of day: B-2 ends 14:30
const run = (startValue, durationRaw, blocked = false) =>
  checkRequest({ startValue, durationRaw, blocked, bookings: BOOKINGS, now: NOW });

const GENERIC = 'Duration must be a whole number from 1 to 120 minutes.';

describe('Issue #2 – duration boundary 0 / 120 / 121', () => {
  it('R1 0 minutes → INVALID_DURATION with the generic message', () => {
    expect(run(FREE, '0')).toEqual({ available: false, reason: 'INVALID_DURATION', message: GENERIC, field: 'duration' });
  });
  it('R2 120 minutes → available (upper bound is inclusive)', () => {
    expect(run(FREE, '120')).toEqual({ available: true, reason: 'OK', message: 'The room is free for the selected interval.' });
  });
  it('R3 121 minutes → INVALID_DURATION, message says it is too long and names the limit', () => {
    expect(run(FREE, '121')).toEqual({
      available: false,
      reason: 'INVALID_DURATION',
      message: '121 minutes is too long. The maximum booking is 120 minutes – enter 120 or fewer.',
      field: 'duration',
    });
  });
  it('R4 the 121 message repeats the entered value (e.g. 180, " 121 ")', () => {
    expect(run(FREE, '180').message).toMatch(/^180 minutes is too long\./);
    expect(run(FREE, ' 121 ').message).toMatch(/^121 minutes is too long\./);
  });
  it('R5 other invalid durations keep the generic message', () => {
    for (const d of ['-5', '1.5', '120.5', '', 'abc']) {
      const r = run(FREE, d);
      expect(r.reason).toBe('INVALID_DURATION');
      expect(r.message).toBe(GENERIC);
    }
  });
});

describe('Issue #2 – decisions around the change are unchanged', () => {
  it('R6 overlap with B-1 is still OVERLAP', () => {
    expect(run('2027-03-01T10:30', '60').reason).toBe('OVERLAP');
  });
  it('R7 blocked room is still ROOM_BLOCKED; a 121-minute request on a blocked room is still a duration error', () => {
    expect(run('2027-03-01T12:00', '60', true).reason).toBe('ROOM_BLOCKED');
    expect(run('2027-03-01T12:00', '121', true).reason).toBe('INVALID_DURATION');
  });
  it('R8 adjacent intervals are allowed: 11:00–12:00 after B-1, 11:30–13:00 before B-2', () => {
    expect(run('2027-03-01T11:00', '60').reason).toBe('OK');
    expect(run('2027-03-01T11:30', '90').reason).toBe('OK');
  });
  it('R9 bookings are unchanged after all checks (AC5)', () => {
    const before = JSON.stringify(BOOKINGS);
    for (const d of ['0', '120', '121', '180', '-5']) run(FREE, d);
    run('2027-03-01T10:30', '60');
    run('2027-03-01T12:00', '121', true);
    expect(JSON.stringify(BOOKINGS)).toBe(before);
    expect(Object.isFrozen(BOOKINGS) && BOOKINGS.every(Object.isFrozen)).toBe(true);
  });
});
