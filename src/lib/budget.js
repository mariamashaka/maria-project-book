import { today } from './model.js';

const kids = (n) => n.children || [];
const total = (list) => list.reduce((a, x) => a + (x.amount || 0), 0);

export const emptyBudget = (mode) => ({ mode, estimates: [], starts: [], incomes: [], expenses: [], targets: [] });

export const money = (n) => Math.round(n || 0).toLocaleString('ru-RU');
export const toNumber = (s) => Number(String(s).replace(/\D/g, '')) || 0;
export const range = (e) => (!e || !e.min ? '—' : e.max > e.min ? `${money(e.min)} – ${money(e.max)}` : money(e.min));

export function summary(budget, now = today()) {
  const estimate = budget.estimates.at(-1) || null;
  const start = budget.starts.at(-1) || null; // { month: 'ГГГГ-ММ' }
  const spent = total(budget.expenses.filter((x) => !x.free));
  const free = total(budget.expenses.filter((x) => x.free));
  const got = total(budget.incomes);
  const low = estimate?.min || 0;
  const high = Math.max(estimate?.max || 0, low);
  let months = null;
  if (start?.month) {
    const [y, m] = start.month.split('-').map(Number);
    const [ny, nm] = now.split('-').map(Number);
    months = Math.max((y - ny) * 12 + (m - nm), 1);
  }
  const needLow = Math.max(low - got, 0);
  const needHigh = Math.max(high - got, 0);
  return {
    estimate, first: budget.estimates[0] || null, start, months, spent, free, got,
    hand: got - spent, low, high, needLow, needHigh,
    monthLow: months && Math.ceil(needLow / months), monthHigh: months && Math.ceil(needHigh / months),
  };
}

// План пункта: сумма планов подпунктов, а если их нет — свой.
export function planOf(node) {
  const inner = kids(node).reduce((a, c) => a + planOf(c), 0);
  return inner || node.plan || 0;
}

export const idsIn = (node) => [node.id, ...kids(node).flatMap(idsIn)];

export function spentOn(budget, node) {
  const ids = new Set(idsIn(node));
  return total(budget.expenses.filter((x) => !x.free && ids.has(x.nodeId)));
}

// Сколько должно быть собрано к сроку и сколько не хватает.
export const openTargets = (budget) => {
  const got = total(budget?.incomes || []);
  return (budget?.targets || []).filter((t) => got < t.amount).map((t) => ({ ...t, missing: t.amount - got }));
};

// Отчёт о расходах для гранта: уходит наружу, поэтому заголовки английские.
export function expenseCsv(project) {
  const names = {};
  const walk = (nodes) => nodes.forEach((n) => { names[n.id] = n.title; walk(kids(n)); });
  walk(kids(project));
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // чтобы таблица не приняла текст за формулу
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [...project.budget.expenses].sort((a, b) => a.date.localeCompare(b.date)).map((x) => [
    x.date, x.free ? 0 : x.amount, x.free ? x.amount : 0, x.to, x.what, names[x.nodeId] || '', x.rework ? 'yes' : '',
  ]);
  const head = ['Date', 'Amount paid (TZS)', 'In-kind value (TZS)', 'Paid to / contributed by', 'Description', 'Stage', 'Rework'];
  return `\ufeff${[head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}`;
}
