import { useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (signUp) => {
    setBusy(true);
    setMessage('');
    const creds = { email: email.trim(), password };
    const { data, error } = signUp ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) setMessage(`Не получилось: ${error.message}`);
    else if (signUp && !data.session) setMessage('Открой письмо и подтверди адрес, потом вернись сюда и нажми «Войти».');
  };

  return (
    <form className="auth" onSubmit={(e) => { e.preventDefault(); run(false); }}>
      <h1>Мои проекты</h1>
      <label>Почта<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Пароль<input type="password" autoComplete="current-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button className="primary" disabled={busy}>Войти</button>
      <button type="button" disabled={busy || !email || password.length < 6} onClick={() => run(true)}>Первый раз: создать вход</button>
      {message && <p role="alert">{message}</p>}
    </form>
  );
}
