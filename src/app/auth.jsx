import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => { api.me().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false)); }, []);
    const value = {
        user, loading, isAdmin: user?.role === 'admin', role: user?.role,
        login: async (e, p) => { setUser(await api.login(e, p)); },
        logout: async () => { await api.logout(); setUser(null); },
    };
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
