export const COLORS = ['#0B6E69', '#1F57A0', '#B84A0C', '#35702E', '#6D3A8C', '#A3244F', '#7A5A00'];

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Локальная дата устройства, ГГГГ-ММ-ДД.
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const initialData = () => ({
  spheres: ['Большие проекты', 'Обучение', 'Заработок', 'Творчество'].map((name, i) => ({ id: uid(), name, color: COLORS[i] })),
  projects: [],
});

const kids = (n) => n.children || [];

// Доля выполненного: считаем закрашенные квадратики (листья).
export function count(node) {
  if (!kids(node).length) return { done: node.done ? 1 : 0, total: 1 };
  return kids(node).reduce((a, c) => {
    const x = count(c);
    return { done: a.done + x.done, total: a.total + x.total };
  }, { done: 0, total: 0 });
}

const sum = (nodes) => count({ children: nodes.length ? nodes : [{}] });
export const ratio = (node) => { const c = count(node); return c.done / c.total; };
export const projectRatio = (p) => { const c = sum(kids(p)); return c.done / c.total; };
export const percent = (r) => (r === 1 ? 100 : Math.floor(r * 100));

export const leaves = (nodes) => nodes.flatMap((n) => (kids(n).length ? leaves(kids(n)) : [n]));

const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;

export function overdue(p, now = today()) {
  const found = [];
  const walk = (nodes) => nodes.forEach((n) => {
    if (n.due && n.due < now && ratio(n) < 1) found.push(n);
    walk(kids(n));
  });
  walk(kids(p));
  if (p.deadline && p.deadline < now && projectRatio(p) < 1) found.push({ title: 'финальный дедлайн', due: p.deadline });
  return found.sort((a, b) => a.due.localeCompare(b.due));
}

// Линия проекта. Позиции дат пропорциональны времени; человечек проходит
// отрезок каждого этапа настолько, насколько этот этап сделан.
export function timeline(p, now = today()) {
  if (!p.deadline) return null;
  const start = p.start || p.createdAt || now;
  const span = Math.max(days(start, p.deadline), 1);
  const at = (date) => Math.min(100, Math.max(0, (days(start, date) / span) * 100));
  const stages = kids(p).filter((n) => n.due).sort((a, b) => a.due.localeCompare(b.due));
  const rest = kids(p).filter((n) => !n.due);
  let pos = 0;
  if (!stages.length) pos = projectRatio(p) * 100;
  else {
    let prev = 0;
    stages.forEach((s) => { const m = at(s.due); pos += (m - prev) * ratio(s); prev = m; });
    const c = rest.length ? sum(rest) : null;
    const tail = c ? c.done / c.total : projectRatio(p) === 1 ? 1 : 0;
    pos += (100 - prev) * tail;
    if (projectRatio(p) === 1) pos = 100;
  }
  return {
    start, pos, now: at(now), late: overdue(p, now),
    marks: stages.map((s) => ({ id: s.id, date: s.due, at: at(s.due), title: s.title })),
  };
}

// Нет отметок три недели.
export function stuck(p, now = today()) {
  if (projectRatio(p) === 1 || !leaves(kids(p)).length) return false;
  const last = leaves(kids(p)).map((n) => n.doneAt).filter(Boolean).sort().pop() || p.createdAt;
  return !!last && days(last, now) > 21;
}

// ---- изменения дерева ----
export const mapNode = (nodes, id, fn) =>
  nodes.map((n) => (n.id === id ? fn(n) : { ...n, children: mapNode(kids(n), id, fn) }));

export const removeNode = (nodes, id) =>
  nodes.filter((n) => n.id !== id).map((n) => ({ ...n, children: removeNode(kids(n), id) }));

export function moveNode(nodes, id, step) {
  const i = nodes.findIndex((n) => n.id === id);
  if (i < 0) return nodes.map((n) => ({ ...n, children: moveNode(kids(n), id, step) }));
  const j = i + step;
  if (j < 0 || j >= nodes.length) return nodes;
  const copy = [...nodes];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

export const newNode = (title, due = '') => ({ id: uid(), title, due, done: false, doneAt: '', children: [] });

// Если у пункта убрали все подпункты, он снова обычный пустой квадратик.
export const toggle = (n) => ({ ...n, done: !n.done, doneAt: n.done ? '' : today() });

// Перенос данных из старой версии приложения (localStorage этого браузера).
export function fromOld(old) {
  const spheres = (old.categories || []).map((c) => ({ id: c.id, name: c.name, color: c.color }));
  const node = (n) => ({
    id: n.id || uid(), title: n.title, due: n.deadline || '', done: !!n.completed,
    doneAt: n.completed ? today() : '', children: (n.children || []).map(node),
  });
  return {
    spheres: spheres.length ? spheres : initialData().spheres,
    projects: (old.projects || []).filter((p) => !p.archived).map((p) => ({
      id: p.id, sphere: p.categoryId, title: p.title, start: '', deadline: p.deadline || '',
      year: p.year ? String(p.year) : '', createdAt: (p.createdAt || '').slice(0, 10) || today(),
      children: (p.children || []).map(node),
    })),
  };
}

// Порядок на экране: по датам (без даты — в конце) или как расставлено вручную.
export const ordered = (nodes, byDate) =>
  byDate ? [...nodes].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')) : nodes;

// Самый поздний разрешённый срок внутри parentId: ближайший срок выше по дереву или дедлайн проекта.
export function limitFor(project, parentId) {
  const walk = (nodes, limit) => {
    for (const n of nodes) {
      const own = n.due && (!limit || n.due < limit) ? n.due : limit;
      if (n.id === parentId) return { limit: own };
      const found = walk(kids(n), own);
      if (found) return found;
    }
    return null;
  };
  return walk(kids(project), project.deadline || '')?.limit ?? project.deadline ?? '';
}

export const parentOf = (nodes, id, parent = null) => {
  for (const n of nodes) {
    if (n.id === id) return parent;
    const found = parentOf(kids(n), id, n.id);
    if (found !== undefined) return found;
  }
  return undefined;
};

// Самый дальний пункт внутри, срок которого позже указанной даты.
export function latestAfter(nodes, date) {
  if (!date) return null;
  const all = (list) => list.flatMap((n) => [n, ...all(kids(n))]);
  return all(nodes).filter((n) => n.due > date).sort((a, b) => b.due.localeCompare(a.due))[0] || null;
}

// Ближайшие незакрытые сроки на любой глубине (просроченные идут первыми).
export function nearest(project, limit = 3) {
  const found = [];
  const walk = (nodes, path) => nodes.forEach((node) => {
    if (node.due && ratio(node) < 1) found.push({ node, path });
    walk(kids(node), [...path, node]);
  });
  walk(kids(project), []);
  return found.sort((a, b) => a.node.due.localeCompare(b.node.due) || b.path.length - a.path.length).slice(0, limit);
}

export const daysLeft = (due, now = today()) => Math.round(days(now, due));
