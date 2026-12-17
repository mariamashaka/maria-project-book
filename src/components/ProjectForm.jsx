import { useState } from 'react';
import Sheet from './Sheet.jsx';

export default function ProjectForm({ spheres, value, onSave, onClose, children }) {
  const [f, setF] = useState(value);
  const field = (name) => ({ value: f[name] || '', onChange: (e) => setF({ ...f, [name]: e.target.value }) });
  return (
    <Sheet title={value.id ? 'Проект' : 'Новый проект'} onClose={onClose}
      onSubmit={() => f.title.trim() && onSave({ ...f, title: f.title.trim() })}>
      <label>Название<input required autoFocus={!value.id} {...field('title')} /></label>
      <label>Сфера<select {...field('sphere')}>{spheres.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Начало<input type="date" {...field('start')} /></label>
      <label>Финальный дедлайн (можно не ставить)<input type="date" {...field('deadline')} /></label>
      <label>Год, если без точной даты<input type="number" min="2024" max="2100" {...field('year')} /></label>
      <label className="check"><input type="checkbox" checked={!!f.free} onChange={(e) => setF({ ...f, free: e.target.checked })} />Бесплатно ♡</label>
      {children}
    </Sheet>
  );
}
