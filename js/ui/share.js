// Share a run: a short text summary copied to the clipboard (or shown to copy by hand when the browser refuses).
// Peak revenue is tracked each payday (S.peak), because the history only keeps 24 months.
function trackPeak(rev) { S.peak = Math.max(S.peak ?? 0, Math.round(rev)); S.peakCust = Math.max(S.peakCust ?? 0, S.customers.length); }
function shareText() {
  const peak = Math.max(S.peak ?? 0, Math.round(monthlyRev())), cust = Math.max(S.peakCust ?? 0, S.customers.length);
  return `${S.name}${S.sandbox ? ' (sandbox)' : ''} on BlockHost: day ${day()}, stage ${STAGES[S.stage].name}, peak revenue ${money(peak)}/mo, ${cust.toLocaleString()} customers, ${S.locs.length} location${S.locs.length === 1 ? "" : "s"}.`;
}
Object.assign(A, {
  share() {
    const t = shareText();
    const show = () => notice('Run summary', `Copy this text:<br><br><b translate="no">${esc(t)}</b>`);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(() => toast('Run summary copied to the clipboard', 'coin'), show);
    else show();
  },
});
