import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRefresh } from './data';
import { useToast } from './toast';
const Ctx = createContext({ open: () => { }, close: () => { } });
export const useModal = () => useContext(Ctx);
export function ModalProvider({ children }) {
    const [state, setState] = useState(null);
    const open = useCallback((node, width) => setState({ node, width }), []);
    const close = useCallback(() => setState(null), []);
    useEffect(() => {
        if (!state)
            return;
        const h = (e) => e.key === 'Escape' && close();
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [state, close]);
    return (<Ctx.Provider value={{ open, close }}>
      {children}
      {state && (<div className="mask center" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div className="modal" role="dialog" aria-modal="true" style={state.width ? { width: state.width } : undefined}>{state.node}</div>
        </div>)}
    </Ctx.Provider>);
}
/** Side panel used for instrument and supplier details. Closing is the caller's job (usually navigate back). */
export function Drawer({ onClose, children }) {
    useEffect(() => {
        const h = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);
    return (<div className="mask" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer" role="dialog" aria-modal="true">{children}</div>
    </div>);
}
/** Runs an API action: shows the error as a toast, refreshes all data on success. Returns true on success. */
export function useRun() {
    const toast = useToast();
    const refresh = useRefresh();
    return async (fn, okMsg) => {
        try {
            await fn();
            await refresh();
            toast(okMsg || 'Action completed successfully', { type: 'success' });
            return true;
        }
        catch (e) {
            toast(e instanceof Error ? e.message : 'Something went wrong', { type: 'error', duration: 6000 });
            return false;
        }
    };
}
