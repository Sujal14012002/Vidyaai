import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import ContextBar from '../components/ContextBar';
import Markdown from '../components/Markdown';
import { Alert, CopyButton, Icon, Spinner, timeAgo } from '../components/ui';

const STARTERS = [
  'Explain photosynthesis with a simple example',
  'Mujhe fractions samjhao step by step',
  'What is the difference between speed and velocity?',
  'Newton ke teen niyam batao',
];

export default function Chat() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [ctx, setCtx] = useState({ classLevel: user.classLevel, subject: 'Any subject', language: user.language });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState('');
  const [drawer, setDrawer] = useState(false);
  const bottom = useRef(null);
  const seeded = useRef(false);

  const refreshList = useCallback(() => api.chats().then((r) => setChats(r.chats)).catch(() => {}), []);

  const send = useCallback(async (text, chatCtx) => {
    const content = text.trim();
    if (!content || busy) return;
    setError('');
    setBusy(true);
    setInput('');
    setMessages((m) => [...m, { _id: `tmp-${Date.now()}`, role: 'user', content }]);
    try {
      let id = activeId;
      if (!id) {
        const { chat } = await api.createChat(chatCtx || ctx);
        id = chat._id;
        setActiveId(id);
      }
      const { chat } = await api.sendMessage(id, content);
      setMessages(chat.messages);
      refreshList();
    } catch (e) {
      setMessages((m) => m.filter((x) => !String(x._id).startsWith('tmp-')));
      setInput(content);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, [activeId, busy, ctx, refreshList]);

  useEffect(() => { refreshList(); }, [refreshList]);

  useEffect(() => {
    if (location.state?.seed && !seeded.current) {
      seeded.current = true;
      const { seed, ctx: seedCtx } = location.state;
      navigate('.', { replace: true, state: null });
      if (seedCtx) setCtx(seedCtx);
      send(seed, seedCtx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, busy]);

  const open = async (id) => {
    setDrawer(false);
    setError('');
    setLoadingChat(true);
    try {
      const { chat } = await api.getChat(id);
      setActiveId(chat._id);
      setMessages(chat.messages);
      setCtx({ classLevel: chat.classLevel || user.classLevel, subject: chat.subject, language: chat.language });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingChat(false);
    }
  };

  const newChat = () => { setActiveId(null); setMessages([]); setError(''); setDrawer(false); };

  const remove = async (id) => {
    if (!window.confirm('Delete this chat?')) return;
    try {
      await api.deleteChat(id);
      if (id === activeId) newChat();
      refreshList();
    } catch (e) { setError(e.message); }
  };

  const changeCtx = (next) => {
    setCtx(next);
    if (activeId) api.updateChat(activeId, next).catch((e) => setError(e.message));
  };

  return (
    <div className="chat-layout">
      <aside className={`chat-list ${drawer ? 'open' : ''}`}>
        <button className="btn primary block" onClick={newChat}><Icon name="plus" size={18} /> New chat</button>
        <ul>
          {chats.length === 0 && <li className="muted small pad">Your chats will appear here.</li>}
          {chats.map((c) => (
            <li key={c._id} className={c._id === activeId ? 'active' : ''}>
              <button className="chat-item" onClick={() => open(c._id)}>
                <span className="chat-title">{c.title}</span>
                <span className="muted small">{timeAgo(c.updatedAt)}</span>
              </button>
              <button className="icon-btn" onClick={() => remove(c._id)} aria-label={`Delete chat ${c.title}`}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      </aside>
      {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}

      <section className="chat-main">
        <div className="chat-bar">
          <button className="icon-btn chat-toggle" onClick={() => setDrawer(true)} aria-label="Open chat list"><Icon name="menu" /></button>
          <ContextBar value={ctx} onChange={changeCtx} />
        </div>

        <div className="messages" aria-live="polite">
          {loadingChat && <Spinner label="Opening chat" />}
          {!loadingChat && messages.length === 0 && (
            <div className="chat-empty">
              <h2>Ask me anything, in Hindi or English.</h2>
              <p className="muted">I remember what we talked about, so you can ask follow-ups like “explain that again” or “give me one more example”.</p>
              <div className="starters">
                {STARTERS.map((s) => <button key={s} className="chip-btn" onClick={() => send(s)}>{s}</button>)}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div key={m._id} className={`msg ${m.role}`}>
              {m.role === 'assistant' ? (
                <>
                  <Markdown>{m.content}</Markdown>
                  <div className="msg-tools"><CopyButton text={m.content} /></div>
                </>
              ) : <p>{m.content}</p>}
            </div>
          ))}
          {busy && <div className="msg assistant"><span className="typing"><i /><i /><i /></span></div>}
          <div ref={bottom} />
        </div>

        <Alert onClose={() => setError('')}>{error}</Alert>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Type your message…  (Enter to send, Shift+Enter for a new line)"
            rows={1}
            maxLength={2000}
            aria-label="Message"
          />
          <button className="btn primary" disabled={busy || !input.trim()} aria-label="Send message"><Icon name="send" size={18} /></button>
        </form>
      </section>
    </div>
  );
}
