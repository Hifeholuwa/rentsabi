import { SIGNS, assess, scanMessage, agentQuestions, shareText } from './rules.js';
import { MAX_LENGTH, combine, mask, replyTo, verify } from './reader.js';
import { reveal } from './motion.js';
import { react, idle, ending, warmUp } from './cast.js';
import { tell, countVisit } from './count.js';
import { mirror, highlight, scanning } from './demo.js';

const $ = (id) => document.getElementById(id);
const form = $('check');
const quiz = $('quiz');
const result = $('result');
const stage = $('stage');
const moving = document.documentElement.classList.contains('motion');
const OPTIONS = [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']];
const EXAMPLE = 'Someone is ready to pay by 4pm today. Drop a small reservation fee to hold it before you come for inspection. Inspection form fee is 10k. Use my new account, the old one has issues.';
let current = 0;
let job = 0; // goes up whenever a running animation should be abandoned

const wait = (ms) => new Promise((done) => setTimeout(done, moving ? ms : 0));

// All text goes in through textContent, so pasted messages can never run as code.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/* ---------- Questions, one at a time ---------- */

function renderQuestions() {
  $('questions').replaceChildren(...SIGNS.map((sign, i) => {
    const options = el('div', { className: 'opts' }, ...OPTIONS.map(([value, text]) =>
      el('label', {}, el('input', { type: 'radio', name: sign.id, value }), el('span', { textContent: text }))));
    return el('fieldset', { id: `q-${sign.id}`, tabIndex: -1 },
      el('legend', {}, el('b', { textContent: String(i + 1).padStart(2, '0') }), el('span', { textContent: sign.question })),
      el('p', { className: 'found', hidden: true }),
      options);
  }));
  $('track').replaceChildren(...SIGNS.map(() => el('i')));
}

const cards = () => [...$('questions').children];

function readAnswers() {
  const data = new FormData(form);
  return Object.fromEntries(SIGNS.map((s) => [s.id, data.get(s.id) ?? undefined]));
}

const kind = (sign, answer) =>
  !answer ? '' : answer === 'unsure' ? 'unsure' : answer === sign.risky ? 'flag' : 'clear';

function update() {
  const answers = readAnswers();
  const kinds = SIGNS.map((s) => kind(s, answers[s.id]));
  [...$('track').children].forEach((bar, i) => {
    bar.className = kinds[i];
    bar.toggleAttribute('data-now', i === current);
  });
  const flags = kinds.filter((k) => k === 'flag').length;
  const points = SIGNS.reduce((sum, s, i) => sum + (kinds[i] === 'flag' ? s.points : 0), 0);
  // Every red flag makes the painted house lean further.
  stage.style.setProperty('--lean', `${-Math.min(15, points / 7)}deg`);
  const greens = kinds.filter((k) => k === 'clear').length;
  tally('reds', flags);
  tally('greens', greens);
  $('progress').textContent = `${current + 1} of ${SIGNS.length}`;
  $('back').disabled = current === 0;
  const last = current === SIGNS.length - 1;
  $('next').textContent = last ? 'See my result' : kinds[current] ? 'Next' : 'Skip';
  $('early').hidden = last || !kinds.some(Boolean);
}

function tally(id, count) {
  const pill = $(id);
  const number = pill.querySelector('b');
  if (number.textContent === String(count)) return;
  number.textContent = count;
  number.nextSibling.textContent = ` ${id === 'reds' ? 'red' : 'green'} ${count === 1 ? 'flag' : 'flags'}`;
  pill.classList.toggle('on', count > 0);
}

/** How many answers in a row, ending here, are of the same kind. */
function streak() {
  const answers = readAnswers();
  const mine = kind(SIGNS[current], answers[SIGNS[current].id]);
  let run = 1;
  while (current - run >= 0 && kind(SIGNS[current - run], answers[SIGNS[current - run].id]) === mine) run++;
  return run;
}

/** A small flag flies from the tapped answer to its counter. */
function throwFlag(from, k) {
  if (!moving || k === 'unsure') return;
  const start = from.getBoundingClientRect();
  const pill = $(k === 'flag' ? 'reds' : 'greens');
  const end = pill.getBoundingClientRect(); // may be mid-stamp, so aim from its centre
  const flag = el('i', { className: `fly ${k}` });
  document.body.append(flag);
  const x = start.left + start.width / 2;
  const y = start.top;
  const dx = end.left + (end.width - pill.offsetWidth) / 2 + 12 - x;
  const dy = end.top + (end.height - pill.offsetHeight) / 2 + 9 - y;
  flag.style.left = `${x}px`;
  flag.style.top = `${y}px`;
  flag.animate([
    { transform: 'translate(0, 0) scale(.6)', opacity: 0 },
    { transform: `translate(${dx * 0.3}px, ${dy * 0.5 - 70}px) scale(2.4) rotate(-18deg)`, opacity: 1, offset: 0.4 },
    { transform: `translate(${dx}px, ${dy}px) scale(.7) rotate(0)`, opacity: 1 },
  ], { duration: 720, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished.finally(() => flag.remove());
}

function perform(input) {
  const k = kind(SIGNS[current], input.value);
  const run = streak();
  react(SIGNS[current].id, k);
  throwFlag(input.parentElement, k);
  const combo = $('combo');
  combo.textContent = run > 2 && k !== 'unsure' ? `${run} in a row` : '';
  combo.className = `combo ${k}`;
}

function show(index, focus = true) {
  current = Math.max(0, Math.min(SIGNS.length - 1, index));
  cards().forEach((card, i) => {
    card.dataset.at = i < current ? 'past' : i > current ? 'next' : 'now';
    card.inert = i !== current;
  });
  update();
  const answered = kind(SIGNS[current], readAnswers()[SIGNS[current].id]);
  if (answered) react(SIGNS[current].id, answered);
  if (focus) cards()[current].focus({ preventScroll: true });
}

function shake() {
  if (!moving) return;
  stage.classList.remove('hit');
  void stage.offsetWidth; // restart the animation
  stage.classList.add('hit');
  navigator.vibrate?.(35);
}

async function advance() {
  const mine = ++job;
  const answer = readAnswers()[SIGNS[current].id];
  await wait({ flag: 1700, clear: 1500, unsure: 1400 }[kind(SIGNS[current], answer)]); // time to read both lines
  if (mine !== job) return;
  if (current === SIGNS.length - 1) finish();
  else show(current + 1);
}

function openQuiz(index = 0) {
  job++;
  result.hidden = true;
  quiz.hidden = false;
  quiz.dataset.step = 'ask';
  $('quiz-stage').append(stage);
  delete stage.dataset.level;
  idle();
  show(index, false);
  warmUp();
  quiz.scrollIntoView({ block: 'start' });
  cards()[current].focus({ preventScroll: true });
}

/* ---------- The message ---------- */

function clearFound() {
  for (const note of document.querySelectorAll('.found')) note.hidden = true;
}

/**
 * Ask the smart check for signs the word list can't see. Numbers, emails and links
 * are hidden before the message leaves. Returns null if it can't be reached.
 */
async function askSmart(message) {
  try {
    const text = mask(message).slice(0, MAX_LENGTH);
    const response = await fetch('api/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(14000),
    });
    if (!response.ok) return null;
    // Same length as the original, so each quote points at the renter's own words.
    return verify(text, await response.json()).map(({ id, quote }) => {
      const at = text.indexOf(quote);
      return { id, quote: message.slice(at, at + quote.length) };
    });
  } catch {
    return null;
  }
}

async function runScan(online) {
  const mine = ++job;
  const message = $('message').value.trim();
  const status = $('scan-status');
  const finds = $('finds');
  // Undo answers filled in by an earlier scan, so two messages never get mixed.
  for (const note of document.querySelectorAll('.found:not([hidden])')) {
    for (const input of note.parentElement.querySelectorAll('input')) input.checked = false;
  }
  clearFound();
  finds.replaceChildren();
  $('reply').hidden = true;
  $('go').hidden = true;
  update();
  if (!message) {
    status.textContent = 'Paste a message first, or go straight to the questions.';
    return;
  }
  tell('message');
  status.textContent = 'Reading the message…';
  mirror(message);
  scanning(true);
  $('key').dataset.busy = '';
  const [smart] = await Promise.all([online ? askSmart(message) : [], wait(1700)]);
  if (mine !== job) return;
  scanning(false);
  delete $('key').dataset.busy;

  const found = combine(scanMessage(message), smart ?? []);
  for (const { id, answer, quote } of found) {
    form.querySelector(`input[name="${id}"][value="${answer}"]`).checked = true;
    const note = $(`q-${id}`).querySelector('.found');
    note.textContent = `From the message: “${quote}”. Change it if that’s wrong.`;
    note.hidden = false;
  }
  $('key').toggleAttribute('data-hot', found.length > 0);
  highlight(message, found.map(({ quote }) => quote));
  // The highlights are only visible, so screen readers get the same quotes as a list.
  finds.replaceChildren(...found.map(({ quote }) => el('li', { textContent: `“${quote}”` })));
  status.textContent = found.length
    ? `${found.length} possible warning ${found.length === 1 ? 'sign' : 'signs'} found. We’ve filled in ${found.length === 1 ? 'that answer' : 'those answers'} for you to check.`
    : 'No common warning phrases found. That doesn’t clear the agent, so please answer the questions.';
  if (!smart) status.textContent += ' Sabi check is busy, so this was the basic check.';
  const answer = replyTo(message, found.map(({ id }) => id));
  $('reply-text').textContent = answer;
  $('reply-status').textContent = '';
  $('reply').hidden = !answer;
  $('go').hidden = false;
  setTimeout(() => $('go').scrollIntoView({ block: 'nearest' }), 60);
  update();
}

async function typeExample() {
  const mine = ++job;
  const box = $('message');
  $('scan-status').textContent = '';
  $('finds').replaceChildren();
  $('reply').hidden = true;
  if (moving) {
    for (let i = 0; i <= EXAMPLE.length; i += 3) {
      box.value = EXAMPLE.slice(0, i);
      mirror(box.value);
      await wait(16);
      if (mine !== job) return;
    }
  }
  box.value = EXAMPLE;
  runScan(true);
}

/* ---------- Working it out, then the result ---------- */

async function finish() {
  const mine = ++job;
  const answers = readAnswers();
  if (moving) {
    // A quick replay of the renter's own answers before the verdict.
    quiz.dataset.step = 'work';
    const bars = [...$('track').children];
    bars.forEach((bar) => { bar.className = ''; bar.removeAttribute('data-now'); });
    $('work-line').textContent = 'Going through your answers';
    for (const [i, sign] of SIGNS.entries()) {
      const k = kind(sign, answers[sign.id]);
      bars[i].className = k || 'unsure';
      $('work-count').textContent = String(i + 1).padStart(2, '0');
      if (k === 'flag') {
        $('work-line').textContent = sign.warning;
        shake();
        react(sign.id, k);
      } else if (k === 'clear' && i % 3 === 0) react(sign.id, k);
      await wait(k === 'flag' ? 620 : 210);
      if (mine !== job) return;
    }
    await wait(350);
    if (mine !== job) return;
  }
  renderResult(answers);
  tell(assess(answers).level.id);
}

function group(title, className, items) {
  return el('section', { className },
    el('h3', { textContent: title }), items);
}

function renderResult(answers) {
  const outcome = assess(answers);
  const { level, warnings, unknowns } = outcome;
  $('sign').dataset.level = level.id;
  $('result-title').textContent = level.title;
  $('result-summary').textContent = level.summary;

  const body = $('result-body');
  body.replaceChildren();

  if (warnings.length) {
    body.append(group(warnings.length === 1 ? '1 warning sign' : `${warnings.length} warning signs`, 'signs',
      el('ul', {}, ...warnings.map((s) =>
        el('li', {}, el('strong', { textContent: s.warning }), el('p', { textContent: s.why }))))));
  }

  const own = [...warnings, ...unknowns].filter((s) => s.askSelf);
  if (own.length) {
    body.append(group('Check these yourself', 'own', el('ul', {}, ...own.map((s) => el('li', { textContent: s.ask })))));
  }

  const questions = agentQuestions(outcome);
  if (questions.length) {
    const status = el('p', { className: 'status' });
    status.setAttribute('role', 'status');
    const copy = el('button', { type: 'button', className: 'btn line', textContent: 'Copy questions' });
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(questions.map((q, i) => `${i + 1}. ${q}`).join('\n'));
        status.textContent = 'Copied. Paste them into your chat with the agent.';
      } catch {
        status.textContent = 'Your browser blocked copying. Press and hold the questions to copy them.';
      }
    });
    const chat = group('Ask the agent', 'chat', el('ol', {}, ...questions.map((q) => el('li', { textContent: q }))));
    chat.append(copy, status);
    body.append(chat);
  }

  const link = location.protocol === 'https:' ? location.origin + location.pathname : '';
  $('share').href = `https://wa.me/?text=${encodeURIComponent(shareText(outcome, link))}`;

  quiz.hidden = true;
  result.hidden = false;
  $('result-stage').append(stage);
  stage.classList.remove('hit');
  void stage.offsetWidth; // start from the leaning house, then let it fall
  stage.dataset.level = level.id;
  $('combo').textContent = '';
  ending(level.id);
  if (level.id === 'high') navigator.vibrate?.([40, 60, 120]);
  result.focus({ preventScroll: true });
  result.scrollIntoView({ block: 'start', behavior: 'instant' });
  reveal(body.querySelectorAll('h3, li'));
}

/* ---------- Wiring ---------- */

$('key') ?? $('msg-h').before(el('i', { id: 'key', hidden: true })); // no WebGL
renderQuestions();
form.reset();
idle();
show(0, false);
countVisit();

$('scan').addEventListener('click', () => runScan(true));
$('private').addEventListener('click', () => runScan(false));
$('reply-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('reply-text').textContent);
    $('reply-status').textContent = 'Copied.';
  } catch {
    $('reply-status').textContent = 'Press and hold the reply to copy it.';
  }
});
$('example').addEventListener('click', typeExample);
$('message').addEventListener('input', (event) => {
  job++;
  scanning(false);
  delete $('key').dataset.busy;
  mirror(event.target.value);
});
for (const id of ['go', 'jump']) {
  $(id).addEventListener('click', (event) => {
    event.preventDefault();
    openQuiz();
  });
}

$('questions').addEventListener('change', (event) => {
  // Once the renter picks an answer themselves, it is theirs, not the scan's.
  const note = event.target.closest('fieldset').querySelector('.found');
  note.hidden = true;
  update();
  const sign = SIGNS[current];
  if (kind(sign, readAnswers()[sign.id]) === 'flag') shake();
  perform(event.target);
});
$('questions').addEventListener('click', (event) => {
  // A tap moves on by itself. Arrow keys also "click" radios, but with detail 0,
  // so keyboard users can look through the options and press Next when ready.
  if (event.target.matches('input') && event.detail > 0) advance();
});
$('back').addEventListener('click', () => { job++; show(current - 1); });
$('early').addEventListener('click', finish);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (quiz.dataset.step === 'work') return;
  job++;
  if (current === SIGNS.length - 1) finish();
  else show(current + 1);
});
$('edit').addEventListener('click', () => openQuiz());
$('restart').addEventListener('click', () => {
  form.reset();
  mirror('');
  clearFound();
  $('scan-status').textContent = '';
  $('finds').replaceChildren();
  $('reply').hidden = true;
  $('go').hidden = true;
  openQuiz();
  form.scrollIntoView({ block: 'start' });
  $('message').focus({ preventScroll: true });
});
