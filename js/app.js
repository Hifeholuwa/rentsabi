import { SIGNS, assess, scanMessage, agentQuestions, shareText } from './rules.js';

const $ = (id) => document.getElementById(id);
const form = $('check');
const result = $('result');
const OPTIONS = [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']];

// All text goes in through textContent, so pasted messages can never run as code.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function renderQuestions() {
  $('questions').replaceChildren(...SIGNS.map((sign) => {
    const options = el('div', { className: 'opts' }, ...OPTIONS.map(([value, text]) =>
      el('label', {}, el('input', { type: 'radio', name: sign.id, value }), el('span', { textContent: text }))));
    return el('fieldset', { id: `q-${sign.id}` },
      el('legend', { textContent: sign.question }),
      options,
      el('p', { className: 'found', hidden: true }));
  }));
}

function readAnswers() {
  const data = new FormData(form);
  return Object.fromEntries(SIGNS.map((s) => [s.id, data.get(s.id) ?? undefined]));
}

function updateProgress() {
  const count = Object.values(readAnswers()).filter(Boolean).length;
  $('progress').textContent = `${count} of ${SIGNS.length} answered`;
}

function clearFound() {
  for (const note of document.querySelectorAll('.found')) note.hidden = true;
}

function runScan() {
  const message = $('message').value.trim();
  const status = $('scan-status');
  // Undo answers filled in by an earlier scan, so two messages never get mixed.
  for (const note of document.querySelectorAll('.found:not([hidden])')) {
    for (const input of note.parentElement.querySelectorAll('input')) input.checked = false;
  }
  clearFound();
  updateProgress();
  if (!message) {
    status.textContent = 'Paste a message first, or go straight to the questions.';
    return;
  }
  const found = scanMessage(message);
  for (const { id, answer, quote } of found) {
    form.querySelector(`input[name="${id}"][value="${answer}"]`).checked = true;
    const note = $(`q-${id}`).querySelector('.found');
    note.textContent = `Filled in from the message: “${quote}”. Change it if that’s wrong.`;
    note.hidden = false;
  }
  status.textContent = found.length
    ? `${found.length} possible warning ${found.length === 1 ? 'sign' : 'signs'} found and filled in below. Check them, then answer the rest.`
    : 'No common warning phrases found. That doesn’t clear the agent, so please answer the questions.';
  updateProgress();
}

function renderResult() {
  const outcome = assess(readAnswers());
  const { level, warnings, unknowns } = outcome;
  $('sign').dataset.level = level.id;
  $('result-title').textContent = level.title;
  $('result-summary').textContent = level.summary;

  const body = $('result-body');
  body.replaceChildren();

  if (warnings.length) {
    body.append(
      el('h3', { textContent: warnings.length === 1 ? '1 warning sign' : `${warnings.length} warning signs` }),
      el('ul', { className: 'signs' }, ...warnings.map((s) =>
        el('li', {}, el('strong', { textContent: s.warning }), el('p', { textContent: s.why })))));
  }

  const own = [...warnings, ...unknowns].filter((s) => s.askSelf);
  if (own.length) {
    body.append(
      el('h3', { textContent: 'Check these yourself' }),
      el('ul', {}, ...own.map((s) => el('li', { textContent: s.ask }))));
  }

  const questions = agentQuestions(outcome);
  if (questions.length) {
    const status = el('p', { className: 'status' });
    status.setAttribute('role', 'status');
    const copy = el('button', { type: 'button', className: 'btn alt', textContent: 'Copy questions' });
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(questions.map((q, i) => `${i + 1}. ${q}`).join('\n'));
        status.textContent = 'Copied. Paste them into your chat with the agent.';
      } catch {
        status.textContent = 'Your browser blocked copying. Press and hold the questions to copy them.';
      }
    });
    body.append(
      el('h3', { textContent: 'Ask the agent' }),
      el('ol', {}, ...questions.map((q) => el('li', { textContent: q }))),
      copy, status);
  }

  const link = location.protocol === 'https:' ? location.origin + location.pathname : '';
  $('share').href = `https://wa.me/?text=${encodeURIComponent(shareText(outcome, link))}`;
  result.hidden = false;
  result.focus({ preventScroll: true });
  result.scrollIntoView({ block: 'start' });
}

renderQuestions();
form.reset();
updateProgress();

$('scan').addEventListener('click', () => {
  result.hidden = true;
  runScan();
});
form.addEventListener('change', (event) => {
  // Once the renter picks an answer themselves, it is theirs, not the scan's.
  const note = event.target.closest('fieldset')?.querySelector('.found');
  if (note) note.hidden = true;
  result.hidden = true; // an old result must not sit under new answers
  updateProgress();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  renderResult();
});
$('restart').addEventListener('click', () => {
  form.reset();
  clearFound();
  result.hidden = true;
  $('scan-status').textContent = '';
  updateProgress();
  form.scrollIntoView({ block: 'start' });
  $('message').focus({ preventScroll: true });
});
