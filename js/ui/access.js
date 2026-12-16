// Accessibility: a colour-blind palette (blue/orange instead of green/red, plus a symbol on cost tiers). Per browser, not part of the save.
// The keyboard focus ring for every button lives in css/a11y.css.
const CB_KEY = 'mchost-cb';
const cbOn = () => localStorage.getItem(CB_KEY) === '1';
function applyCb() {
  document.body.classList.toggle('cb', cbOn());
  const b = document.querySelector('[data-act="cbMode"]');
  if (b) b.textContent = cbOn() ? 'On' : 'Off';
}
Object.assign(A, { cbMode() { localStorage.setItem(CB_KEY, cbOn() ? '0' : '1'); applyCb(); } });
applyCb();
