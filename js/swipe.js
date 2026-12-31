// Phones: one swipe moves one scene. Each scene gets a stop to land on. Desktop scrolling is not touched.
export const phone = matchMedia('(max-width: 860px), (pointer: coarse)');

/** Add the stops, and return a function that says which scene is showing. */
export function scenes(section, count) {
  const stops = Array.from({ length: count }, (_, i) => {
    const stop = document.createElement('i');
    stop.className = 'stop';
    stop.setAttribute('aria-hidden', 'true');
    stop.style.setProperty('--i', i);
    return stop;
  });
  section.style.setProperty('--scenes', count);
  section.classList.add('scenes');
  section.append(...stops);
  // Change halfway between two stops, so the new scene appears during the swipe.
  return () => Math.max(0, Math.min(count - 1, Math.round(-section.getBoundingClientRect().top / stops[1].offsetTop)));
}

// Any upward or downward flick, short or long, moves one scene. Taps, sideways swipes,
// pinching and the long sections of the page keep working the normal way.
if (document.documentElement.classList.contains('motion')) {
  const FLICK = 24; // px
  let places = [];
  let goal = null; // where a move is heading, so quick swipes in a row are not lost
  let touch = null;
  let last = scrollY;
  let down = true;
  let swiped = false;
  let timer;
  const topOf = (node) => node.getBoundingClientRect().top;
  const find = () => { places = [...document.querySelectorAll('.stop, [data-stop]')].sort((a, b) => topOf(a) - topOf(b)); };

  /** The next scene that way, if it is within one screen. Otherwise the page scrolls normally. */
  const neighbour = (step) => {
    const from = goal ? topOf(goal) : 0;
    const gap = (node) => (topOf(node) - from) * step;
    const to = (step > 0 ? places : [...places].reverse()).find((node) => gap(node) > 3);
    return to && gap(to) <= innerHeight * 1.02 ? to : null;
  };
  const move = (node) => {
    goal = node;
    scrollBy({ top: topOf(node), behavior: 'smooth' });
  };

  addEventListener('touchstart', (event) => {
    if (!phone.matches || event.touches.length > 1) { touch = null; return; }
    find();
    touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, dy: 0, to: undefined };
  }, { passive: true });
  addEventListener('touchmove', (event) => {
    swiped = true;
    if (!touch) return;
    const dy = touch.y - event.touches[0].clientY;
    if (touch.to === undefined) {
      const dx = touch.x - event.touches[0].clientX;
      if (!dx && !dy) return;
      touch.to = event.touches.length === 1 && event.cancelable && Math.abs(dy) > Math.abs(dx) ? neighbour(dy > 0 ? 1 : -1) : null;
      touch.way = Math.sign(dy);
    }
    if (!touch.to) return;
    event.preventDefault();
    touch.dy = dy;
  }, { passive: false });
  addEventListener('touchend', (event) => {
    if (touch?.to && touch.dy * touch.way > FLICK) move(touch.to);
    if (!event.touches.length) touch = null;
    wait();
  }, { passive: true });
  addEventListener('touchcancel', () => { touch = null; wait(); }, { passive: true });

  // Coming back up from a long section can stop between two scenes. Finish that move.
  const settle = () => {
    goal = null;
    if (touch || !swiped || !phone.matches) return;
    swiped = false;
    find();
    const next = places.findIndex((node) => topOf(node) > 3);
    if (next < 1 || topOf(places[next - 1]) > -3) return;
    if (topOf(places[next]) - topOf(places[next - 1]) > innerHeight * 1.02) return;
    move(places[down ? next : next - 1]);
  };
  function wait() {
    clearTimeout(timer);
    timer = setTimeout(settle, 140);
  }
  addEventListener('scroll', () => {
    if (scrollY !== last) down = scrollY > last;
    last = scrollY;
    wait();
  }, { passive: true });
}
