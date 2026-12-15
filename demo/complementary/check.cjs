const assert = require('node:assert/strict');
const {slots, solve, matching} = require('./dispatch.js');
const cases = [null, ...slots];
for (const t of cases) for (const d of cases) for (const g of cases) {
  const visible = [t, d, g];
  const {total, best, counts} = matching(visible);
  assert.equal(total, 8 ** visible.filter(v => v === null).length);
  if (total === 1) {
    const {fees, routes, winner} = solve(t, d, g);
    const target = (fees.indexOf(Math.min(...fees)) + 8 - d) % 8;
    assert.deepEqual(routes.filter(r => r.time === target), [winner]);
    assert.equal(counts[winner.carrier], 1);
  } else {
    assert.equal(best * 8, total);
    assert.ok(Object.values(counts).every(v => v === best));
  }
}
console.log('Verified all 512 scenarios and 217 partially or fully hidden views.');
