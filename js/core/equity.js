// Equity investors and the sale of the company (card: js/ui/finance.js, constants: EQUITY and EXIT in js/data/business.js).
// An investor buys a share of future profit: they take their share of every profitable month, until you buy them out.
const eqPct = () => sum(S.eq || [], e => e.pct);
const eqPrivate = () => sum((S.eq || []).filter(e => !e.ipo), e => e.pct); // public shareholders do not count against the private cap
const valuation = () => EQUITY.mult * monthlyRev() * 12; // a multiple of annual revenue
const eqOffer = pct => pct * valuation();
const investorShare = () => eqPct() * Math.max(0, S.ledger.rev - S.ledger.cost); // called from monthIncome(), billed with the month's costs
const buyoutCost = e => e.paid * EQUITY.buyback;
// the company's sale price: a multiple of the last 12 months' profit, and what you take home after investors and debt
const salePrice = () => EXIT.mult * Math.max(0, sum(S.history.slice(0, 12), h => h.rev - h.cost));
const saleNet = () => salePrice() * (1 - eqPct()) + S.money - S.debt;
const canSell = () => S.stage >= EXIT.stage && S.history.length >= 12 && !S.over;

Object.assign(A, {
  raise(pct) {
    pct = +pct;
    if (S.stage < EQUITY.stage || monthlyRev() <= 0 || eqPrivate() + pct > EQUITY.max + 1e-9) return;
    const cash = eqOffer(pct);
    S.money += cash; pop(cash); (S.eq ??= []).push({ pct, paid: cash });
    log(`An investor paid ${money(cash)} for ${pct * 100}% of your profit.`);
  },
  buyout(i) {
    const e = S.eq?.[i];
    if (!e || S.money < buyoutCost(e)) return;
    S.money -= buyoutCost(e); pop(-buyoutCost(e)); S.eq.splice(i, 1);
  },
  sell() {
    if (!canSell()) return;
    S.sold = { price: salePrice(), net: saleNet(), day: day() };
    S.over = true; speed = 0;
    log(`<span class="good">Sold:</span> the company went for ${money(salePrice())}; you take home ${money(saleNet())}.`);
  },
});

// ---- equipment financing: pay EQLOAN down on a server you build, spread the rest over EQLOAN.months at EQLOAN.apr ----
// The payment (principal and interest) is billed with the monthly costs. Only the cash paid up front is written off against tax at once; the payments are deducted as they are made.
const upCash = up => S.finEq ? up * (1 - EQLOAN.share) : up;
const eqPayment = amt => { const r = EQLOAN.apr / 12; return amt * r / (1 - (1 + r) ** -EQLOAN.months); };
const eqLoanAdd = amt => (S.eqLoans ??= []).push({ left: amt, pay: eqPayment(amt), n: EQLOAN.months });
const eqLoanPay = () => sum(S.eqLoans || [], l => l.pay);
const eqLoanOwed = () => sum(S.eqLoans || [], l => l.pay * l.n); // what is still to be paid (interest included)
function eqLoanMonth() { for (const l of S.eqLoans || []) l.n--; S.eqLoans = (S.eqLoans || []).filter(l => l.n > 0); }
A.finEq = () => { S.finEq = !S.finEq; };

// ---- IPO: once, at the top stage, sell IPO.pct of the company to the public at IPO.mult times a year's profit; public holders take their share like investors but cannot be bought out ----
const ipoPrice = () => IPO.pct * IPO.mult * Math.max(0, sum(S.history.slice(0, 12), h => h.rev - h.cost));
const canIpo = () => S.stage >= EXIT.stage && S.history.length >= 12 && !S.ipo && ipoPrice() >= IPO.min;
A.ipo = () => { if (!canIpo()) return; const cash = ipoPrice(); S.ipo = true; S.money += cash; pop(cash); (S.eq ??= []).push({ pct: IPO.pct, paid: cash, ipo: true }); log(`<span class="good">Listed:</span> the company went public and raised ${money(cash)}.`); };
