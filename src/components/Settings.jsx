import { COLORS, today, uid } from '../lib/model.js';
import { supabase } from '../lib/supabase.js';

function download(data, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Settings({ book }) {
  const { spheres, projects } = book.data;
  const set = (id, patch) => book.change((d) => ({ ...d, spheres: d.spheres.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  const move = (i, step) => book.change((d) => {
    const list = [...d.spheres];
    [list[i], list[i + step]] = [list[i + step], list[i]];
    return { ...d, spheres: list };
  });
  const restore = async (file) => {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.spheres) || !Array.isArray(data.projects)) throw new Error();
      if (window.confirm('Заменить всё в тетрадке этой копией?')) book.change(() => data);
    } catch { window.alert('Это не копия тетрадки.'); }
  };
  const conflict = book.conflict();
  return (
    <>
      <header>
        <a href="#home" className="back">← Все проекты</a>
        <h1>Настройки</h1>
      </header>
      <main>
        <h2>Сферы</h2>
        {spheres.map((s, i) => (
          <div key={s.id} className="card sphere">
            <input type="color" aria-label="Цвет" value={s.color} onChange={(e) => set(s.id, { color: e.target.value })} />
            <input aria-label="Название сферы" value={s.name} onChange={(e) => set(s.id, { name: e.target.value })} />
            <button aria-label="Выше" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button aria-label="Ниже" disabled={i === spheres.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button aria-label="Удалить сферу" disabled={spheres.length < 2 || projects.some((p) => p.sphere === s.id)}
              onClick={() => book.change((d) => ({ ...d, spheres: d.spheres.filter((x) => x.id !== s.id) }))}>✕</button>
          </div>
        ))}
        <button className="add" onClick={() => book.change((d) => ({ ...d, spheres: [...d.spheres, { id: uid(), name: 'Новая сфера', color: COLORS[d.spheres.length % COLORS.length] }] }))}>+ сфера</button>
        <p className="hint">Удалить можно только пустую сферу.</p>

        <h2>Порядок этапов и задач</h2>
        <select aria-label="Порядок этапов и задач" value={(book.data.sortByDate ?? true) ? 'date' : 'manual'}
          onChange={(e) => book.change((d) => ({ ...d, sortByDate: e.target.value === 'date' }))}>
          <option value="date">По датам, автоматически</option>
          <option value="manual">Вручную (стрелки ↑ ↓)</option>
        </select>

        <h2>Копия</h2>
        <button onClick={() => download(book.data, `proekty-${today()}.json`)}>Скачать копию</button>
        <label className="file">Восстановить из копии
          <input type="file" accept=".json,application/json" onChange={(e) => e.target.files[0] && restore(e.target.files[0])} />
        </label>
        {conflict && <button onClick={() => download(conflict, 'proekty-konflikt.json')}>Скачать копию из конфликта</button>}
        <button onClick={() => supabase.auth.signOut()}>Выйти</button>
      </main>
    </>
  );
}
