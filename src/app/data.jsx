import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from './auth';
const Ctx = createContext({ data: null, refresh: async () => { } });
/** Loads every list once after sign-in and again after each change (see useRun). */
export function DataProvider({ children }) {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState();
    const refresh = useCallback(async () => {
        try {
            const [items, suppliers, repairs, sent, settings] = await Promise.all([api.listInstruments(), api.listSuppliers(), api.listRepairs(), api.listSent(), api.getSettings()]);
            const supplierByName = new Map(suppliers.map((s) => [s.name.toLowerCase(), s.id]));
            const normalizedItems = items.map((i) => ({
                ...i,
                calibrations: i.calibrations.map((c) => ({ ...c, labId: c.labId || supplierByName.get((c.labName || '').toLowerCase()) })),
            }));
            setData({ items: normalizedItems, suppliers, repairs, sent, settings });
            setError(undefined);
        }
        catch (e) {
            setError(e instanceof Error ? e : new Error('Could not load data'));
        }
    }, []);
    useEffect(() => { if (user)
        void refresh();
    else
        setData(null); }, [user, refresh]);
    return <Ctx.Provider value={{ data, error, refresh }}>{children}</Ctx.Provider>;
}
export const useRefresh = () => useContext(Ctx).refresh;
/** All lists at once. `ready` is false until every list has loaded. */
export function useAll() {
    const { data, error } = useContext(Ctx);
    return {
        ready: !!data, error,
        items: data?.items ?? [], suppliers: data?.suppliers ?? [], repairs: data?.repairs ?? [], sent: data?.sent ?? [],
        alertDays: data?.settings.alertDays ?? 30, opsMailbox: data?.settings.opsMailbox ?? '',
    };
}
