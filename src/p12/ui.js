// Practice #12 – UI display only. All decisions come from checkRequest (check.js).
// Output is written with textContent only (no innerHTML) so input can never become markup.
import '../style.css';
import './p12.css';
import { ROOM_LABEL, BOOKINGS } from './data.js';
import { checkRequest, isValidationError } from './check.js';

const $ = (id) => document.getElementById(id);
const fmt = (s) => s.replace('T', ' ');
const snapshot = JSON.stringify(BOOKINGS); // T8: compared after every check

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

function renderBookings() {
  const body = $('bookings').tBodies[0];
  body.replaceChildren(...BOOKINGS.map((b) => {
    const tr = el('tr');
    tr.append(el('td', b.id), el('td', fmt(b.start)), el('td', fmt(b.end)));
    return tr;
  }));
}

function renderResult(r) {
  const out = $('result');
  const kind = isValidationError(r.reason) ? 'is-error' : r.available ? 'is-free' : 'is-busy';
  const title = isValidationError(r.reason) ? 'Check your input' : r.available ? 'Available' : 'Unavailable';
  out.className = `result ${kind}`;
  out.dataset.reason = r.reason;
  out.replaceChildren(el('strong', title), el('span', r.message), el('span', `reason: ${r.reason}`, 'code'));
}

function renderFieldErrors(r) {
  for (const f of ['start', 'duration']) {
    const bad = r.field === f;
    $(f).toggleAttribute('aria-invalid', bad);
    $(`${f}-err`).textContent = bad ? r.message : '';
  }
}

$('room-label').textContent = ROOM_LABEL;
renderBookings();

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const r = checkRequest({
    startValue: $('start').value,
    durationRaw: $('duration').value,
    blocked: $('blocked').checked,
    bookings: BOOKINGS,
    now: new Date(),
  });
  renderFieldErrors(r);
  renderResult(r);
  const unchanged = JSON.stringify(BOOKINGS) === snapshot;
  $('integrity').textContent = unchanged ? 'Bookings unchanged since page load ✓' : 'WARNING: bookings changed!';
  $('integrity').dataset.unchanged = String(unchanged);
});
