import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ContextBar from '../components/ContextBar';
import Markdown from '../components/Markdown';
import { Alert, CopyButton, Icon, Spinner } from '../components/ui';

export default function Doubt() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [ctx, setCtx] = useState({ classLevel: user.classLevel, subject: 'Any subject', language: user.language });
  const [question, setQuestion] = useState(location.state?.question || '');
  const [solve, setSolve] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const autoRan = useRef(false);

  const run = async (q = question) => {
    const text = q.trim();
    if (text.length < 3) return setError('Please write your question (at least 3 letters).');
    setError('');
    setBusy(true);
    setSolve(null);
    try {
      const r = await api.askDoubt({ question: text, ...ctx });
      setSolve(r.solve);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (location.state?.autoSubmit && !autoRan.current) {
      autoRan.current = true;
      navigate('.', { replace: true, state: null });
      run(location.state.question);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Doubt Solver</h1>
        <p className="muted">Ask any question from any subject. You get the answer with every step explained.</p>
      </header>

      <div className="card stack">
        <ContextBar value={ctx} onChange={setCtx} />
        <textarea
          className="big-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Example: Solve 2x + 5 = 17. Or: मानव हृदय कैसे काम करता है?"
          rows={4}
          maxLength={2000}
          aria-label="Your question"
        />
        <div className="actions">
          <span className="muted small">{question.length}/2000</span>
          <button className="btn primary" onClick={() => run()} disabled={busy}><Icon name="send" size={18} /> {busy ? 'Solving…' : 'Solve step by step'}</button>
        </div>
        <Alert onClose={() => setError('')}>{error}</Alert>
      </div>

      {busy && <div className="card"><Spinner label="Working through your question…" /></div>}

      {solve && (
        <article className="card answer">
          <div className="answer-head">
            <h2>Solution</h2>
            <div className="actions">
              <CopyButton text={solve.answer} />
              <button className="btn ghost small" onClick={() => navigate('/chat', { state: { seed: `${solve.question}\n\n(Please explain this again and I will ask follow-up questions.)`, ctx } })}>
                <Icon name="chat" size={16} /> Discuss in chat
              </button>
            </div>
          </div>
          <Markdown>{solve.answer}</Markdown>
        </article>
      )}
    </div>
  );
}
