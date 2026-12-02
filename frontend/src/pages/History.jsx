import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import Markdown from '../components/Markdown';
import { Alert, CopyButton, Icon, Spinner, timeAgo } from '../components/ui';

const FILTERS = [{ v: '', l: 'All' }, { v: 'doubt', l: 'Typed doubts' }, { v: 'image', l: 'Photos' }];

export default function History() {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setData(null);
    api.history(type, page).then(setData).catch((e) => setError(e.message));
  }, [type, page]);
  useEffect(load, [load]);

  const remove = async (id) => {
    if (!window.confirm('Delete this item? Its photo will be removed too.')) return;
    try { await api.deleteHistory(id); load(); } catch (e) { setError(e.message); }
  };

  return (
    <div className="stack">
      <header className="page-head">
        <h1>History</h1>
        <p className="muted">Every question you have solved, ready to revise.</p>
      </header>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.v} role="tab" aria-selected={type === f.v} className={type === f.v ? 'on' : ''} onClick={() => { setType(f.v); setPage(1); setOpen(null); }}>{f.l}</button>
        ))}
      </div>
      <Alert onClose={() => setError('')}>{error}</Alert>
      {!data && !error && <div className="card"><Spinner label="Loading history" /></div>}
      {data && data.items.length === 0 && <div className="card"><p className="muted">No questions here yet. Try the Doubt Solver or Photo Solver and your answers will be saved.</p></div>}
      {data && data.items.map((s) => (
        <article key={s._id} className="card">
          <div className="history-row">
            <button className="history-main" onClick={() => setOpen(open === s._id ? null : s._id)} aria-expanded={open === s._id}>
              {s.imageUrl && <img src={s.imageUrl} alt="" className="thumb" loading="lazy" />}
              <span>
                <strong>{s.question || (s.type === 'image' ? 'Question from a photo' : 'Question')}</strong>
                <span className="muted small"> Class {s.classLevel} · {s.subject} · {timeAgo(s.createdAt)}</span>
              </span>
            </button>
            <button className="icon-btn" onClick={() => remove(s._id)} aria-label="Delete"><Icon name="trash" size={18} /></button>
          </div>
          {open === s._id && (
            <div className="answer">
              {s.imageUrl && <img src={s.imageUrl} alt="Uploaded question" className="full-image" />}
              <Markdown>{s.answer}</Markdown>
              <CopyButton text={s.answer} />
            </div>
          )}
        </article>
      ))}
      {data && data.pages > 1 && (
        <div className="actions end">
          <button className="btn ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Newer</button>
          <span className="muted small">Page {data.page} of {data.pages}</span>
          <button className="btn ghost" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Older</button>
        </div>
      )}
    </div>
  );
}
