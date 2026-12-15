// Authored illustration. No benchmark data, identifiers or answer files.
const dispatch = (() => {
  const slots = Array.from({length: 8}, (_, i) => i);
  const carriers = [...'ABCDEFGH'];
  const hubs = [5, 3, 8, 2, 7, 1, 6, 4];
  const transit = [3, 6, 0, 4, 2, 7, 1, 5];
  const rates = [52, 38, 67, 49, 24, 75, 41, 63];

  function solve(table, delay, graph) {
    const fees = slots.map(i => rates[(i + 8 - table) % 8]);
    const routes = carriers.map((carrier, i) => {
      const hub = hubs[i];
      const time = (transit[hub - 1] + graph) % 8;
      const arrival = (time + delay) % 8;
      return {carrier, hub, time, arrival, fee: fees[arrival]};
    });
    const winner = routes.reduce((a, b) => a.fee < b.fee ? a : b);
    return {fees, delay, routes, winner};
  }

  // Each of the three selectors is injective in its displayed evidence.
  function matching([table, delay, graph]) {
    const counts = Object.fromEntries(carriers.map(c => [c, 0]));
    const values = v => v === null ? slots : [v];
    let total = 0;
    for (const t of values(table)) for (const d of values(delay)) for (const g of values(graph)) {
      counts[solve(t, d, g).winner.carrier]++;
      total++;
    }
    return {counts, total, best: Math.max(...Object.values(counts))};
  }
  return {slots, carriers, solve, matching};
})();
if (typeof module !== 'undefined') module.exports = dispatch;
