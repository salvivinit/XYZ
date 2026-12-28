import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);
const stored = () => { try { return localStorage.getItem('theme'); } catch { return null; } };

export function UIProvider({ children }) {
  const [theme, setTheme] = useState(() => stored() || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const answer = useRef(null);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try { localStorage.setItem('theme', theme); } catch { /* private mode */ }
  }, [theme]);
  const toast = useCallback((text, type = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const confirm = useCallback((text) => new Promise((resolve) => { answer.current = resolve; setQuestion(text); }), []);
  const reply = (value) => { setQuestion(null); answer.current?.(value); };
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <Ctx.Provider value={{ theme, toggleTheme, toast, confirm }}>
      {children}
      <div aria-live="polite" className="fixed bottom-24 right-4 z-[70] space-y-2">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`card max-w-xs px-4 py-3 text-sm shadow-lg ${t.type === 'error' ? 'border-red-500 text-red-600' : ''}`}>{t.text}</div>
        ))}
      </div>
      {question && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4" onKeyDown={(e) => e.key === 'Escape' && reply(false)}>
          <div role="alertdialog" aria-modal="true" aria-label={question} className="card w-full max-w-sm p-6">
            <p className="mb-6">{question}</p>
            <div className="flex justify-end gap-2">
              <button autoFocus className="btn-ghost" onClick={() => reply(false)}>Cancel</button>
              <button className="btn" onClick={() => reply(true)}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
