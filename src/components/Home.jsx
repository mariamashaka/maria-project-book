import TopBar from './TopBar.jsx';
import { useRef, useState } from 'react';
import { percent, projectRatio, stuck, overdue, today, uid } from '../lib/model.js';
import ProjectForm from './ProjectForm.jsx';

export default function Home({ book }) {
  const { spheres, projects } = book.data;
  const [adding, setAdding] = useState(null);
  const [dragging, setDragging] = useState(null);
  const over = useRef(null);

  // Перетаскивание за ручку: работает и пальцем, и мышью.
  const move = (e) => {
    if (!dragging) return;
    if (e.clientY < 80) window.scrollBy(0, -12);
    if (e.clientY > window.innerHeight - 120) window.scrollBy(0, 12);
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const card = el?.closest('[data-project]')?.dataset.project;
    const sphere = el?.closest('[data-sphere]')?.dataset.sphere;
    const target = `${card}|${sphere}`;
    if (!sphere || card === dragging || target === over.current) return;
    over.current = target;
    book.change((d) => {
      const list = [...d.projects];
      const from = list.findIndex((p) => p.id === dragging);
      const to = list.findIndex((p) => p.id === card);
      const [item] = list.splice(from, 1);
      list.splice(to < 0 ? list.length : to, 0, { ...item, sphere });
      return { ...d, projects: list };
    });
  };
  const drop = () => { setDragging(null); over.current = null; };

  const known = new Set(spheres.map((s) => s.id));

  return (
    <>
      <TopBar title="Мои проекты" />
      <main>
        {spheres.map((s, i) => (
          <section key={s.id} data-sphere={s.id}>
            <h2><span className="dot" style={{ background: s.color }} />{s.name}</h2>
            {projects.filter((p) => p.sphere === s.id || (i === 0 && !known.has(p.sphere))).map((p) => {
              const r = percent(projectRatio(p));
              const late = overdue(p, today());
              return (
                <div key={p.id} data-project={p.id} className={`card project ${dragging === p.id ? 'dragging' : ''}`}>
                  <button className="handle" aria-label={`Перетащить: ${p.title}`}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(p.id); }}
                    onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>⠿</button>
                  <a href={`#p/${p.id}`}>
                    <span className="row"><b>{p.title} {p.free && <span className="tag free">бесплатно ♡</span>}</b><b style={{ color: s.color }}>{r}%</b></span>
                    <span className="bar"><i style={{ width: `${r}%`, background: s.color }} /></span>
                    <span className="row small">
                      <span>{p.deadline ? `до ${p.deadline.split('-').reverse().join('.')}` : p.year || 'без срока'}</span>
                      {late.length ? <span className="tag red">срок прошёл</span> : stuck(p) ? <span className="tag">застрял</span> : null}
                    </span>
                  </a>
                </div>
              );
            })}
            <button className="add" onClick={() => setAdding(s.id)}>+ проект</button>
          </section>
        ))}
      </main>
      {adding && (
        <ProjectForm spheres={spheres} value={{ title: '', sphere: adding, start: today(), deadline: '', year: '' }}
          onClose={() => setAdding(null)}
          onSave={(f) => {
            const id = uid();
            book.change((d) => ({ ...d, projects: [...d.projects, { ...f, id, createdAt: today(), children: [] }] }));
            setAdding(null);
            window.location.hash = `p/${id}`;
          }} />
      )}
    </>
  );
}
