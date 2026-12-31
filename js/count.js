// Counts how often the site is used. It sends one word from this list and nothing else.
// People whose browser asks not to be tracked are not counted at all.
export const SITE = 'rentsabi';
export const EVENTS = ['open', 'message', 'high', 'caution', 'few'];

export function tell(event) {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || navigator.webdriver) return;
  navigator.sendBeacon?.('/api/count', event);
}

/** One count per visit: not for a refresh, the back button or a link inside the site. */
export function countVisit() {
  const [page] = performance.getEntriesByType('navigation');
  if (page && page.type !== 'navigate') return;
  tell('open');
}
