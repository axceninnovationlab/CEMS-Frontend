import { fmt } from './dates';
import { daysLeft, msaDays, msaNextDue, nextDue, accDays } from './rules';
/** Sample contact details derived from a name. Replace with the real owner contact fields from the API. */
export function sampleContact(name) {
    let n = 0;
    for (const c of name)
        n = (n * 31 + c.charCodeAt(0)) % 9000;
    return { email: name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@example.com', phone: '+60 12-' + String(300 + (n % 600)).padStart(3, '0') + ' ' + String(1000 + n).slice(-4) };
}
const when = (d, due) => d < 0 ? `is OVERDUE by ${-d} day${d < -1 ? 's' : ''} (was due ${fmt(due)})` : d === 0 ? `is due TODAY (${fmt(due)})` : `is due in ${d} day${d === 1 ? '' : 's'} (${fmt(due)})`;
export function calibrationDraft(i, kind) {
    const m = kind === 'MSA';
    const d = m ? msaDays(i) : daysLeft(i), due = m ? msaNextDue(i) : nextDue(i);
    const what = m ? 'MSA study' : 'calibration', c = sampleContact(i.owner);
    return {
        kind, refId: i.id, person: i.owner, first: i.owner.split(' ')[0], phone: c.phone, email: c.email,
        title: m ? 'MSA Reminder' : 'Calibration Reminder',
        reason: `${m ? 'MSA study' : 'Calibration'} ${when(d, due)}`,
        line: `the ${what} for ${i.name} (${i.id}) ${when(d, due)}.`, extra: `Location: ${i.location}`,
        ask: m ? 'Please arrange the MSA study and upload the report in CEMS.' : 'Please arrange calibration and upload the certificate in CEMS.',
        subject: `${d < 0 ? 'OVERDUE' : 'Reminder'}: ${what} ${i.id} ${i.name}`, sampleName: `Quotation-${i.id}.pdf`,
    };
}
export function accreditationDraft(s) {
    const d = accDays(s);
    const w = d < 0 ? `expired ${Math.abs(d)} day${d < -1 ? 's' : ''} ago (on ${fmt(s.accreditationExpiry)})` : d === 0 ? `expires TODAY (${fmt(s.accreditationExpiry)})` : `expires in ${d} day${d === 1 ? '' : 's'} (${fmt(s.accreditationExpiry)})`;
    return {
        kind: 'Accreditation', refId: s.id, person: s.contactName, first: s.contactName.split(' ')[0], phone: s.phone, email: s.email,
        title: 'Accreditation Certificate Reminder', reason: `${s.standard} accreditation ${w}`,
        line: `the ${s.standard} accreditation (${s.accreditationNo}) of ${s.name} ${w}.`, extra: '',
        ask: 'Please send us your renewed accreditation certificate.',
        subject: `Action needed: accreditation certificate ${d < 0 ? 'expired' : 'expiring'} (${s.accreditationNo})`, sampleName: `Request-${s.accreditationNo}.pdf`,
    };
}
export const reminderBody = (r) => `Hi ${r.first},\n\n${r.line}\n${r.extra ? r.extra + '\n' : ''}\n${r.ask}\n\nAutomatic message from the Calibration Equipment Management System.`;
