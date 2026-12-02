import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ContextBar from '../components/ContextBar';
import Markdown from '../components/Markdown';
import { Alert, CopyButton, Icon, Spinner } from '../components/ui';
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../constants';

export default function ImageSolver() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ctx, setCtx] = useState({ classLevel: user.classLevel, subject: 'Any subject', language: user.language });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [note, setNote] = useState('');
  const [solve, setSolve] = useState(null);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const input = useRef(null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const pick = (f) => {
    setError('');
    if (!f) return;
    if (!IMAGE_TYPES.includes(f.type)) return setError('Please choose a JPG, PNG or WebP image.');
    if (f.size > MAX_IMAGE_BYTES) return setError(`This image is ${(f.size / 1048576).toFixed(1)} MB. The limit is 5 MB. Try a smaller photo.`);
    setFile(f);
    setSolve(null);
    setPreview(URL.createObjectURL(f));
  };

  const clear = () => { setFile(null); setPreview(''); setSolve(null); if (input.current) input.current.value = ''; };

  const run = async () => {
    if (!file) return setError('Choose a photo of your question first.');
    setError('');
    setBusy(true);
    setSolve(null);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('note', note);
      form.append('subject', ctx.subject);
      form.append('classLevel', ctx.classLevel);
      form.append('language', ctx.language);
      const r = await api.solveImage(form);
      setSolve(r.solve);
      setSaved(r.imageSaved);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Photo Solver</h1>
        <p className="muted">Upload a clear photo of a maths problem, science diagram, textbook page or handwritten note.</p>
      </header>

      <div className="card stack">
        <ContextBar value={ctx} onChange={setCtx} />
        <div
          className={`drop ${drag ? 'drag' : ''} ${preview ? 'has-image' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        >
          {preview ? (
            <>
              <img src={preview} alt="Your uploaded question" />
              <button className="btn ghost small" onClick={clear} disabled={busy}><Icon name="trash" size={16} /> Remove</button>
            </>
          ) : (
            <button className="drop-btn" onClick={() => input.current?.click()}>
              <Icon name="upload" size={32} />
              <strong>Tap to upload or drop a photo here</strong>
              <span className="muted small">JPG, PNG or WebP · up to 5 MB</span>
            </button>
          )}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={(e) => pick(e.target.files[0])} />
        </div>
        <label className="field"><span>Anything we should know? (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Example: Solve question 3 only" />
        </label>
        <div className="actions">
          <button className="btn ghost" onClick={() => input.current?.click()} disabled={busy}>Choose another photo</button>
          <button className="btn primary" onClick={run} disabled={busy || !file}><Icon name="image" size={18} /> {busy ? 'Reading photo…' : 'Solve from photo'}</button>
        </div>
        <Alert onClose={() => setError('')}>{error}</Alert>
      </div>

      {busy && <div className="card"><Spinner label="Reading your photo and solving…" /></div>}

      {solve && (
        <article className="card answer">
          <div className="answer-head">
            <h2>Solution</h2>
            <div className="actions">
              <CopyButton text={solve.answer} />
              <button className="btn ghost small" onClick={() => navigate('/chat', { state: { seed: `${solve.answer.slice(0, 1200)}\n\nI have a follow-up question about this solution.`, ctx } })}>
                <Icon name="chat" size={16} /> Discuss in chat
              </button>
            </div>
          </div>
          {!saved && <p className="muted small">Your photo was solved but could not be saved to your history.</p>}
          <Markdown>{solve.answer}</Markdown>
        </article>
      )}
    </div>
  );
}
