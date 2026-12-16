// GPU hosting nodes (data: js/data/gpu.js). S.gpu = { nodes: [{ loc: location id, d: day bought }], util }.
// shortcut: node revenue ignores location outages, add online(l) when GPU downtime should matter.
const gpuNodes = l => (S.gpu?.nodes ?? []).filter(n => n.loc === l.id);
const gpuW = l => gpuNodes(l).length * GPU.kw * 1000;
const gpuAge = n => (day() - n.d) / 360;
const gpuRate = n => GPU.rate * Math.max(GPU.floor, 1 - GPU.fade * gpuAge(n));
const gpuUtil = () => S.gpu?.util ?? GPU.mid;
const gpuNodeRev = n => GPU.gpus * 720 * gpuRate(n) * gpuUtil();
const gpuRev = () => sum(S.gpu?.nodes ?? [], gpuNodeRev);
const gpuNodeMo = n => GPU.kw * GPU.load * 720 * kwhPrice(S.locs.find(l => l.id === n.loc));
const gpuCost = () => sum(S.gpu?.nodes ?? [], gpuNodeMo);
const gpuResale = n => GPU.cost * Math.max(.1, GPU.resale - GPU.loss * gpuAge(n));
const gpuRoom = l => !building(l) && rackCap(l).w - rackUse(l).w >= GPU.kw * 1000;
function gpuDaily() {
  if (!S.gpu) return;
  S.gpu.util = clamp(gpuUtil() + (GPU.mid - gpuUtil()) * .02 + (Math.random() - .5) * .03, GPU.lo, GPU.hi);
}
Object.assign(A, {
  gpuBuy(i) {
    const l = S.locs[+i];
    if (S.stage < GPU.stage || !l || !gpuRoom(l) || S.money < GPU.cost) return;
    S.money -= GPU.cost; (S.gpu ??= { nodes: [], util: GPU.mid }).nodes.push({ loc: l.id, d: day() });
  },
  gpuSell(i) { const n = S.gpu?.nodes[+i]; if (!n) return; S.money += gpuResale(n); S.gpu.nodes.splice(+i, 1); },
});
