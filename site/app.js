const airports = {
  DEL: 'New Delhi',
  BOM: 'Mumbai',
  BLR: 'Bengaluru',
  MAA: 'Chennai',
  CCU: 'Kolkata',
  HYD: 'Hyderabad',
};
const departures = ['06:15', '09:40', '13:05', '17:30', '20:55'];

const $ = (id) => document.getElementById(id);
const rupees = (amount) => '₹' + amount.toLocaleString('en-IN');

function isoDate(daysFromToday) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
}

function longDate(iso) {
  const date = new Date(iso + 'T00:00');
  const part = (options) => date.toLocaleDateString('en-GB', options);
  return `${part({ weekday: 'long' })}, ${part({ day: 'numeric' })} ${part({ month: 'long' })} ${part({ year: 'numeric' })}`;
}

function fillNumbers(id, min, max) {
  for (let n = min; n <= max; n++) $(id).add(new Option(n));
}

function setRoundTrip(isRoundTrip) {
  $('return').disabled = !isRoundTrip;
  $('one-way').setAttribute('aria-pressed', !isRoundTrip);
  $('round-trip').setAttribute('aria-pressed', isRoundTrip);
}

/** The same search always gives the same made-up fares. */
function findFlights({ from, to, date, cabin, roundTrip }) {
  let seed = 0;
  for (const char of from + to + date) seed = (seed * 31 + char.charCodeAt(0)) % 9973;
  return departures
    .map((time, i) => {
      const base = 3200 + ((seed * (i + 3)) % 480) * 10;
      return { time, fare: base * (cabin === 'Business' ? 3 : 1) * (roundTrip ? 2 : 1) };
    })
    .sort((a, b) => a.fare - b.fare);
}

function readSearch() {
  return {
    from: $('origin').value,
    to: $('destination').value,
    date: $('departure').value,
    returnDate: $('return').value,
    roundTrip: !$('return').disabled,
    adults: Number($('adults').value),
    travellers: ['adults', 'children', 'infants'].reduce((sum, id) => sum + Number($(id).value), 0),
    cabin: $('cabin').value,
  };
}

function validate({ from, to, date, returnDate, roundTrip }) {
  if (from === to) return 'Choose two different airports.';
  if (!date || date < isoDate(0)) return 'Choose today or a later date.';
  if (roundTrip && (!returnDate || returnDate < date)) return 'Choose a return date on or after the travel date.';
  return '';
}

function showResults(search) {
  const { from, to, date, returnDate, roundTrip, adults, travellers, cabin } = search;
  const flights = findFlights(search)
    .map(({ time, fare }) => `
      <div class="flight">
        <div>${time} · ${from} to ${to}</div>
        <div class="fare"><strong>${rupees(fare)}</strong> <span>per adult</span></div>
        <button type="button">Select</button>
      </div>`)
    .join('');

  $('results').innerHTML = `
    <h2>${airports[from]} → ${airports[to]}</h2>
    <p>${longDate(date)} · ${travellers} traveller${travellers > 1 ? 's' : ''} · ${cabin}</p>
    <button type="button" id="modify">Modify search</button>
    <div class="columns">
      <div>${flights}</div>
      <aside>
        <h2>Trip summary</h2>
        <p>${from} → ${to}</p>
        ${roundTrip ? `<p>Returning ${longDate(returnDate)}</p>` : ''}
        <p>${adults} adult${adults > 1 ? 's' : ''}</p>
        <p id="chosen">No flight selected</p>
      </aside>
    </div>`;

  $('modify').onclick = () => showSection('search');
  $('results').querySelectorAll('.flight button').forEach((button) => {
    button.onclick = () => {
      const flight = button.closest('.flight');
      $('chosen').textContent = `Selected: ${flight.firstElementChild.textContent}, ${flight.querySelector('strong').textContent}`;
    };
  });
  showSection('results');
}

function showSection(id) {
  $('search').hidden = id !== 'search';
  $('results').hidden = id !== 'results';
}

for (const id of ['origin', 'destination']) {
  for (const [code, city] of Object.entries(airports)) $(id).add(new Option(`${city} (${code})`, code));
}
$('destination').value = 'BOM';
$('departure').value = isoDate(7);
$('departure').min = isoDate(0);
$('return').value = isoDate(11);
fillNumbers('adults', 1, 9);
fillNumbers('children', 0, 8);
fillNumbers('infants', 0, 4);

$('one-way').onclick = () => setRoundTrip(false);
$('round-trip').onclick = () => setRoundTrip(true);
document.querySelector('form').onsubmit = (event) => {
  event.preventDefault();
  const search = readSearch();
  const error = validate(search);
  $('error').textContent = error;
  if (!error) showResults(search);
};
