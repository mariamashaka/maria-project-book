import TopBar from './TopBar.jsx';
import { percent, projectRatio } from '../lib/model.js';

export default function Years({ book }) {
  const { projects, spheres } = book.data;
  const first = new Date().getFullYear();
  const yearOf = (p) => (p.deadline ? p.deadline.slice(0, 4) : p.year || '');
  const years = [...new Set([...Array.from({ length: 6 }, (_, i) => String(first + i)), ...projects.map(yearOf).filter(Boolean)])].sort();
  const card = (p) => {
    const color = spheres.find((s) => s.id === p.sphere)?.color || '#0B6E69';
    const r = percent(projectRatio(p));
    return (
      <a key={p.id} className="card" href={`#p/${p.id}`}>
        <span className="row"><b>{p.title}</b><b style={{ color }}>{r}%</b></span>
        <span className="bar"><i style={{ width: `${r}%`, background: color }} /></span>
      </a>
    );
  };
  const none = projects.filter((p) => !yearOf(p));
  return (
    <>
      <TopBar title="Годы" />
      <main>
        {years.map((y) => {
          const list = projects.filter((p) => yearOf(p) === y);
          return <section key={y}><h2>{y}</h2>{list.length ? list.map(card) : <p className="hint">пока пусто</p>}</section>;
        })}
        {none.length > 0 && <section><h2>Без срока</h2>{none.map(card)}</section>}
      </main>
    </>
  );
}
