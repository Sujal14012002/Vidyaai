import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Icon } from './ui';

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/doubt', label: 'Doubt Solver', short: 'Doubts', icon: 'help' },
  { to: '/image', label: 'Photo Solver', short: 'Photo', icon: 'image' },
  { to: '/chat', label: 'Chat Tutor', short: 'Chat', icon: 'chat' },
  { to: '/learn', label: 'Smart Learning', short: 'Learn', icon: 'learn' },
  { to: '/history', label: 'History', icon: 'history', desktopOnly: true },
  { to: '/settings', label: 'Settings', icon: 'settings', desktopOnly: true },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const initial = user.name.trim().charAt(0).toUpperCase();

  return (
    <div className="shell">
      <aside className="rail">
        <Link to="/" className="brand"><span className="brand-mark">V</span> Vidya AI</Link>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-link">
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="rail-foot">
          <button className="nav-link" onClick={toggle}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
          <button className="nav-link" onClick={logout}><Icon name="logout" /> Log out</button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <Link to="/" className="brand mobile-only"><span className="brand-mark">V</span> Vidya AI</Link>
          <span className="topbar-hello desktop-only">Class {user.classLevel} · {user.name}</span>
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <Link to="/settings" className="avatar" aria-label="Settings">{initial}</Link>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>

      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => !n.desktopOnly).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="tab">
            <Icon name={n.icon} size={22} />
            <span>{n.short || n.label}</span>
          </NavLink>
        ))}
        <NavLink to="/history" className="tab"><Icon name="history" size={22} /><span>History</span></NavLink>
      </nav>
    </div>
  );
}
