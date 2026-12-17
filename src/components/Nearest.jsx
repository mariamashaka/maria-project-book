import { count, daysLeft, nearest } from '../lib/model.js';

const when = (due) => {
  const d = daysLeft(due);
  if (d < 0) return `просрочено на ${-d} дн.`;
  if (d === 0) return 'сегодня';
  return d === 1 ? 'завтра' : `через ${d} дн.`;
};

export default function Nearest({ project, color, onToggle, onShow }) {
  const list = nearest(project);
  if (!list.length) return null;
  return (
    <div className="card nearest">
      <b>Ближайшие сроки</b>
      {list.map(({ node, path }) => {
        const c = count(node);
        return (
          <div key={node.id} className="noderow">
            {node.children?.length
              ? <b className="chev" style={{ color }}>{c.done}/{c.total}</b>
              : <button className="box" aria-pressed="false" aria-label={`Отметить: ${node.title}`} style={{ borderColor: color }} onClick={() => onToggle(node.id)} />}
            <button className="title" onClick={() => onShow(path, node.id)}>
              {node.title}
              <small className={daysLeft(node.due) < 0 ? 'late block' : 'block'}>
                {node.due.split('-').reverse().join('.')} · {when(node.due)}{path.length ? ` · ${path.map((n) => n.title).join(' → ')}` : ''}
              </small>
            </button>
          </div>
        );
      })}
    </div>
  );
}
