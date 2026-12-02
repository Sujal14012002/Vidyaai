import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ContextBar from '../components/ContextBar';
import Markdown from '../components/Markdown';
import { Alert, CopyButton, Icon, Spinner, timeAgo } from '../components/ui';

const TABS = [
  { id: 'quiz', label: 'Quiz', hint: 'Mixed multiple-choice and true/false questions.' },
  { id: 'mcq', label: 'MCQs', hint: 'Four-option multiple-choice practice.' },
  { id: 'practice', label: 'Practice questions', hint: 'Written questions with an answer key.' },
  { id: 'summary', label: 'Summary', hint: 'Quick revision notes for a chapter.' },
  { id: 'explanation', label: 'Explain a topic', hint: 'A full explanation from the basics.' },
];
const LETTERS = ['A', 'B', 'C', 'D'];

function QuizRunner({ quiz, onClose, onFinished }) {
  const total = quiz.questions.length;
  const [answers, setAnswers] = useState(Array(total).fill(null));
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const q = quiz.questions[index];

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      setResult(await api.submitQuiz(quiz._id, answers));
      onFinished();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const restart = () => { setAnswers(Array(total).fill(null)); setIndex(0); setResult(null); };

  if (result) {
    const pct = Math.round((result.score / result.total) * 100);
    return (
      <div className="card stack">
        <div className="score">
          <strong>{result.score}/{result.total}</strong>
          <span>{pct >= 80 ? 'Excellent work!' : pct >= 50 ? 'Good effort. Review the answers below.' : 'Keep practising. Read the explanations and try again.'}</span>
        </div>
        <ol className="review">
          {quiz.questions.map((qq, i) => (
            <li key={i} className={result.results[i].correct ? 'ok' : 'bad'}>
              <p><strong>{qq.question}</strong></p>
              <p className="small">Your answer: {answers[i] === null ? 'Not answered' : qq.options[answers[i]]}</p>
              {!result.results[i].correct && <p className="small">Correct answer: <b>{qq.options[result.results[i].answerIndex]}</b></p>}
              {result.results[i].explanation && <p className="muted small">{result.results[i].explanation}</p>}
            </li>
          ))}
        </ol>
        <div className="actions">
          <button className="btn ghost" onClick={onClose}>Back</button>
          <button className="btn primary" onClick={restart}>Try again</button>
        </div>
      </div>
    );
  }

  const answered = answers.filter((a) => a !== null).length;
  return (
    <div className="card stack">
      <div className="quiz-head">
        <span className="chip">{quiz.topic}</span>
        <span className="muted small">Question {index + 1} of {total}</span>
      </div>
      <div className="progress" aria-hidden="true"><i style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
      <h2 className="q">{q.question}</h2>
      <div className="options" role="radiogroup" aria-label="Answer choices">
        {q.options.map((o, i) => (
          <button key={i} role="radio" aria-checked={answers[index] === i} className={`option ${answers[index] === i ? 'picked' : ''}`}
            onClick={() => setAnswers((a) => a.map((v, k) => (k === index ? i : v)))}>
            <b>{LETTERS[i]}</b> {o}
          </button>
        ))}
      </div>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <div className="actions">
        <button className="btn ghost" onClick={onClose}>Quit</button>
        <div className="actions">
          <button className="btn ghost" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>Previous</button>
          {index < total - 1
            ? <button className="btn primary" onClick={() => setIndex((i) => i + 1)}>Next</button>
            : <button className="btn primary" onClick={submit} disabled={busy || answered < total}>{busy ? 'Checking…' : answered < total ? `Answer all (${answered}/${total})` : 'Submit'}</button>}
        </div>
      </div>
    </div>
  );
}

export default function Learn() {
  const { user } = useAuth();
  const [tab, setTab] = useState('quiz');
  const [ctx, setCtx] = useState({ classLevel: user.classLevel, subject: 'Any subject', language: user.language });
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [quiz, setQuiz] = useState(null);
  const [material, setMaterial] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [materials, setMaterials] = useState([]);
  const isQuiz = tab === 'quiz' || tab === 'mcq';

  const load = useCallback(() => {
    api.quizzes().then((r) => setQuizzes(r.quizzes)).catch(() => {});
    api.materials().then((r) => setMaterials(r.materials)).catch(() => {});
  }, []);
  useEffect(load, [load]);

  const switchTab = (id) => { setTab(id); setError(''); setMaterial(null); setQuiz(null); };

  const generate = async (e) => {
    e.preventDefault();
    if (topic.trim().length < 2) return setError('Please enter a topic, for example “Fractions” or “Photosynthesis”.');
    setError('');
    setBusy(true);
    setMaterial(null);
    try {
      if (isQuiz) {
        const r = await api.createQuiz({ kind: tab, topic, difficulty, count: Number(count), ...ctx });
        setQuiz(r.quiz);
      } else {
        const r = await api.createMaterial({ type: tab, topic, ...ctx });
        setMaterial(r.material);
      }
      load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const startSaved = async (id) => {
    setError('');
    try { setQuiz((await api.getQuiz(id)).quiz); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { setError(e.message); }
  };
  const removeQuiz = async (id) => { try { await api.deleteQuiz(id); load(); } catch (e) { setError(e.message); } };
  const removeMaterial = async (id) => {
    try { await api.deleteMaterial(id); if (material?._id === id) setMaterial(null); load(); } catch (e) { setError(e.message); }
  };

  const savedQuizzes = quizzes.filter((z) => z.kind === tab);
  const savedMaterials = materials.filter((m) => m.type === tab);
  const current = TABS.find((t) => t.id === tab);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Smart Learning</h1>
        <p className="muted">Pick a topic and Vidya builds practice material for your class.</p>
      </header>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => switchTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {quiz ? (
        <QuizRunner key={quiz._id} quiz={quiz} onClose={() => setQuiz(null)} onFinished={load} />
      ) : (
        <form className="card stack" onSubmit={generate}>
          <p className="muted">{current.hint}</p>
          <ContextBar value={ctx} onChange={setCtx} />
          <label className="field"><span>Topic or chapter</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={150} placeholder="Example: Light and reflection, Fractions, Mughal Empire" />
          </label>
          {isQuiz && (
            <div className="row">
              <label className="field"><span>Difficulty</span>
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                </select>
              </label>
              <label className="field"><span>Questions</span>
                <select value={count} onChange={(e) => setCount(e.target.value)}>
                  {[5, 8, 10, 15].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
          )}
          <Alert onClose={() => setError('')}>{error}</Alert>
          <div className="actions end">
            <button className="btn primary" disabled={busy}><Icon name="learn" size={18} /> {busy ? 'Creating…' : isQuiz ? 'Create & start' : `Create ${current.label.toLowerCase()}`}</button>
          </div>
        </form>
      )}

      {busy && <div className="card"><Spinner label="Preparing your material…" /></div>}

      {material && !quiz && (
        <article className="card answer">
          <div className="answer-head"><h2>{material.topic}</h2><CopyButton text={material.content} /></div>
          <Markdown>{material.content}</Markdown>
        </article>
      )}

      {!quiz && (
        <section className="card">
          <h2>Saved {current.label.toLowerCase()}</h2>
          {isQuiz ? (
            savedQuizzes.length === 0 ? <p className="muted">Nothing saved yet. Create one above.</p> : (
              <ul className="saved">
                {savedQuizzes.map((z) => {
                  const best = z.attempts.length ? Math.max(...z.attempts.map((a) => Math.round((a.score / a.total) * 100))) : null;
                  return (
                    <li key={z._id}>
                      <div><strong>{z.topic}</strong><span className="muted small"> Class {z.classLevel} · {z.difficulty} · {z.questionCount} questions · {best === null ? 'not attempted' : `best ${best}%`} · {timeAgo(z.createdAt)}</span></div>
                      <div className="actions">
                        <button className="btn ghost small" onClick={() => startSaved(z._id)}>{z.attempts.length ? 'Retake' : 'Start'}</button>
                        <button className="icon-btn" onClick={() => removeQuiz(z._id)} aria-label={`Delete ${z.topic}`}><Icon name="trash" size={16} /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          ) : savedMaterials.length === 0 ? <p className="muted">Nothing saved yet. Create one above.</p> : (
            <ul className="saved">
              {savedMaterials.map((m) => (
                <li key={m._id}>
                  <div><strong>{m.topic}</strong><span className="muted small"> Class {m.classLevel} · {m.subject} · {timeAgo(m.createdAt)}</span></div>
                  <div className="actions">
                    <button className="btn ghost small" onClick={() => { setMaterial(m); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Open</button>
                    <button className="icon-btn" onClick={() => removeMaterial(m._id)} aria-label={`Delete ${m.topic}`}><Icon name="trash" size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
