import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyBudget, summary, planOf, spentOn, openTargets, expenseCsv, toNumber } from '../src/lib/budget.js';

test('копим: вилка, нехватка и сумма в месяц', () => {
  const b = emptyBudget('collect');
  b.estimates.push({ min: 5000000, max: 8000000 });
  b.starts.push({ month: '2027-02' });
  b.incomes.push({ amount: 1000000 });
  const s = summary(b, '2026-12-17');
  assert.deepEqual([s.needLow, s.needHigh, s.months, s.monthHigh], [4000000, 7000000, 2, 3500000]);
});
test('бесплатная помощь не считается тратой, суммы по этапам идут вверх', () => {
  const node = { id: 'a', plan: 999, children: [{ id: 'b', plan: 100 }, { id: 'c', plan: 200 }] };
  const b = emptyBudget('own');
  b.expenses.push({ amount: 500, nodeId: 'b' }, { amount: 300, nodeId: 'c', free: true });
  assert.equal(planOf(node), 300);
  assert.equal(spentOn(b, node), 500);
  assert.equal(summary(b).free, 300);
});
test('цели сбора, разбор суммы и отчёт', () => {
  const b = emptyBudget('collect');
  b.targets.push({ id: 't', amount: 100, due: '2027-01-01' });
  b.incomes.push({ amount: 40 });
  assert.equal(openTargets(b)[0].missing, 60);
  assert.equal(toNumber('2 000 000'), 2000000);
  b.expenses.push({ date: '2026-12-01', amount: 5, to: '=x', what: 'a"b', nodeId: '' });
  const csv = expenseCsv({ children: [], budget: b });
  assert.ok(csv.includes('"Amount paid (TZS)"') && csv.includes(`"'=x"`) && csv.includes('"a""b"'));
});
