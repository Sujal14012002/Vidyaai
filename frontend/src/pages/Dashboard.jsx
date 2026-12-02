import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { Icon, timeAgo } from '../components/ui';

const TOOLS = [
  { to: '/doubt', icon: 'help', title: 'Doubt Solver', text: 'Type any question, get clear steps.', tone: 'teal' },
  { to: '/image', icon: 'image', title: 'Photo Solver', text: 'Snap a textbook or notebook page.', tone: 'gold' },
  { to: '/chat', icon: 'chat', title: 'Chat Tutor', text: 'Ask follow-ups in Hindi or English.', tone: 'blue' },
  { to: '/learn', icon: 'learn', title: 'Smart Learning', text: 'Quizzes, MCQs, summaries, practice.', tone: 'coral' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => { api.stats().then(setStats).catch(() => setStats(null)); }, []);

  const ask = (e) => {
    e.preventDefault();
    const q = question.trim();
    if (q.length >= 3) navigate('/doubt', { state: { question: q, autoSubmit: true } });
  };
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="stack-lg">
      <section className="notebook">
        <h1>{greet}, {user.name.split(' ')[0]}.</h1>
        <p className="muted">What are you working on today?</p>
        <form onSubmit={ask} className="ruled">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) ask(e); }}
            placeholder="Type your doubt here, for example: Why is the sky blue?"
            rows={3}
            maxLength={2000}
            aria-label="Ask a question"
          />
          <button className="btn primary" disabled={question.trim().length < 3}><Icon name="send" size={18} /> Solve it</button>
        </form>
      </section>

      <section className="tools">
        {TOOLS.map((t) => (
          <Link key={t.to} to={t.to} className={`tool tone-${t.tone}`}>
            <span className="tool-icon"><Icon name={t.icon} size={24} /></span>
            <h3>{t.title}</h3>
            <p>{t.text}</p>
          </Link>
        ))}
      </section>

      <section className="grid-2">
        <div className="card">
          <h2>Your progress</h2>
          {!stats ? <p className="muted">Loading…</p> : (
            <dl className="stats">
              <div><dt>Doubts solved</dt><dd>{stats.doubts}</dd></div>
              <div><dt>Photos solved</dt><dd>{stats.images}</dd></div>
              <div><dt>Chats</dt><dd>{stats.chats}</dd></div>
              <div><dt>Quiz average</dt><dd>{stats.averageScore === null ? '–' : `${stats.averageScore}%`}</dd></div>
            </dl>
          )}
        </div>
        <div className="card">
          <h2>Recent questions</h2>
          {!stats ? <p className="muted">Loading…</p> : stats.recent.length === 0 ? (
            <p className="muted">Nothing yet. Ask your first question above and it will show up here.</p>
          ) : (
            <ul className="recent">
              {stats.recent.map((r) => (
                <li key={r._id}>
                  <Link to="/history">
                    <span className="chip">{r.type === 'image' ? 'Photo' : r.subject}</span>
                    <span className="recent-q">{r.question || 'Question from a photo'}</span>
                    <span className="muted small">{timeAgo(r.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
