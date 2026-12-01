import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { useSite } from '../context/SiteContext.jsx';
import { CloseIcon } from './Icons.jsx';

const STORE_KEY = 'site-chat-v1';
const SUGGESTIONS = ['What projects have you built?', 'Which e-books are available?', 'How can I contact you?', 'Are you available for hire?'];

const ChatIcon = (p) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
  </svg>
);

function load() {
  try {
    const v = JSON.parse(sessionStorage.getItem(STORE_KEY));
    return Array.isArray(v) ? v.slice(-30) : [];
  } catch {
    return [];
  }
}

/** A link is rendered only if it is a site path or http(s) URL. */
function SafeLink({ href, children }) {
  if (/^\//.test(href)) return <Link to={href}>{children}</Link>;
  if (/^https?:\/\//i.test(href)) {
    try {
      const u = new URL(href);
      if (u.origin === window.location.origin) return <Link to={u.pathname + u.search + u.hash}>{children}</Link>;
    } catch {
      /* fall through to an external link */
    }
    return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
  }
  return <>{children}</>;
}

// Renders **bold**, [text](url) and bare URLs without dangerouslySetInnerHTML.
const TOKEN = /(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g;
function renderInline(text) {
  return text.split(TOKEN).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) return <SafeLink key={i} href={link[2]}>{link[1]}</SafeLink>;
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^https?:\/\//i.test(part)) return <SafeLink key={i} href={part}>{part}</SafeLink>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function Message({ role, content }) {
  const mine = role === 'user';
  const lines = content.split('\n').filter((l) => l.trim() !== '');
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] space-y-1.5 rounded-md px-3.5 py-2.5 text-[0.95rem] leading-relaxed ${mine ? 'bg-primary text-white' : 'bg-surface text-ink'}`}>
        {lines.map((line, i) => {
          const bullet = line.match(/^\s*[-*•]\s+(.*)/);
          return bullet ? (
            <p key={i} className="pl-3 -indent-3">• {renderInline(bullet[1])}</p>
          ) : (
            <p key={i}>{renderInline(line)}</p>
          );
        })}
      </div>
    </div>
  );
}

export default function ChatWidget() {
  const { profile } = useSite();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(load);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages));
    } catch {
      /* storage can be unavailable; the chat still works */
    }
  }, [messages]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, busy, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setBusy(true);
    try {
      const { reply } = await api.post('/chat', { messages: next.slice(-10) });
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const name = profile?.name && profile.name !== 'Your Name' ? profile.name.split(' ')[0] : null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lift hover:bg-primary-dark"
          aria-label="Open chat assistant"
        >
          <ChatIcon />
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Chat assistant"
          className="fixed inset-x-3 bottom-3 z-50 flex h-[min(34rem,calc(100vh-1.5rem))] flex-col overflow-hidden rounded-md border border-line bg-white shadow-lift sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[24rem]"
        >
          <header className="flex items-center justify-between bg-primary px-4 py-3 text-white">
            <div>
              <p className="font-display text-lg leading-tight text-white">Ask the assistant</p>
              <p className="text-xs text-white/80">Projects, e-books, contact and more</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-sm p-1 text-white hover:bg-white/10" aria-label="Close chat">
              <CloseIcon />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">
            {messages.length === 0 && (
              <>
                <Message role="assistant" content={`Hi! I can tell you about ${name ? `${name}'s` : 'the'} projects, e-books, source codes and how to get in touch. What would you like to know?`} />
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line px-3 py-1.5 text-sm text-ink hover:border-primary hover:text-primary">
                      {s}
                    </button>
                  ))}
                </div>
              </>
            )}
            {messages.map((m, i) => (
              <Message key={i} {...m} />
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-md bg-surface px-3.5 py-2.5 text-sm text-muted" role="status">Thinking…</div>
              </div>
            )}
            {error && <p className="alert alert-error" role="alert">{error}</p>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2 border-t border-line p-3"
          >
            <label className="sr-only" htmlFor="chat-input">Your message</label>
            <textarea
              id="chat-input"
              ref={inputRef}
              className="input max-h-28 min-h-[2.75rem] resize-none"
              rows={1}
              maxLength={1000}
              placeholder="Type your question…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
            />
            <button className="btn btn-primary" disabled={busy || !input.trim()}>Send</button>
          </form>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError('');
              }}
              className="border-t border-line py-1.5 text-center text-xs text-muted hover:text-primary"
            >
              Clear conversation
            </button>
          )}
        </section>
      )}
    </>
  );
}
