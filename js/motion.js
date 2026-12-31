// The hero story and the scroll animations. Decoration only: the check works without this file.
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
  for (const heading of document.querySelectorAll('.paste h2, .mid h2, .split h2, .read h1')) {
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

function countUp(node) {
  const [, before, number, after] = node.textContent.match(/^(\D*)(\d+)(\D*)$/) ?? [];
  if (!number || Number(number) < 2) return;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / 1400);
    node.textContent = before + Math.round(number * (1 - (1 - t) ** 4)) + after;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watch.unobserve(target);
      target.classList.add('in');
      if (target.matches('.stats div')) countUp(target.querySelector('dd'));
    }
}, { rootMargin: '0px 0px -8% 0px' });

/** Bring elements in as they scroll into view. */
export function reveal(nodes) {
  if (root.classList.contains('motion')) for (const node of nodes) watch.observe(node);
}

heroStory();
if (root.classList.contains('motion')) splitHeadings();
reveal(document.querySelectorAll('.words, .rise, .stats div, .cards > li, .links li, .foot-logo'));
