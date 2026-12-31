// The private totals page. The password is sent once and is not saved by this page.
const $ = (id) => document.getElementById(id);
const SITES = {
  rentsabi: { name: 'RentSabi', rows: [['Visits', ['open']], ['Messages checked', ['message']], ['Agent checks finished', ['high', 'caution', 'few']], ['Told “don’t pay yet”', ['high']]] },
  fullride: { name: 'Fullride', rows: [['Visits', ['open']], ['Quizzes finished', ['match', 'none']], ['Found a scholarship that fits', ['match']]] },
};
const ERRORS = { password: 'That password isn’t right.', busy: 'Too many tries. Wait a minute, then try again.', off: 'No password has been set in Cloudflare yet.' };
const nice = (day) => new Date(`${day}T12:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const before = (day, n) => new Date(Date.parse(`${day}T12:00Z`) - n * 86400000).toISOString().slice(0, 10);

function panel(site, { today, all, days }) {
  const mine = days.filter((d) => d.site === site);
  const sum = (events, from) => mine.filter((d) => events.includes(d.event) && d.day >= from).reduce((t, d) => t + d.n, 0);
  const total = (events) => all.filter((d) => d.site === site && events.includes(d.event)).reduce((t, d) => t + d.n, 0);
  const { name, rows } = SITES[site];

  const visits = Array.from({ length: 30 }, (_, i) => {
    const day = before(today, 29 - i);
    return [day, mine.find((d) => d.day === day && d.event === 'open')?.n ?? 0];
  });
  const most = Math.max(1, ...visits.map(([, n]) => n));
  const bars = el('div', { className: 'days' }, ...visits.map(([day, n]) => {
    const bar = el('i', { title: `${nice(day)}: ${n}` });
    bar.style.setProperty('--h', n / most);
    return bar;
  }));
  bars.setAttribute('role', 'img');
  bars.setAttribute('aria-label', `Visits a day for the last 30 days. The busiest day had ${Math.max(...visits.map(([, n]) => n))}.`);

  return el('section', { className: 'totals' }, el('h2', { textContent: name }),
    el('table', {}, el('thead', {}, el('tr', {}, el('td'), ...['Today', '7 days', 'All time'].map((t) => el('th', { scope: 'col', textContent: t })))),
      el('tbody', {}, ...rows.map(([label, events]) => el('tr', {}, el('th', { scope: 'row', textContent: label }),
        ...[sum(events, today), sum(events, before(today, 6)), total(events)].map((n) => el('td', { textContent: n.toLocaleString('en-NG') })))))),
    bars, el('p', { className: 'fine', textContent: `Visits each day, ${nice(visits[0][0])} to ${nice(today)}` }));
}

$('open').addEventListener('submit', async (event) => {
  event.preventDefault();
  const box = $('password');
  $('open-status').textContent = 'Opening…';
  try {
    const answer = await fetch('/api/numbers', { method: 'POST', body: box.value });
    const body = await answer.json();
    if (!answer.ok) {
      $('open-status').textContent = ERRORS[body.error] ?? 'The numbers can’t be reached right now. Try again soon.';
      return;
    }
    box.value = '';
    $('open').hidden = true;
    $('numbers').replaceChildren(...Object.keys(SITES).map((site) => panel(site, body)));
    $('note').hidden = false;
  } catch {
    $('open-status').textContent = 'You seem to be offline. Try again soon.';
  }
});
