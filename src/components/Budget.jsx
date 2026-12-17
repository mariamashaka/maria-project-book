import { useState } from 'react';
import { emptyBudget, expenseCsv, money, planOf, range, spentOn, summary, toNumber } from '../lib/budget.js';
import { mapNode, ordered, today, uid } from '../lib/model.js';
import Sheet from './Sheet.jsx';

const ru = (d) => d.split('-').reverse().join('.');
const monthName = (m) => new Date(`${m}-15T12:00:00`).toLocaleDateString('ru', { month: 'long', year: 'numeric' });

const flat = (nodes, depth = 0) => nodes.flatMap((n) => [{ node: n, depth }, ...flat(n.children || [], depth + 1)]);

export default function Budget({ book, project }) {
  const [form, setForm] = useState(null); // { kind, item }
  const update = (fn) => book.change((d) => ({ ...d, projects: d.projects.map((p) => (p.id === project.id ? fn(p) : p)) }));
  const setBudget = (fn) => update((p) => ({ ...p, budget: fn(p.budget) }));
  const b = project.budget;

  const header = (
    <header>
      <a href={`#p/${project.id}`} className="back">← {project.title}</a>
      <h1>Бюджет</h1>
    </header>
  );

  if (!b) {
    return (
      <>
        {header}
        <main>
          <p>Как идут деньги в этом проекте?</p>
          <button onClick={() => update((p) => ({ ...p, budget: emptyBudget('own') }))}>Трачу свои (потом могут вернуть)</button>
          <button onClick={() => update((p) => ({ ...p, budget: emptyBudget('collect') }))}>Сначала коплю, потом трачу</button>
        </main>
      </>
    );
  }

  const s = summary(b);
  const collect = b.mode === 'collect';
  const line = (name, value) => <span className="row"><span>{name}</span><b>{value}</b></span>;
  const items = flat(project.children);
  const titleOf = (id) => items.find((x) => x.node.id === id)?.node.title || 'весь проект';
  const planned = project.children.reduce((a, n) => a + planOf(n), 0);
  const expenses = [...b.expenses].sort((x, y) => y.date.localeCompare(x.date));

  return (
    <>
      {header}
      <main>
        <div className="card nearest">
          {line('Оценка сейчас', range(s.estimate))}
          {b.estimates.length > 1 && line('Была вначале', range(s.first))}
          {line('Начало', s.start ? `примерно ${monthName(s.start.month)}` : '—')}
          {collect && line('Собрано', money(s.got))}
          {line('Потрачено', money(s.spent))}
          {collect && line('На руках', money(s.hand))}
          {collect && s.estimate && line('Не хватает до нижней', money(s.needLow))}
          {collect && s.high > s.low && line('Не хватает до верхней', money(s.needHigh))}
          {collect && s.months && s.needHigh > 0 && line(`В месяц (осталось ${s.months} мес.)`, s.high > s.low ? `${money(s.monthLow)} – ${money(s.monthHigh)}` : money(s.monthLow))}
          {!collect && s.estimate && line(s.spent > s.low ? 'Сверх нижней оценки' : 'Осталось по оценке', money(Math.abs(s.low - s.spent)))}
          {!collect && s.got > 0 && line('Вернули', money(s.got))}
          {!collect && s.got > 0 && line('Ещё не вернули', money(Math.max(s.spent - s.got, 0)))}
          {s.free > 0 && line('Помощь бесплатно (стоила бы)', money(s.free))}
        </div>

        <button className="primary" onClick={() => setForm({ kind: 'expense' })}>+ трата или бесплатная помощь</button>
        <button onClick={() => setForm({ kind: 'income' })}>{collect ? '+ поступление' : '+ мне вернули'}</button>
        <div className="row">
          <button onClick={() => setForm({ kind: 'estimate' })}>Изменить оценку</button>
          <button onClick={() => setForm({ kind: 'start' })}>Изменить начало</button>
        </div>
        {collect && <button onClick={() => setForm({ kind: 'target' })}>+ собрать к дате</button>}

        {b.targets.length > 0 && <h2>Собрать к дате</h2>}
        {[...b.targets].sort((x, y) => x.due.localeCompare(y.due)).map((t) => (
          <button key={t.id} className="card entry" onClick={() => setForm({ kind: 'target', item: t })}>
            {line(`к ${ru(t.due)}`, money(t.amount))}
            <span className="small">{s.got >= t.amount ? 'собрано' : `не хватает ${money(t.amount - s.got)}`}</span>
          </button>
        ))}

        {items.length > 0 && <h2>По этапам: план и факт</h2>}
        {items.length > 0 && <p className="hint">Нажми на пункт, чтобы поставить план.{planned > 0 ? ` Всего по плану ${money(planned)}.` : ''}</p>}
        {ordered(project.children, book.data.sortByDate ?? true).map((top) => (
          <div key={top.id} className="card">
            {flat([top]).map(({ node, depth }) => {
              const plan = planOf(node);
              const fact = spentOn(b, node);
              return (
                <button key={node.id} className="entry plain" style={{ paddingLeft: depth * 16 }} onClick={() => setForm({ kind: 'plan', item: node })}>
                  <b>{node.title}</b>
                  <span className="small">
                    план {plan ? money(plan) : '—'} · вышло {money(fact)}
                    {plan > 0 && fact > plan ? ` · +${money(fact - plan)}` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        ))}

        <h2>Траты</h2>
        {!expenses.length && <p className="hint">пока пусто</p>}
        {expenses.map((x) => (
          <button key={x.id} className="card entry" onClick={() => setForm({ kind: 'expense', item: x })}>
            {line(x.what || (x.free ? 'Помощь' : 'Трата'), x.free ? (x.amount ? `бесплатно (${money(x.amount)})` : 'бесплатно') : money(x.amount))}
            <span className="small">{ru(x.date)}{x.to ? ` · ${x.to}` : ''} · {titleOf(x.nodeId)}{x.rework ? ' · переделка' : ''}</span>
          </button>
        ))}
        {expenses.length > 0 && (
          <button onClick={() => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([expenseCsv(project)], { type: 'text/csv;charset=utf-8' }));
            a.download = `expenses-${today()}.csv`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}>Скачать расходы таблицей (для гранта)</button>
        )}

        {b.incomes.length > 0 && <h2>{collect ? 'Поступления' : 'Возвраты'}</h2>}
        {[...b.incomes].sort((x, y) => y.date.localeCompare(x.date)).map((x) => (
          <button key={x.id} className="card entry" onClick={() => setForm({ kind: 'income', item: x })}>
            {line(x.note || 'Поступление', money(x.amount))}
            <span className="small">{ru(x.date)}</span>
          </button>
        ))}

        {(b.estimates.length > 0 || b.starts.length > 0) && <h2>Как менялось</h2>}
        {b.estimates.map((e) => <span key={e.id} className="small">{ru(e.date)}: оценка {range(e)}{e.reason ? ` (${e.reason})` : ''}</span>)}
        {b.starts.map((e) => <span key={e.id} className="small">{ru(e.date)}: начало {monthName(e.month)}{e.reason ? ` (${e.reason})` : ''}</span>)}

        <button className="danger" onClick={() => window.confirm('Удалить весь бюджет этого проекта?') && update((p) => ({ ...p, budget: null }))}>Убрать бюджет</button>
      </main>

      {form && <BudgetForm {...form} items={items} last={s} onClose={() => setForm(null)}
        onSave={(value) => {
          const { kind, item } = form;
          if (kind === 'plan') update((p) => ({ ...p, children: mapNode(p.children, item.id, (n) => ({ ...n, plan: value.plan })) }));
          else {
            const key = { expense: 'expenses', income: 'incomes', target: 'targets', estimate: 'estimates', start: 'starts' }[kind];
            setBudget((bud) => ({
              ...bud,
              [key]: item ? bud[key].map((x) => (x.id === item.id ? { ...x, ...value } : x)) : [...bud[key], { id: uid(), date: today(), ...value }],
            }));
          }
          setForm(null);
        }}
        onDelete={() => {
          const key = { expense: 'expenses', income: 'incomes', target: 'targets' }[form.kind];
          if (!window.confirm('Удалить эту запись?')) return;
          setBudget((bud) => ({ ...bud, [key]: bud[key].filter((x) => x.id !== form.item.id) }));
          setForm(null);
        }} />}
    </>
  );
}

const TITLES = { expense: 'Трата', income: 'Поступление', target: 'Собрать к дате', estimate: 'Новая оценка', start: 'Когда начнётся', plan: 'План по пункту' };

function BudgetForm({ kind, item, items, last, onSave, onClose, onDelete }) {
  const [f, setF] = useState(() => ({
    amount: item?.amount || '', date: item?.date || today(), due: item?.due || '', note: item?.note || '',
    to: item?.to || '', what: item?.what || '', nodeId: item?.nodeId || '', free: !!item?.free, rework: !!item?.rework,
    min: kind === 'estimate' ? last.estimate?.min || '' : '', max: kind === 'estimate' ? last.estimate?.max || '' : '',
    month: last.start?.month || '', reason: '', plan: item?.plan || '',
  }));
  const field = (name) => ({ value: f[name], onChange: (e) => setF({ ...f, [name]: e.target.value }) });
  const check = (name) => ({ type: 'checkbox', checked: f[name], onChange: (e) => setF({ ...f, [name]: e.target.checked }) });
  const sum = (name, label) => <label>{label}<input inputMode="numeric" {...field(name)} /></label>;

  const submit = () => {
    const amount = toNumber(f.amount);
    if (kind === 'expense') {
      if (!amount && !f.free) return window.alert('Впиши сумму.');
      if (!f.date) return window.alert('Впиши дату.');
      return onSave({ amount, date: f.date, to: f.to.trim(), what: f.what.trim(), nodeId: f.nodeId, free: f.free, rework: f.rework });
    }
    if (kind === 'income') return amount && f.date ? onSave({ amount, date: f.date, note: f.note.trim() }) : window.alert('Впиши сумму и дату.');
    if (kind === 'target') return amount && f.due ? onSave({ amount, due: f.due }) : window.alert('Впиши сумму и дату.');
    if (kind === 'estimate') {
      const min = toNumber(f.min);
      if (!min) return window.alert('Впиши сумму «от».');
      return onSave({ min, max: Math.max(toNumber(f.max), min), reason: f.reason.trim() });
    }
    if (kind === 'start') return f.month ? onSave({ month: f.month, reason: f.reason.trim() }) : window.alert('Выбери месяц.');
    return onSave({ plan: toNumber(f.plan) });
  };

  return (
    <Sheet title={kind === 'plan' ? `План: ${item.title}` : TITLES[kind]} onClose={onClose} onSubmit={submit}>
      {kind === 'expense' && (
        <>
          <label className="check"><input {...check('free')} />Сделали бесплатно</label>
          {sum('amount', f.free ? 'Сколько стоило бы (можно не писать)' : 'Сумма, шиллинги')}
          <label>{f.free ? 'Кто помог' : 'Кому'}<input {...field('to')} /></label>
          <label>За что<input {...field('what')} /></label>
          <label>Этап или задача<select {...field('nodeId')}>
            <option value="">весь проект</option>
            {items.map(({ node, depth }) => <option key={node.id} value={node.id}>{'— '.repeat(depth)}{node.title}</option>)}
          </select></label>
          <label>Дата<input type="date" {...field('date')} /></label>
          <label className="check"><input {...check('rework')} />Переделка</label>
        </>
      )}
      {kind === 'income' && (
        <>
          {sum('amount', 'Сумма, шиллинги')}
          <label>Откуда<input {...field('note')} /></label>
          <label>Дата<input type="date" {...field('date')} /></label>
        </>
      )}
      {kind === 'target' && (
        <>
          {sum('amount', 'Сколько всего должно быть собрано')}
          <label>К какой дате<input type="date" {...field('due')} /></label>
        </>
      )}
      {kind === 'estimate' && (
        <>
          {sum('min', 'От, шиллинги')}
          {sum('max', 'До (если вилка)')}
          <label>Почему такая цифра<input placeholder="например: сказал врач" {...field('reason')} /></label>
        </>
      )}
      {kind === 'start' && (
        <>
          <label>Примерный месяц<input type="month" {...field('month')} /></label>
          <label>Почему<input {...field('reason')} /></label>
        </>
      )}
      {kind === 'plan' && (item.children?.length && items.some(({ node }) => node.id === item.id && node.children.some((c) => planOf(c)))
        ? <p className="hint">План этого пункта складывается из планов подпунктов.</p>
        : sum('plan', 'План, шиллинги'))}
      {item && ['expense', 'income', 'target'].includes(kind) && <button type="button" className="danger" onClick={onDelete}>Удалить запись</button>}
    </Sheet>
  );
}
