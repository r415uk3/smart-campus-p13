import './style.css';
import { explainBooking, toMinutes } from './booking.js';
import { endOfDay, barRange } from './timeline.js';

// Fixed demo data (AC5: never modified by checks)
const NOW = 540; // 09:00
const BOOKINGS = Object.freeze([Object.freeze({ start: 600, end: 660 })]);

const $ = (id) => document.getElementById(id);
const form = $('form'), result = $('result'), candidate = $('candidate');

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
  if (Number.isNaN(start) || Number.isNaN(end)) {
    result.className = 'result';
    result.textContent = '';
    candidate.hidden = true;
    return;
  }

  const why = explainBooking({ start, end: endAdj, now: NOW, blocked, bookings: BOOKINGS }, fmt);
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

form.requestSubmit();
