import { addMonths, daysUntil, parse, today } from './dates';
export const STATUS_LABEL = { valid: 'Valid', soon: 'Due soon', over: 'Overdue' };
export const latestCalibration = (i) => i.calibrations.reduce((a, c) => (!a || c.date > a.date ? c : a), undefined);
export const nextDue = (i) => {
    const l = latestCalibration(i);
    return l ? addMonths(l.date, i.intervalMonths) : '';
};
export const daysLeft = (i) => (nextDue(i) ? daysUntil(nextDue(i)) : -9999);
export const toStatus = (d, alertDays) => (d < 0 ? 'over' : d <= alertDays ? 'soon' : 'valid');
export const calStatus = (i, alertDays) => toStatus(daysLeft(i), alertDays);
export const dueText = (d) => (d < 0 ? `${Math.abs(d)} d overdue` : d === 0 ? 'Due today' : `in ${d} d`);
export const isObsolete = (i) => !!i.obsoleteDate;
export const activeOnly = (list) => list.filter((i) => !isObsolete(i));
// ---- MSA ----
export const msaResult = (grr) => (grr < 10 ? 'Acceptable' : grr <= 30 ? 'Conditional' : 'Not acceptable');
export const latestMsa = (i) => i.msa?.studies.reduce((a, s) => (!a || s.date > a.date ? s : a), undefined);
export const msaNextDue = (i) => {
    if (i.msa?.dueDate) return i.msa.dueDate;
    const l = latestMsa(i);
    return i.msa && l ? addMonths(l.date, i.msa.intervalMonths) : '';
};
export const msaDays = (i) => (msaNextDue(i) ? daysUntil(msaNextDue(i)) : -9999);
export const msaStatus = (i, alertDays) => toStatus(msaDays(i), alertDays);
// ---- repairs ----
export const openRepair = (i, repairs) => repairs.find((r) => r.tag === i.id && r.status !== 'Restored');
/** Restored, but no calibration dated on or after the restore date yet. */
export const recalNeeded = (r, items) => {
    const i = items.find((x) => x.id === r.tag);
    const l = i && latestCalibration(i);
    return r.status === 'Restored' && !!i && (!l || l.date < r.closedDate);
};
// ---- suppliers ----
export const isLab = (s) => /lab/i.test(s.type) || s.type === 'Both';
export const ACC_LABEL = { active: 'Active', expiring: 'Expiring soon', expired: 'Expired', none: 'Not accredited' };
export const accDays = (s) => daysUntil(s.accreditationExpiry);
export const accState = (s, alertDays = 60) => {
    if (!s.accreditationNo)
        return 'none';
    const d = accDays(s);
    return d < 0 ? 'expired' : d <= alertDays ? 'expiring' : 'active';
};
/** Issue rate = share of calibrations on an equipment supplier's instruments that were not a clean Pass. */
export function supplierStats(s, items) {
    const supplied = items.filter((i) => i.supplierId === s.id);
    let records = 0, bad = 0;
    supplied.forEach((i) => i.calibrations.forEach((c) => { records++; if (c.result !== 'Pass')
        bad++; }));
    const done = [];
    items.forEach((i) => i.calibrations.forEach((c) => { if (c.labId === s.id)
        done.push({ i, c }); }));
    done.sort((a, b) => b.c.date.localeCompare(a.c.date));
    const rate = records ? bad / records : 0;
    const rating = !supplied.length || isLab(s) ? '' : rate < 0.15 ? 'Good' : rate < 0.35 ? 'Watch' : 'Problem';
    return {
        supplied, records, bad, rate,
        spend: supplied.reduce((a, i) => a + (+i.price || 0), 0),
        yearlyCalibrationCost: supplied.reduce((a, i) => a + ((+i.calibrationCost || 0) * 12) / i.intervalMonths, 0),
        done, rating,
    };
}
export const isFuture = (s) => parse(s) > today();
