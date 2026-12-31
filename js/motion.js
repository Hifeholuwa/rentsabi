// The hero story and the scroll animations. Decoration only: the check works without this file.
import { phone, scenes } from './swipe.js';

const root = document.documentElement;

function heroStory() {
  const hero = document.querySelector('.hero');
  const video = hero?.querySelector('video');
  if (!video) return;
  const lines = [...hero.querySelectorAll('.story p')];
  const skip = hero.querySelector('.skip-story');
  let timer;
  let stall;

  const showLine = (index) => {
    lines.forEach((line, i) => line.classList.toggle('on', i === index));
    hero.dataset.beat = index;
  };
  const end = () => {
    clearTimeout(timer);
    clearTimeout(stall);
    video.pause();
    hero.dataset.state = 'end';
    skip.textContent = 'Replay the story';
  };
  const play = () => {
    clearTimeout(timer);
    clearTimeout(stall);
    hero.dataset.state = 'story';
    skip.textContent = 'Skip the story';
    showLine(0);
    video.preload = 'auto';
    video.currentTime = 0;
    video.playbackRate = 0.75; // slow enough to read each line
    // Hold the opening picture while "Story, story!" is read.
    timer = setTimeout(() => video.play().catch(end), 1800);
    // On a bad connection, don't keep people waiting for a cartoon.
    stall = setTimeout(() => { if (video.currentTime < 0.1) end(); }, 8000);
  };

  // Follow the film frame by frame so each line lands with its moment.
  const follow = () => {
    if (hero.dataset.state !== 'story') return;
    const beat = lines.findLastIndex((line) => video.currentTime >= Number(line.dataset.at));
    if (beat !== Number(hero.dataset.beat)) showLine(beat);
    requestAnimationFrame(follow);
  };
  video.addEventListener('playing', follow);
  video.addEventListener('ended', end);
  video.addEventListener('error', end);
  skip.addEventListener('click', () => (hero.dataset.state === 'story' ? end() : play()));
  // Keyboard users who reach the button should be able to see it.
  hero.querySelector('.cta').addEventListener('focus', end);

  skip.hidden = false;
  hero.dataset.on = '';
  if (root.classList.contains('film')) play();
  else end();
}

function splitHeadings() {
  for (const heading of document.querySelectorAll('.why h2, .paste h2, .mid h2, .split h2, .read h1')) {
    let n = 0;
    for (const node of [...heading.childNodes]) {
      const host = node.nodeType === Node.TEXT_NODE ? node : node.firstChild;
      if (host?.nodeType !== Node.TEXT_NODE) continue;
      const parts = host.data.split(/(\s+)/).map((part) => {
        if (!part.trim()) return part;
        const word = document.createElement('span');
        const inner = document.createElement('span');
        word.className = 'word';
        inner.textContent = part;
        inner.style.setProperty('--n', n++);
        word.append(inner);
        return word;
      });
      host.replaceWith(...parts);
    }
    heading.classList.add('words');
  }
}

/** The big lines: each one arrives whole and holds for a full screen of scrolling. */
function shout() {
  const section = document.querySelector('.shout');
  if (!section) return;
  const scene = scenes(section, 3);
  let queued = false;
  const update = () => {
    queued = false;
    const { top, height } = section.getBoundingClientRect();
    if (phone.matches) {
      section.dataset.line = top > innerHeight * 0.55 ? '' : scene();
      return;
    }
    const p = -top / (height - innerHeight);
    section.dataset.line = top > innerHeight * 0.55 ? '' : p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
  };
  addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }, { passive: true });
  addEventListener('resize', update);
  section.classList.add('live');
  update();
}

/** The case story: the section stays put while scrolling moves it from one fact to the next. */
function caseStory() {
  const section = document.querySelector('.case');
  if (!section) return;
  const crowd = [...section.querySelectorAll('.crowd i')];
  const people = document.getElementById('crowd-n');
  const lost = document.getElementById('lost-n');
  const part = (value, from, to) => Math.max(0, Math.min(1, (value - from) / (to - from)));
  const scene = scenes(section, 3);
  const draw = (p) => {
    section.style.setProperty('--p', p.toFixed(3));
    const paid = Math.max(1, Math.round(part(p, 0.3, 0.6) * 13));
    people.textContent = paid;
    crowd.forEach((person, i) => person.classList.toggle('paid', i < paid));
    lost.textContent = Math.round(part(p, 0.66, 0.86) * 35);
  };
  // On a phone a swipe picks the scene, then the numbers count up by themselves.
  const HOLD = [0, 0.62, 0.9];
  let at = 0;
  let running = 0;
  const playTo = (goal) => {
    cancelAnimationFrame(running);
    const from = at;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 1100);
      at = from + (goal - from) * t;
      draw(at);
      if (t < 1) running = requestAnimationFrame(step);
    };
    running = requestAnimationFrame(step);
  };
  let queued = false;
  const update = () => {
    queued = false;
    const { top, height } = section.getBoundingClientRect();
    if (top > innerHeight || top + height < 0) return;
    if (phone.matches) {
      const beat = String(scene());
      if (section.dataset.beat === beat) return;
      section.dataset.beat = beat;
      playTo(HOLD[beat]);
      return;
    }
    const p = part(-top, 0, height - innerHeight);
    section.dataset.beat = p < 0.27 ? 0 : p < 0.68 ? 1 : 2;
    draw(p);
  };
  addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }, { passive: true });
  addEventListener('resize', update);
  section.classList.add('live');
  update();
}

const watch = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    watch.unobserve(target);
    target.classList.add('in');
  }
}, { rootMargin: '0px 0px -8% 0px' });

/** Bring elements in as they scroll into view. */
export function reveal(nodes) {
  if (root.classList.contains('motion')) for (const node of nodes) watch.observe(node);
}

heroStory();
if (root.classList.contains('motion')) {
  splitHeadings();
  shout();
  caseStory();
}
reveal(document.querySelectorAll('.words, .rise, .cards > li, .links li, .foot-logo'));
