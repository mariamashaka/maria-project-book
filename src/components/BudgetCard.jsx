import { money, range, summary } from '../lib/budget.js';

export default function BudgetCard({ project }) {
  if (!project.budget) return <a className="add link" href={`#b/${project.id}`}>+ бюджет</a>;
  const s = summary(project.budget);
  const line = (name, value) => <span className="row"><span>{name}</span><b>{value}</b></span>;
  return (
    <a className="card" href={`#b/${project.id}`}>
      <span className="row"><b>Бюджет</b><span className="small">подробнее →</span></span>
      {line('Оценка', range(s.estimate))}
      {project.budget.mode === 'collect' ? (
        <>
          {line('Собрано', money(s.got))}
          {s.spent > 0 && line('На руках', money(s.hand))}
          {s.estimate && line(s.high > s.low ? 'Не хватает, от и до' : 'Не хватает', s.high > s.low ? `${money(s.needLow)} – ${money(s.needHigh)}` : money(s.needLow))}
        </>
      ) : (
        <>
          {line('Потрачено', money(s.spent))}
          {s.got > 0 && line('Ещё не вернули', money(Math.max(s.spent - s.got, 0)))}
          {s.free > 0 && line('Помощь бесплатно', money(s.free))}
        </>
      )}
    </a>
  );
}
