import { useState } from 'react';
import { money } from '../lib/budget.js';
import { percent, ratio, timeline } from '../lib/model.js';

const short = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('ru', { day: 'numeric', month: 'short' }).replace('.', '');

export default function Timeline({ project }) {
  const [picked, setPicked] = useState(null);
  const t = timeline(project);
  if (!t) return <p className="hint">Поставь финальный дедлайн (✎ вверху), и здесь появится линия с человечком.</p>;
  const color = t.late.length ? '#B3261E' : '#2E7D32';
  const status = t.late.length
    ? `Срок прошёл: ${t.late[0].title}, ${short(t.late[0].due)}`
    : t.pos >= 100 ? 'Проект закончен' : 'Всё в срок';

  // Подписи дат, которые налезли бы друг на друга, пропускаем (точка остаётся).
  let last = 0;
  const labels = t.marks.filter((m) => {
    if (m.at - last < 17 || 100 - m.at < 17) return false;
    last = m.at;
    return true;
  });

  // Монеты: к этой дате должна быть собрана сумма.
  const span = Math.max(Date.parse(project.deadline) - Date.parse(t.start), 86400000);
  const coins = (project.budget?.targets || []).map((c) => ({
    id: c.id, date: c.due, title: `Собрать ${money(c.amount)}`,
    at: Math.min(100, Math.max(0, ((Date.parse(c.due) - Date.parse(t.start)) / span) * 100)),
  }));

  // Нажатие на линию показывает ближайшие к пальцу даты (соседние — все сразу).
  const points = [
    ...t.marks.map((m) => ({ ...m, done: percent(ratio(project.children.find((n) => n.id === m.id))) })),
    ...coins,
    { id: 'end', at: 100, date: project.deadline, title: 'Финальный дедлайн' },
  ];
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    const nearest = Math.min(...points.map((p) => Math.abs(p.at - x)));
    setPicked(points.filter((p) => Math.abs(p.at - x) <= nearest + 4).map((p) => p.id));
  };

  return (
    <div className="card">
      <b style={{ color }}>{status}</b>
      <div className="line" onClick={pick} role="img" aria-label={`${status}. Пройдено ${Math.round(t.pos)}% пути`}>
        <div className="track" />
        <div className="track fill" style={{ width: `${Math.max(t.pos, t.late.length ? 2 : 0)}%`, background: color }} />
        <div className="now" style={{ left: `${t.now}%` }} />
        <svg className="runner" style={{ left: `${t.pos}%` }} width="30" height="34" viewBox="0 0 30 34" aria-hidden="true" fill="none" stroke="#4A2C20" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="19" cy="5" r="4" fill="#4A2C20" stroke="none" />
          <path d="M17 11 L13 21 M17 12 L10 13 L7 18 M17 13 L21 18 L27 17 M13 21 L20 25 L18 32 M13 21 L9 27 L2 28" />
        </svg>
        <i className="mark" style={{ left: 0 }} />
        {t.marks.map((m) => <i key={m.id} className="mark" style={{ left: `${m.at}%` }} />)}
        {coins.map((c) => <i key={c.id} className="coin" style={{ left: `${c.at}%` }} />)}
        <i className="mark end" style={{ left: '100%' }} />
        <span className="date first" style={{ left: 0 }}>{short(t.start)}</span>
        {labels.map((m) => <span key={m.id} className="date" style={{ left: `${m.at}%`, transform: 'translateX(-50%)' }}>{short(m.date)}</span>)}
        <span className="date last" style={{ right: 0 }}><b>{short(project.deadline)}</b></span>
        {t.now > 0 && t.now < 100 && <span className="today" style={{ left: `${t.now}%` }}>сегодня</span>}
      </div>
      {picked ? points.filter((p) => picked.includes(p.id)).map((p) => (
        <div key={p.id} className="row small" aria-live="polite">
          <b>{p.title}</b><span>{short(p.date)} {p.date.slice(0, 4)}{p.done === undefined ? '' : ` · ${p.done}%`}</span>
        </div>
      )) : <span className="small">Нажми на отметку, чтобы увидеть, что это.</span>}
    </div>
  );
}
