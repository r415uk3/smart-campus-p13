// Practice #11 Task 05 – explanation feature: normal and failure cases (E01–E16).
import { describe, test, expect } from 'vitest';
import { canBook, availabilityResult } from '../booking.js';
import { buildExplainRequest, validateHttpRequest, validateExplanation, fallbackExplanation } from './contract.js';
import { requestExplanation } from './client.js';
import { handleExplain } from '../../server/explain-handler.js';
import { createMockAdapter, createAnthropicAdapter } from '../../server/llm-adapter.js';

const NOW = 540;
const BOOKINGS = Object.freeze([Object.freeze({ start: 600, end: 660 })]);
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const decide = (start, end, blocked = false) => {
  const input = { start, end, now: NOW, blocked, bookings: BOOKINGS };
  return { ...buildExplainRequest({ roomLabel: 'Room 404', start: fmt(start), end: fmt(end), ...availabilityResult(input) }), blocked };
};
const mock = createMockAdapter({ delayMs: 0 });
// HTTP body after the Task 07 fix: only what the user chose; the server recomputes the decision.
const body = (req) => ({ start: req.start, end: req.end, blocked: req.blocked });
const call = (req, opts = {}) => handleExplain(JSON.stringify(body(req)), { adapter: mock, ...opts });

describe('Normal cases: the explanation agrees with the deterministic result', () => {
  const cases = [
    ['E01 available 11:00–12:00', 660, 720, false, true, 'available'],
    ['E02 overlap 10:30–11:30', 630, 690, false, false, 'overlap'],
    ['E03 blocked room 11:00–12:00', 660, 720, true, false, 'blocked'],
    ['E04 invalid time 12:00–11:00', 720, 660, false, false, 'order'],
    ['E05 past time 08:00–08:30', 480, 510, false, false, 'past'],
  ];
  for (const [name, s, e, blocked, ok, code] of cases) {
    test(name, async () => {
      const req = decide(s, e, blocked);
      expect(req).toMatchObject({ isAvailable: ok, reasonCode: code });
      const res = await call(req);
      expect(res.status).toBe(200);
      expect(res.body.source).toBe('mock');
      expect(validateExplanation(res.body.explanation, req).ok).toBe(true);
      expect(res.body.explanation).toMatch(ok ? /is available/ : /is not available/);
    });
  }
});

describe('Input validation (AC3)', () => {
  test('E06 empty body is rejected with 400', async () => {
    expect((await handleExplain('', { adapter: mock })).status).toBe(400);
  });
  test('E07 overly long body is rejected with 413', async () => {
    const raw = JSON.stringify({ ...body(decide(660, 720)), padding: 'x'.repeat(3000) });
    expect((await handleExplain(raw, { adapter: mock })).status).toBe(413);
  });
  test('E08 malformed JSON and malformed fields are rejected with 400', async () => {
    expect((await handleExplain('{"roomLabel":', { adapter: mock })).status).toBe(400);
    const post = (b) => handleExplain(JSON.stringify(b), { adapter: mock });
    expect((await post({ start: '25:99', end: '12:00', blocked: false })).status).toBe(400);
    expect((await post({ start: '11:00', end: '12:00', blocked: 'yes' })).status).toBe(400);
    expect((await post({ start: '11:00', end: '12:00' })).status).toBe(400);
    expect((await post({ start: '11:00', end: '12:00', blocked: false, roomLabel: '<script>alert(1)</script>' })).status).toBe(400);
    expect((await post([1, 2])).status).toBe(400);
  });
  test('E09 decision fields from the client are not accepted (replaced in Task 07: the server decides)', () => {
    expect(validateHttpRequest({ ...body(decide(630, 690)), isAvailable: true, reasonCode: 'available' }).ok).toBe(false);
  });
});

describe('Failure handling (AC4)', () => {
  test('E10 adapter timeout gives the deterministic fallback', async () => {
    const req = decide(630, 690);
    const res = await call(req, { adapter: createMockAdapter({ mode: 'mock-slow' }), timeoutMs: 50 });
    expect(res.body).toEqual({ explanation: fallbackExplanation(req), source: 'fallback', fallbackReason: 'timeout' });
  });
  test('E11 simulated API failure gives the deterministic fallback', async () => {
    const res = await call(decide(660, 720), { adapter: createMockAdapter({ mode: 'mock-error' }) });
    expect(res.body).toMatchObject({ source: 'fallback', fallbackReason: 'error' });
  });
  test('E12 missing API key gives the deterministic fallback', async () => {
    const res = await call(decide(660, 720), { adapter: createAnthropicAdapter({ apiKey: undefined }) });
    expect(res.body).toMatchObject({ source: 'fallback', fallbackReason: 'error' });
  });
  test('E13 invented or contradicting model output is rejected (AC2)', async () => {
    const req = decide(630, 690); // unavailable
    const res = await call(req, { adapter: createMockAdapter({ mode: 'mock-invalid', delayMs: 0 }) });
    expect(res.body).toMatchObject({ source: 'fallback', fallbackReason: 'invalid_output' });
    expect(validateExplanation('Room 404 is available from 10:30 to 11:30.', req).error).toBe('contradicts_status');
    expect(validateExplanation('Room 404 is not available because Alice booked 10:00 to 11:00.', req).error).toBe('invented_time');
    expect(validateExplanation('One. Two. Three.', req).error).toBe('too_many_sentences');
    expect(validateExplanation('<b>No</b>', req).error).toBe('markup');
  });
  test('E14 client: network failure or bad response gives the fallback, never throws', async () => {
    const req = decide(660, 720);
    const down = await requestExplanation(req, { fetchImpl: async () => { throw new TypeError('Failed to fetch'); } });
    expect(down).toEqual({ text: fallbackExplanation(req), source: 'fallback' });
    const bad = await requestExplanation(req, { fetchImpl: async () => ({ ok: true, json: async () => ({ explanation: 'Room 404 is not available.' }) }) });
    expect(bad.source).toBe('fallback');
  });
  test('E15 real adapter (fake fetch) parses {explanation} and sends the key only in a server header', async () => {
    let sent;
    const fetchImpl = async (url, init) => { sent = { url, init }; return { ok: true, json: async () => ({ content: [{ type: 'text', text: '{"explanation":"Room 404 is available from 11:00 to 12:00."}' }] }) }; };
    const res = await call(decide(660, 720), { adapter: createAnthropicAdapter({ apiKey: 'test-key', fetchImpl }) });
    expect(res.body).toEqual({ explanation: 'Room 404 is available from 11:00 to 12:00.', source: 'model' });
    expect(sent.init.headers['x-api-key']).toBe('test-key');
    expect(sent.init.body).not.toContain('test-key');
  });
});

describe('The decision is never changed by the feature (AC1)', () => {
  test('E16 availabilityResult matches canBook for every 15-minute request, blocked or not', () => {
    let n = 0;
    for (let s = 0; s <= 1440; s += 15) for (let e = 0; e <= 1440; e += 15) for (const blocked of [false, true]) {
      const input = { start: s, end: e, now: NOW, blocked, bookings: BOOKINGS };
      expect(availabilityResult(input).isAvailable).toBe(canBook(input));
      n++;
    }
    expect(n).toBe(18818);
    expect(BOOKINGS).toEqual([{ start: 600, end: 660 }]);
  });
});
