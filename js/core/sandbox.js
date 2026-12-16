// Sandbox mode (S.sandbox): chosen at New game. Unlimited money and no bankruptcy, for learning the systems.
// Sandbox runs must stay out of any score or leaderboard: check S.sandbox before ranking a game.
const SANDBOX_KEY = 'mchost-sandbox', SANDBOX_CASH = 5e6;
function sandboxStart() { // called when a company is founded
  if (localStorage.getItem(SANDBOX_KEY) !== '1') return;
  localStorage.removeItem(SANDBOX_KEY);
  S.sandbox = true; S.money = SANDBOX_CASH;
}
function sandboxDaily() { if (S.sandbox && S.money < SANDBOX_CASH) S.money = SANDBOX_CASH; }
