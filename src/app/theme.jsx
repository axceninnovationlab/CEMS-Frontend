import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({ theme: 'dark', toggleTheme: () => { } });
const STORAGE_KEY = 'cems-theme';

function savedTheme() {
    try { return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'; }
    catch { return 'dark'; }
}

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(savedTheme);
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* Theme still works for this session. */ }
    }, [theme]);
    const toggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark');
    return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    return useContext(ThemeContext);
}

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    return <button className="theme-toggle" type="button" onClick={toggleTheme} role="switch" aria-checked={theme === 'dark'} aria-label={`Switch to ${nextTheme} theme`}>
      <span className="theme-toggle-copy">
        <span className="theme-toggle-icon" aria-hidden="true">{theme === 'dark' ? '\u263c' : '\u263e'}</span>
        <span className="theme-toggle-full">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
        <span className="theme-toggle-compact">{theme === 'dark' ? 'Dark' : 'Light'}</span>
      </span>
      <span className="theme-toggle-track" aria-hidden="true"><span className="theme-toggle-knob"/></span>
    </button>;
}
