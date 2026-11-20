import './style.css';
import { explainBooking, toMinutes, availabilityResult } from './booking.js';
import { requestExplanation, createLatestGuard } from './explain/client.js';
import { ROOM_LABEL, NOW, BOOKINGS } from './data.js';
import { buildExplainRequest } from './explain/contract.js';
import { endOfDay, barRange } from './timeline.js';

const $ = (id) => document.getElementById(id);
const form = $('form'), result = $('result'), candidate = $('candidate');
const latest = createLatestGuard(); // H4: ignore replies for an outdated check
let lastDecision = null; // structured result of the latest check (input to the explanation feature)

const SOURCE_LABEL = {
  mock: 'Generated explanation · mock adapter (no AI model, demo mode)',
  model: 'AI-generated explanation (may be imperfect)',
  fallback: 'Standard explanation (AI explanation unavailable)',
};

function resetExplanation() {
  latest.next();
  $('explain-btn').disabled = false;
  $('explain-btn').textContent = 'Explain availability';
  $('explain-panel').hidden = true;
  $('explain-text').textContent = '';
  $('explain-label').textContent = '';
}

function fmt(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const start = toMinutes($('start').value);
  const end = toMinutes($('end').value);
  const endAdj = endOfDay(end, start);
  const blocked = $('blocked').checked;

  // AC6: field-level validation feedback
  $('start-err').textContent = Number.isNaN(start) ? 'Enter a start time.' : '';
  $('end-err').textContent = Number.isNaN(end) ? 'Enter an end time.' : '';
  $('start').toggleAttribute('aria-invalid', Number.isNaN(start));
  $('end').toggleAttribute('aria-invalid', Number.isNaN(end));
  resetExplanation();
  if (Number.isNaN(start) || Number.isNaN(end)) {
    lastDecision = null;
    $('explain-box').hidden = true;
    result.className = 'result';
    result.textContent = '';
    candidate.hidden = true;
    return;
  }

  const input = { start, end: endAdj, now: NOW, blocked, bookings: BOOKINGS };
  const why = explainBooking(input, fmt);
  lastDecision = { ...buildExplainRequest({ roomLabel: ROOM_LABEL, start: fmt(start), end: fmt(endAdj), ...availabilityResult(input) }), blocked };
  $('explain-box').hidden = false;
  const ok = why === null;
  result.className = `result ${ok ? 'is-free' : 'is-busy'}`;
  result.innerHTML = `<strong>${ok ? 'Available' : 'Unavailable'}</strong>
    <span>${fmt(start)}–${fmt(endAdj)}${ok ? ' can be booked.' : '. ' + why}</span>`;

  const bar = (start < endAdj) ? barRange(start, endAdj) : null;
  if (bar) {
    candidate.hidden = false;
    candidate.style.setProperty('--from', bar.from);
    candidate.style.setProperty('--to', bar.to);
    candidate.classList.toggle('is-busy', !ok);
  } else candidate.hidden = true;

  $('track').classList.toggle('is-blocked', blocked);
});

$('explain-btn').addEventListener('click', async () => {
  if (!lastDecision) return;
  const btn = $('explain-btn');
  btn.disabled = true;
  btn.textContent = 'Explaining…';
  const token = latest.next();
  const { text, source } = await requestExplanation(lastDecision);
  if (!latest.isCurrent(token)) return; // the user re-checked while we waited: drop the stale reply
  $('explain-label').textContent = SOURCE_LABEL[source];
  $('explain-text').textContent = text; // textContent: model output is never rendered as HTML
  $('explain-panel').dataset.source = source;
  $('explain-panel').hidden = false;
  btn.disabled = false;
  btn.textContent = 'Explain availability';
});

form.requestSubmit();
