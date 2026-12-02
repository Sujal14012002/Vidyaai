import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Alert } from '../components/ui';
import { CLASSES, LANGUAGES } from '../constants';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [form, setForm] = useState({ name: user.name, classLevel: user.classLevel, language: user.language });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState({ profile: '', password: '' });
  const [err, setErr] = useState({ profile: '', password: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    setErr((x) => ({ ...x, profile: '' }));
    setMsg((x) => ({ ...x, profile: '' }));
    try {
      const r = await api.updateProfile({ ...form, classLevel: Number(form.classLevel) });
      setUser(r.user);
      setMsg((x) => ({ ...x, profile: 'Profile saved.' }));
    } catch (e2) { setErr((x) => ({ ...x, profile: e2.message })); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setErr((x) => ({ ...x, password: '' }));
    setMsg((x) => ({ ...x, password: '' }));
    if (pw.newPassword.length < 6) return setErr((x) => ({ ...x, password: 'New password must be at least 6 characters.' }));
    try {
      await api.changePassword(pw);
      setPw({ currentPassword: '', newPassword: '' });
      setMsg((x) => ({ ...x, password: 'Password changed.' }));
    } catch (e2) { setErr((x) => ({ ...x, password: e2.message })); }
  };

  return (
    <div className="stack">
      <header className="page-head"><h1>Settings</h1></header>

      <form className="card stack" onSubmit={saveProfile}>
        <h2>Your profile</h2>
        <Alert>{err.profile}</Alert>
        {msg.profile && <p className="ok-text" role="status">{msg.profile}</p>}
        <label className="field"><span>Name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} required /></label>
        <div className="row">
          <label className="field"><span>Class</span>
            <select value={form.classLevel} onChange={(e) => setForm({ ...form, classLevel: e.target.value })}>{CLASSES.map((c) => <option key={c} value={c}>Class {c}</option>)}</select>
          </label>
          <label className="field"><span>Default answer language</span>
            <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>{LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select>
          </label>
        </div>
        <div className="actions end"><button className="btn primary">Save profile</button></div>
      </form>

      <section className="card stack">
        <h2>Appearance</h2>
        <div className="actions">
          <span>Theme: <strong>{theme === 'dark' ? 'Dark' : 'Light'}</strong></span>
          <button className="btn ghost" onClick={toggle}>Switch to {theme === 'dark' ? 'light' : 'dark'}</button>
        </div>
      </section>

      <form className="card stack" onSubmit={savePassword}>
        <h2>Change password</h2>
        <Alert>{err.password}</Alert>
        {msg.password && <p className="ok-text" role="status">{msg.password}</p>}
        <label className="field"><span>Current password</span><input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" required /></label>
        <label className="field"><span>New password</span><input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" minLength={6} required /></label>
        <div className="actions end"><button className="btn primary">Update password</button></div>
      </form>

      <div className="actions"><button className="btn ghost" onClick={logout}>Log out</button></div>
    </div>
  );
}
