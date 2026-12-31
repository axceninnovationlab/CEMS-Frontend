export const DAY = 864e5;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const todayIso = () => iso(today());
export const parse = (s) => new Date(s + 'T00:00:00');
/** Adds months; if the day does not exist in the target month (31 Jan + 1 month) it uses the last day. */
export function addMonths(s, n) {
    const d = parse(s);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return iso(d);
}
export const addDays = (s, n) => iso(new Date(+parse(s) + n * DAY));
export const daysUntil = (s, from = today()) => Math.round((+parse(s) - +from) / DAY);
export const fmt = (s) => s ? parse(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtDateTime = (s) => new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const money = (n) => 'RM ' + (+(n ?? 0)).toLocaleString('en-MY');
