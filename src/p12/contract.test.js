// Practice #12 – shared contract tests T1–T8 (identical cases to the low-code track) + boundaries.
import { describe, it, expect } from 'vitest';
import { checkRequest } from './check.js';
import { BOOKINGS } from './data.js';
import Checker from '../../lowcode/appsmith/Checker.js';

const NOW = new Date('2026-11-27T12:00'); // fixed "current time" so results are deterministic
const run = (startValue, durationRaw, blocked = false) =>
  checkRequest({ startValue, durationRaw, blocked, bookings: BOOKINGS, now: NOW });

// [id, start, duration, blocked, expected available, expected reason]
export const CASES = [
  ['T1 valid free interval', '2027-03-01T12:00', '60', false, true, 'OK'],
  ['T2 overlap with B-1', '2027-03-01T10:30', '60', false, false, 'OVERLAP'],
  ['T3 blocked room', '2027-03-01T12:00', '60', true, false, 'ROOM_BLOCKED'],
  ['T4 duration = 0', '2027-03-01T12:00', '0', false, false, 'INVALID_DURATION'],
  ['T5 duration = 121', '2027-03-01T12:00', '121', false, false, 'INVALID_DURATION'],
  ['T6 past start time', '2026-11-01T12:00', '60', false, false, 'START_IN_PAST'],
  ['T7 adjacent to B-1 (11:00–12:00)', '2027-03-01T11:00', '60', false, true, 'OK'],
];

describe('Practice #12 contract – code-based', () => {
  const before = JSON.stringify(BOOKINGS);
  it.each(CASES)('%s', (_n, s, d, blocked, avail, reason) => {
    const r = run(s, d, blocked);
    expect(r.available).toBe(avail);
    expect(r.reason).toBe(reason);
    expect(typeof r.message).toBe('string');
    expect(r.message.length).toBeGreaterThan(0);
  });
  it('T8 booking data unchanged after T1–T7', () => {
    CASES.forEach(([, s, d, b]) => run(s, d, b));
    expect(JSON.stringify(BOOKINGS)).toBe(before);
    expect(Object.isFrozen(BOOKINGS) && BOOKINGS.every(Object.isFrozen)).toBe(true);
  });
});

describe('Practice #12 contract – boundaries and messages', () => {
  it('120 minutes is allowed, 1 minute is allowed', () => {
    expect(run('2027-03-01T15:00', '120').reason).toBe('OK');
    expect(run('2027-03-01T15:00', '1').reason).toBe('OK');
  });
  it('non-integer, negative, empty and text durations are rejected', () => {
    for (const d of ['1.5', '-5', '', '  ', 'abc']) expect(run('2027-03-01T15:00', d).reason).toBe('INVALID_DURATION');
  });
  it('empty or malformed start is INVALID_INPUT', () => {
    for (const s of ['', 'tomorrow', '2027-13-01T10:00', '<img src=x onerror=alert(1)>']) {
      expect(run(s, '60').reason).toBe('INVALID_INPUT');
    }
  });
  it('start exactly at now is in the past (AC1: must be in the future)', () => {
    expect(run('2026-11-27T12:00', '60').reason).toBe('START_IN_PAST');
  });
  it('ending exactly when B-1 starts is allowed; one minute more overlaps', () => {
    expect(run('2027-03-01T09:00', '60').reason).toBe('OK');
    expect(run('2027-03-01T09:00', '61').reason).toBe('OVERLAP');
  });
  it('validation runs before blocked/overlap; blocked before overlap', () => {
    expect(run('2026-11-01T10:30', '60', true).reason).toBe('START_IN_PAST');
    expect(run('2027-03-01T10:30', '0', true).reason).toBe('INVALID_DURATION');
    expect(run('2027-03-01T10:30', '60', true).reason).toBe('ROOM_BLOCKED');
  });
  it('overlap message names the conflicting booking', () => {
    expect(run('2027-03-01T14:00', '30').message).toBe('Overlaps booking B-2 (13:00–14:30).');
  });
  it('field marks which input to highlight (AC6)', () => {
    expect(run('', '60').field).toBe('start');
    expect(run('2027-03-01T12:00', '0').field).toBe('duration');
    expect(run('2027-03-01T12:00', '60').field).toBeUndefined();
  });
});

describe('Cross-check: Appsmith JS Object logic gives the same decisions (logic only, not the platform)', () => {
  it.each(CASES)('%s', (_n, s, d, blocked, avail, reason) => {
    const r = Checker.check(s, d, blocked, NOW);
    expect([r.available, r.reason]).toEqual([avail, reason]);
    expect(r.message).toBe(run(s, d, blocked).message);
  });
});
