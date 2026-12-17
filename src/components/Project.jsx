import { useState } from 'react';
import { count, latestAfter, leaves, limitFor, ordered, parentOf, mapNode, moveNode, newNode, percent, projectRatio, ratio, removeNode, today, toggle } from '../lib/model.js';
import Timeline from './Timeline.jsx';
import ProjectForm from './ProjectForm.jsx';
import Sheet from './Sheet.jsx';
import BudgetCard from './BudgetCard.jsx';
import Nearest from './Nearest.jsx';

export default function Project({ book, project }) {
  const [editProject, setEditProject] = useState(false);
  const [edit, setEdit] = useState(null); // { node } или { parent }
  const [open, setOpen] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`open-${project.id}`)) || {}; } catch { return {}; }
  });
  const color = book.data.spheres.find((s) => s.id === project.sphere)?.color || '#0B6E69';

  const byDate = book.data.sortByDate ?? true;
  const ru = (d) => d.split('-').reverse().join('.');

  const update = (fn) => book.change((d) => ({ ...d, projects: d.projects.map((p) => (p.id === project.id ? fn(p) : p)) }));
  const tree = (fn) => update((p) => ({ ...p, children: fn(p.children) }));
  const flip = (id, value) => {
    const next = { ...open, [id]: value };
    setOpen(next);
    try { localStorage.setItem(`open-${project.id}`, JSON.stringify(next)); } catch { /* не страшно */ }
  };

  const node = (n, depth, limit) => {
    const parent = n.children.length > 0;
    const shown = open[n.id] ?? false;
    const c = count(n);
    const late = n.due && n.due < today() && ratio(n) < 1;
    const beyond = n.due && limit && n.due > limit;
    const inner = n.due && (!limit || n.due < limit) ? n.due : limit;
    return (
      <div key={n.id} id={`n-${n.id}`} className={depth ? 'node child' : 'card node'}>
        <div className="noderow">
          {parent ? (
            <button className="chev" aria-expanded={shown} aria-label={`Раскрыть: ${n.title}`} onClick={() => flip(n.id, !shown)}>{shown ? '▾' : '▸'}</button>
          ) : (
            <button className="box" aria-pressed={n.done} aria-label={n.title} style={{ borderColor: color, background: n.done ? color : 'transparent' }} onClick={() => tree((t) => mapNode(t, n.id, toggle))} />
          )}
          <button className="title" onClick={() => setEdit({ node: n })}>
            {n.title}
            {n.free && <span className="tag free"> бесплатно ♡</span>}
            {n.due && <small className={late ? 'late' : ''}> до {ru(n.due)}</small>}
            {beyond && <small className="late"> · позже срока {ru(limit)}, исправь</small>}
          </button>
          {parent && <b style={{ color }}>{c.done} из {c.total}</b>}
          <button className="plus" aria-label={`Добавить внутрь: ${n.title}`} onClick={() => setEdit({ parent: n.id })}>+</button>
        </div>
        {parent && !shown && (
          <button className="squares" aria-label={`Раскрыть: ${n.title}`} onClick={() => flip(n.id, true)}>
            {leaves(ordered(n.children, byDate)).map((l) => <i key={l.id} style={{ borderColor: color, background: l.done ? color : 'transparent' }} />)}
          </button>
        )}
        {parent && shown && ordered(n.children, byDate).map((child) => node(child, depth + 1, inner))}
      </div>
    );
  };

  return (
    <>
      <header>
        <a href="#home" className="back">← Все проекты</a>
        <div className="row">
          <h1>{project.title} {project.free && <span className="tag free">бесплатно ♡</span>}</h1>
          <span className="row"><b className="big">{percent(projectRatio(project))}%</b>
            <button className="icon" aria-label="Изменить проект" onClick={() => setEditProject(true)}>✎</button></span>
        </div>
      </header>
      <main>
        <Timeline project={project} />
        <Nearest project={project} color={color}
          onToggle={(id) => tree((t) => mapNode(t, id, toggle))}
          onShow={(path, id) => {
            const next = { ...open };
            path.forEach((n) => { next[n.id] = true; });
            setOpen(next);
            try { localStorage.setItem(`open-${project.id}`, JSON.stringify(next)); } catch { /* не страшно */ }
            setTimeout(() => document.getElementById(`n-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
          }} />
        <BudgetCard project={project} />
        {ordered(project.children, byDate).map((n) => node(n, 0, project.deadline))}
        <button className="add" onClick={() => setEdit({ parent: null })}>+ добавить этап или задачу</button>
      </main>

      {editProject && (
        <ProjectForm spheres={book.data.spheres} value={project} onClose={() => setEditProject(false)}
          onSave={(f) => {
            const after = latestAfter(project.children, f.deadline);
            if (after) return window.alert(`«${after.title}» стоит на ${ru(after.due)}, это позже финального дедлайна. Сначала перенеси этот срок.`);
            update((p) => ({ ...p, ...f, children: p.children })); setEditProject(false); }}>
          <button type="button" className="danger" onClick={() => {
            if (!window.confirm(`Удалить проект «${project.title}» со всеми задачами?`)) return;
            window.location.hash = 'home';
            book.change((d) => ({ ...d, projects: d.projects.filter((p) => p.id !== project.id) }));
          }}>Удалить проект</button>
        </ProjectForm>
      )}

      {edit && (
        <NodeForm key={edit.node?.id || edit.parent || 'new'} node={edit.node} canMove={!byDate}
          max={limitFor(project, edit.node ? parentOf(project.children, edit.node.id) : edit.parent)}
          onClose={() => setEdit(null)}
          onSave={(titles, due, free) => {
            if (edit.node) tree((t) => mapNode(t, edit.node.id, (n) => ({ ...n, title: titles[0], due, free })));
            else {
              const added = titles.map((x) => ({ ...newNode(x, due), free }));
              if (edit.parent) { tree((t) => mapNode(t, edit.parent, (n) => ({ ...n, children: [...n.children, ...added] }))); flip(edit.parent, true); }
              else tree((t) => [...t, ...added]);
            }
            setEdit(null);
          }}
          onMove={(step) => tree((t) => moveNode(t, edit.node.id, step))}
          onDelete={() => {
            if (!window.confirm(`Удалить «${edit.node.title}» и всё внутри?`)) return;
            tree((t) => removeNode(t, edit.node.id));
            setEdit(null);
          }} />
      )}
    </>
  );
}

function NodeForm({ node, max, canMove, onSave, onClose, onMove, onDelete }) {
  const ru = (d) => d.split('-').reverse().join('.');
  const [text, setText] = useState(node?.title || '');
  const [due, setDue] = useState(node?.due || '');
  const [free, setFree] = useState(!!node?.free);
  return (
    <Sheet title={node ? 'Изменить' : 'Добавить'} onClose={onClose}
      onSubmit={() => {
        const titles = text.split('\n').map((x) => x.trim()).filter(Boolean);
        if (!titles.length) return;
        if (due && max && due > max) return window.alert(`Нельзя позже ${ru(max)}: это срок этапа или проекта, внутри которого пункт.`);
        const after = node && latestAfter(node.children, due);
        if (after) return window.alert(`Внутри есть «${after.title}» до ${ru(after.due)}. Сначала перенеси этот срок.`);
        onSave(titles, due, free);
      }}>
      <label>{node ? 'Название' : 'Название (каждая строчка — отдельный квадратик)'}
        {node ? <input value={text} onChange={(e) => setText(e.target.value)} />
          : <textarea rows={4} autoFocus value={text} onChange={(e) => setText(e.target.value)} />}
      </label>
      <label>Дедлайн (можно не ставить{max ? `, не позже ${ru(max)}` : ''})<input type="date" max={max || undefined} value={due} onChange={(e) => setDue(e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} />Бесплатно ♡</label>
      {node && (
        <div className="row">
          {canMove && <button type="button" onClick={() => onMove(-1)}>↑ выше</button>}
          {canMove && <button type="button" onClick={() => onMove(1)}>↓ ниже</button>}
          <button type="button" className="danger" onClick={onDelete}>Удалить</button>
        </div>
      )}
    </Sheet>
  );
}
