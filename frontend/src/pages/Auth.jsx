import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Alert, Icon } from '../components/ui';
import { CLASSES, LANGUAGES } from '../constants';

export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const { theme, toggle } = useTheme();
  const [form, setForm] = useState({ name: '', email: '', password: '', classLevel: 6, language: 'auto' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isRegister && form.name.trim().length < 2) return setError('Please enter your name.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (isRegister) await register({ ...form, classLevel: Number(form.classLevel) });
      else await login({ email: form.email, password: form.password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <section className="auth-side">
        <div className="brand"><span className="brand-mark">V</span> Vidya AI</div>
        <h1>Stuck on a question? Ask Vidya.</h1>
        <p>Step-by-step answers for Class 1 to 12, in English or हिन्दी. Type a doubt, snap a photo of your notebook, or just chat.</p>
        <ul className="auth-points">
          <li>Explains like a patient teacher, not a textbook</li>
          <li>Reads handwriting and textbook photos</li>
          <li>Makes quizzes and summaries for any chapter</li>
        </ul>
      </section>

      <section className="auth-form">
        <button className="icon-btn auth-theme" onClick={toggle} aria-label="Toggle theme"><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
        <form onSubmit={submit} noValidate>
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <Alert onClose={() => setError('')}>{error}</Alert>
          {isRegister && (
            <label className="field"><span>Your name</span>
              <input value={form.name} onChange={set('name')} autoComplete="name" maxLength={60} required />
            </label>
          )}
          <label className="field"><span>Email</span>
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="field"><span>Password</span>
            <input type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={6} required />
          </label>
          {isRegister && (
            <div className="row">
              <label className="field"><span>Class</span>
                <select value={form.classLevel} onChange={set('classLevel')}>{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
              </label>
              <label className="field"><span>Answer language</span>
                <select value={form.language} onChange={set('language')}>{LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select>
              </label>
            </div>
          )}
          <button className="btn primary block" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
          <p className="switch">
            {isRegister ? 'Already have an account? ' : 'New here? '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
