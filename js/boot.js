// Runs before the page paints. Without it, everything shows in its finished state.
document.documentElement.classList.add('js');
{
  const net = navigator.connection;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saving = net?.saveData || /2g/.test(net?.effectiveType ?? '');
  // The hero film is skipped for people who turned motion off or are saving data.
  if (!calm && !saving) document.documentElement.classList.add('film');
  if (!calm) document.documentElement.classList.add('motion');
}
