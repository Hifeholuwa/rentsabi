// The phone menu. Without JavaScript the links simply stay visible.
const button = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');
const rest = document.querySelectorAll('main, footer, .skip');
const wide = matchMedia('(min-width: 861px)');

function setOpen(open) {
  button.setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('menu-open', open);
  for (const node of rest) node.inert = open;
}
button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
  setOpen(false);
  button.focus();
});
wide.addEventListener('change', () => setOpen(false));
