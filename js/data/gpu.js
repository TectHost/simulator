// GPU hosting, an optional late-game side business (Datacenter Operator+): rent out 8-GPU nodes by the GPU-hour, nothing to do with Minecraft.
// A node costs `cost`, draws `kw` and earns gpus x 720 h x rate x utilisation a month. The rate falls `fade` a year as newer cards ship (floor `floor` of the start rate).
// Utilisation wanders between `lo` and `hi` around `mid`. A sold node returns `resale` of its price minus `loss` a year, never under 10%.
const GPU = { stage: 3, cost: 96000, gpus: 8, kw: 6.5, load: .8, rate: 1.4, fade: .15, floor: .4, lo: .4, hi: .85, mid: .62, resale: .5, loss: .12 };
