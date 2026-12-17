import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { fromOld, initialData } from './model.js';

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* нет места */ } };

// Тетрадка: копия на устройстве + база. Без интернета правки ждут отправки.
export function useBook(userId) {
  const key = `book-${userId}`;
  const state = useRef(read(key)); // { data, version, dirty }
  const busy = useRef(false);
  const [data, setData] = useState(state.current?.data || null);
  const [status, setStatus] = useState('');
  const timer = useRef();

  const keep = (next) => { state.current = next; write(key, next); setData(next.data); };

  const sync = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const { data: row, error } = await supabase.from('project_book').select('data,version').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      let local = state.current;
      if (!row) {
        if (!local) {
          const old = read('maria-project-book-v1');
          local = { data: old?.projects?.length ? fromOld(old) : initialData(), version: 0, dirty: true };
        }
        const { error: e } = await supabase.from('project_book').insert({ user_id: userId, data: local.data, version: 1 });
        if (e) throw e;
        keep({ data: state.current?.data || local.data, version: 1, dirty: !!state.current && state.current.data !== local.data });
      } else if (!local || (!local.dirty && row.version !== local.version)) {
        keep({ data: row.data, version: row.version, dirty: false });
      } else if (local.dirty) {
        if (row.version !== local.version) {
          // Менялось и здесь, и на другом устройстве: берём из базы, свою копию откладываем.
          write(`${key}-conflict`, local.data);
          keep({ data: row.data, version: row.version, dirty: false });
          setStatus('Взяты изменения с другого устройства. Копия этого лежит в настройках.');
          return;
        }
        const sent = local.data;
        const { data: saved, error: e } = await supabase.from('project_book')
          .update({ data: sent, version: row.version + 1, updated_at: new Date().toISOString() })
          .eq('user_id', userId).eq('version', row.version).select('version');
        if (e) throw e;
        if (saved.length) keep({ data: state.current.data, version: row.version + 1, dirty: state.current.data !== sent });
      }
      setStatus('');
    } catch {
      setStatus('Нет связи с базой. Отметки сохранены на этом устройстве, отправлю позже.');
    } finally {
      busy.current = false;
      clearTimeout(timer.current);
      if (!state.current || state.current.dirty) timer.current = setTimeout(sync, 5000);
    }
  }, [userId]);

  useEffect(() => {
    sync();
    const wake = () => sync();
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => { clearTimeout(timer.current); window.removeEventListener('online', wake); document.removeEventListener('visibilitychange', wake); };
  }, [sync]);

  const change = useCallback((fn) => {
    const cur = state.current;
    keep({ ...cur, data: fn(cur.data), dirty: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(sync, 600);
  }, [sync]);

  return { data, change, status, conflict: () => read(`${key}-conflict`) };
}
