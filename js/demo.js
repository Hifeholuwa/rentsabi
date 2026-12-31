// The phone on the check section. It loops a four-step demo until the renter
// adds a message of their own, then shows that message being checked instead.
const $ = (id) => document.getElementById(id);
const demo = $('demo');
const phone = $('phone');
const steps = [...$('steps').querySelectorAll('button')];
const toggle = $('demo-toggle');
const moving = document.documentElement.classList.contains('motion');
const TIMES = [5200, 4600, 5200, 5600];
let step = 0;
let timer;
let playing = moving;
let seen = false;
let own = false;

const mark = (index) => steps.forEach((button, i) => {
  button.toggleAttribute('data-done', i < index);
  if (i === index) button.setAttribute('aria-current', 'step');
  else button.removeAttribute('aria-current');
});

function go(index) {
  clearTimeout(timer);
  step = index;
  demo.dataset.step = index + 1;
  demo.classList.remove('run');
  void demo.offsetWidth; // restart this step's animations
  demo.classList.add('run');
  mark(index);
  const live = playing && seen && !own;
  phone.parentElement.parentElement.toggleAttribute('data-playing', live);
  $('steps').style.setProperty('--time', `${TIMES[index]}ms`);
  if (live) timer = setTimeout(() => go((index + 1) % TIMES.length), TIMES[index]);
}

function leaveOwn() {
  own = false;
  delete phone.dataset.own;
}

/** Show the renter's own message as a chat bubble. An empty one brings the demo back. */
export function mirror(text) {
  if (!text.trim()) {
    if (own) { leaveOwn(); go(0); }
    return;
  }
  own = true;
  phone.dataset.own = '';
  clearTimeout(timer);
  toggle.textContent = 'Show the demo';
  toggle.hidden = false;
  $('mirror').textContent = text;
  $('own-count').textContent = '';
  mark(0);
}

/** Light up the quotes that the scan found, in place. */
export function highlight(text, quotes) {
  mark(1);
  const spots = quotes
    .map((quote) => [text.indexOf(quote), quote.length])
    .filter(([at]) => at >= 0)
    .sort((a, b) => a[0] - b[0]);
  const parts = [];
  let end = 0;
  for (const [at, length] of spots) {
    if (at < end) continue; // two signs can quote the same words
    const lit = document.createElement('mark');
    lit.textContent = text.slice(at, at + length);
    lit.style.setProperty('--n', parts.length / 2);
    parts.push(text.slice(end, at), lit);
    end = at + length;
  }
  const bubble = $('mirror');
  bubble.replaceChildren(...parts, text.slice(end));
  $('own-count').textContent = `${quotes.length} red ${quotes.length === 1 ? 'flag' : 'flags'}`;
  const first = bubble.querySelector('mark');
  $('own').scrollTop = first ? first.offsetTop - 60 : 0;
}

export function scanning(on) {
  phone.toggleAttribute('data-scan', on);
  if (on) mark(1);
}

const label = () => { toggle.textContent = playing ? 'Pause the demo' : 'Play the demo'; };

steps.forEach((button, i) => button.addEventListener('click', () => {
  leaveOwn();
  label();
  toggle.hidden = !moving;
  go(i);
}));
toggle.addEventListener('click', () => {
  if (own) { leaveOwn(); playing = moving; } else playing = !playing;
  label();
  toggle.hidden = !moving;
  go(step);
});
// Typing on a phone is easier when nothing else is moving.
$('message').addEventListener('focus', () => {
  if (own || !playing) return;
  playing = false;
  label();
  go(step);
});
new IntersectionObserver(([entry]) => {
  if (seen === entry.isIntersecting) return;
  seen = entry.isIntersecting;
  if (!own) go(step);
}, { threshold: 0.3 }).observe(demo);

// Turn the phone a little with the pointer.
if (moving && matchMedia('(hover: hover)').matches) {
  addEventListener('pointermove', ({ clientX, clientY }) => {
    phone.style.setProperty('--rx', `${(0.5 - clientY / innerHeight) * 10}deg`);
    phone.style.setProperty('--ry', `${(clientX / innerWidth - 0.75) * 16}deg`);
  }, { passive: true });
}

toggle.hidden = !moving;
label();
go(moving ? 0 : 1);
