import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase.js';
import { useBook } from './lib/useBook.js';
import Auth from './components/Auth.jsx';
import Home from './components/Home.jsx';
import Project from './components/Project.jsx';
import Budget from './components/Budget.jsx';
import Budgets from './components/Budgets.jsx';
import Years from './components/Years.jsx';
import Settings from './components/Settings.jsx';

export default function App() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <p className="center">Открываю…</p>;
  if (!session) return <Auth />;
  return <Book key={session.user.id} userId={session.user.id} />;
}

// Экран хранится в адресе, чтобы кнопка «назад» на телефоне работала.
const readHash = () => window.location.hash.slice(1) || 'home';

function Book({ userId }) {
  const book = useBook(userId);
  const [route, setRoute] = useState(readHash);
  useEffect(() => {
    const on = () => { setRoute(readHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (!book.data) return <p className="center">{book.status || 'Открываю тетрадку…'}</p>;
  const id = /^[pb]\//.test(route) ? route.slice(2) : null;
  const project = id && book.data.projects.find((p) => p.id === id);
  return (
    <div className="app">
      {book.status && <div className="notice" role="status">{book.status}</div>}
      {project && route.startsWith('b/') ? <Budget key={id} book={book} project={project} />
        : project ? <Project book={book} project={project} />
        : route === 'years' ? <Years book={book} />
        : route === 'money' ? <Budgets book={book} />
        : route === 'settings' ? <Settings book={book} />
        : <Home book={book} />}
      <nav>
        <a href="#home" className={route === 'home' || route.startsWith('p/') ? 'on' : ''}>Проекты</a>
        <a href="#years" className={route === 'years' ? 'on' : ''}>Годы</a>
        <a href="#money" className={route === 'money' || route.startsWith('b/') ? 'on' : ''}>Бюджет</a>
      </nav>
    </div>
  );
}
