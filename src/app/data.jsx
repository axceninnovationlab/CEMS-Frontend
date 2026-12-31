import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from './auth';

const Ctx = createContext({ data: null, refresh: async () => {} });
const cacheKey = (userId) => `cems-data-cache-v2:${userId}`;

function readCache(userId) {
  if (!userId) return null;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey(userId)) || 'null');
    if (cached && Array.isArray(cached.items) && Array.isArray(cached.suppliers) &&
      Array.isArray(cached.repairs) && Array.isArray(cached.sent) && Array.isArray(cached.calibrations) && cached.settings) return cached;
  } catch { /* Ignore unavailable storage or old cache data. */ }
  return null;
}

function writeCache(userId, data) {
  if (!userId) return;
  try { sessionStorage.setItem(cacheKey(userId), JSON.stringify(data)); }
  catch { /* The live API result remains usable if session storage is full. */ }
}

/** Displays this user's last loaded data immediately, then refreshes it from the API. */
export function DataProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id == null ? null : String(user.id);
  const [snapshot, setSnapshot] = useState({ userId: null, data: null });
  const [error, setError] = useState();
  const data = snapshot.userId === userId ? snapshot.data : null;

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const [items, calibrations, suppliers, repairs, sent, settings] = await Promise.all([
        api.listInstruments(), api.listCalibrations(), api.listSuppliers(), api.listRepairs(), api.listSent(), api.getSettings(),
      ]);
      const supplierByName = new Map(suppliers.map((s) => [s.name.toLowerCase(), s.id]));
      const normalizedCalibrations = calibrations.map((c) => ({
        ...c, labId: c.labId || supplierByName.get((c.labName || '').toLowerCase()),
      }));
      const calibrationsByTag = new Map();
      for (const calibration of normalizedCalibrations) {
        const history = calibrationsByTag.get(calibration.instrumentTag) || [];
        history.push(calibration);
        calibrationsByTag.set(calibration.instrumentTag, history);
      }
      const normalizedItems = items.map((i) => ({
        ...i, calibrations: calibrationsByTag.get(i.id) || i.calibrations,
      }));
      const nextData = { items: normalizedItems, calibrations: normalizedCalibrations, suppliers, repairs, sent, settings };
      writeCache(userId, nextData);
      setSnapshot({ userId, data: nextData });
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e : new Error('Could not load data'));
    }
  }, [userId]);

  useEffect(() => {
    setError(undefined);
    if (!userId) {
      setSnapshot({ userId: null, data: null });
      return;
    }
    const cached = readCache(userId);
    setSnapshot({ userId, data: cached });
    void refresh();
  }, [userId, refresh]);

  return <Ctx.Provider value={{ data, error, refresh }}>{children}</Ctx.Provider>;
}

export const useRefresh = () => useContext(Ctx).refresh;

/** All lists at once. `ready` is true when cached or live data is available. */
export function useAll() {
  const { data, error } = useContext(Ctx);
  return {
    ready: !!data, error,
    items: data?.items ?? [], calibrations: data?.calibrations ?? [], suppliers: data?.suppliers ?? [], repairs: data?.repairs ?? [], sent: data?.sent ?? [],
    alertDays: data?.settings.alertDays ?? 30, opsMailbox: data?.settings.opsMailbox ?? '',
  };
}
