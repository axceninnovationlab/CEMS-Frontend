import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext(() => { });
export const useToast = () => useContext(Ctx);

const icons = { success: '\u2713', error: '!', info: 'i' };

export function ToastProvider({ children }) {
    const [notice, setNotice] = useState(null);
    const timer = useRef();
    const show = useCallback((message, options = {}) => {
        const text = typeof message === 'string' ? message : String(message?.message || '');
        if (!text)
            return;
        const type = ['success', 'error', 'info'].includes(options.type) ? options.type : 'info';
        const id = `${Date.now()}-${Math.random()}`;
        setNotice({ id, text, type });
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setNotice((current) => current?.id === id ? null : current), options.duration ?? 4200);
    }, []);
    const dismiss = useCallback(() => {
        window.clearTimeout(timer.current);
        setNotice(null);
    }, []);

    return (<Ctx.Provider value={show}>
      {children}
      {notice && <div className={`toast toast-${notice.type} fixed bottom-[max(22px,env(safe-area-inset-bottom))] left-1/2 z-[60] flex w-[min(440px,calc(100vw-32px))] -translate-x-1/2 items-center gap-3 rounded-2xl border border-cems-line bg-cems-card px-3.5 py-3 text-cems-ink shadow-2xl ${notice.type === 'error' ? 'border-cems-bad' : notice.type === 'success' ? 'border-cems-ok' : ''}`} role={notice.type === 'error' ? 'alert' : 'status'} aria-live={notice.type === 'error' ? 'assertive' : 'polite'} key={notice.id}>
        <span className="toast-icon" aria-hidden="true">{icons[notice.type]}</span>
        <span className="toast-copy">{notice.text}</span>
        <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={dismiss}>&#215;</button>
      </div>}
    </Ctx.Provider>);
}
