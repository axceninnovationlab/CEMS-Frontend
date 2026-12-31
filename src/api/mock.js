import { addMonths, iso, today, todayIso } from '../lib/dates';
import { msaResult, latestCalibration } from '../lib/rules';
import { buildEml } from '../lib/eml';
import { readBase64 } from '../lib/files';
const KEY = 'cems-mock-v1';
const USERS = [
    { id: 'U1', name: 'Admin (demo)', email: 'admin@example.com', role: 'admin', password: 'admin123' },
    { id: 'U2', name: 'Staff (demo)', email: 'staff@example.com', role: 'staff', password: 'staff123' },
];
const rel = (n) => iso(addDays_(n));
function addDays_(n) { const d = today(); d.setDate(d.getDate() + n); return d; }
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function seed() {
    const d = (n) => rel(n);
    const suppliers = [
        { id: 'S1', name: 'Nippon Gauge Trading (M) Sdn Bhd', type: 'Equipment supplier', contactName: 'Tan Kok Wei', phone: '+60 3-5555 0101', email: 'sales@nippongauge.example.com', standard: 'ISO 9001', accreditationNo: 'QMS-DEMO-1001', accreditationExpiry: d(180), scope: 'Hand-held dimensional gauges' },
        { id: 'S2', name: 'Precision Metrology Supplies Sdn Bhd', type: 'Equipment supplier', contactName: 'Rahim Ismail', phone: '+60 3-5555 0102', email: 'info@precisionmetrology.example.com', standard: 'None', accreditationNo: '', accreditationExpiry: '', scope: 'CMM, balances, optical and temperature equipment' },
        { id: 'S3', name: 'TorqueTech Malaysia Sdn Bhd', type: 'Equipment supplier', contactName: 'Priya Nair', phone: '+60 3-5555 0103', email: 'orders@torquetech.example.com', standard: 'ISO 9001', accreditationNo: 'QMS-DEMO-1003', accreditationExpiry: d(25), scope: 'Torque wrenches and screwdrivers' },
        { id: 'S4', name: 'Delta Instruments & Controls', type: 'Equipment supplier', contactName: 'Chong Mei Yee', phone: '+60 3-5555 0104', email: 'sales@deltainstruments.example.com', standard: 'ISO 9001', accreditationNo: 'QMS-DEMO-1004', accreditationExpiry: d(-40), scope: 'Pressure, flow, temperature and electrical instruments' },
        { id: 'S5', name: 'Metro Calibration Services', type: 'Calibration lab', contactName: 'Dr. Hasnah Yusof', phone: '+60 3-5555 0201', email: 'lab@metrocal.example.com', standard: 'ISO/IEC 17025 (SAMM)', accreditationNo: 'SAMM-DEMO-201', accreditationExpiry: d(420), scope: 'Dimensional, torque, pressure' },
        { id: 'S6', name: 'Apex Metrology Lab', type: 'Calibration lab', contactName: 'Lee Chun Hong', phone: '+60 3-5555 0202', email: 'lab@apexmetrology.example.com', standard: 'ISO/IEC 17025 (SAMM)', accreditationNo: 'SAMM-DEMO-202', accreditationExpiry: d(45), scope: 'Temperature, electrical, mass' },
        { id: 'S7', name: 'Sigma Calibration Centre', type: 'Calibration lab', contactName: 'Suresh Kumar', phone: '+60 3-5555 0203', email: 'lab@sigmacal.example.com', standard: 'ISO/IEC 17025 (SAMM)', accreditationNo: 'SAMM-DEMO-203', accreditationExpiry: d(-20), scope: 'Dimensional, flow, optical' },
        { id: 'S8', name: 'In-house Metrology Lab', type: 'Calibration lab', contactName: 'QA Department', phone: 'Internal', email: 'qa@company.example.com', standard: 'Internal', accreditationNo: '', accreditationExpiry: '', scope: 'Routine in-house checks' },
    ];
    const LABS = ['S5', 'S6', 'S7', 'S8'];
    // tag, name, type, model, location, owner, interval, last calibration (days ago), supplier, price, cal cost
    const rows = [
        ['MIC-001', 'Digital Micrometer 0-25mm', 'Micrometer', 'Mitutoyo MDC-25', 'Press Shop A', 'Aziz Rahman', 12, -340, 'S1', 450, 80],
        ['VER-014', 'Vernier Caliper 150mm', 'Caliper', 'Mitutoyo CD-6', 'Press Shop A', 'Aziz Rahman', 12, -395, 'S1', 320, 60],
        ['CMM-002', 'Coordinate Measuring Machine', 'CMM', 'Zeiss Contura', 'QA Lab', 'Lim Wei Jie', 12, -120, 'S2', 285000, 3500],
        ['TQW-021', 'Torque Wrench 20-100Nm', 'Torque', 'Norbar 100', 'Assembly Line 2', 'Nurul Huda', 6, -150, 'S3', 1800, 220],
        ['TQW-022', 'Torque Wrench 5-25Nm', 'Torque', 'Norbar 25', 'Assembly Line 2', 'Nurul Huda', 6, -205, 'S3', 1500, 220],
        ['PRG-007', 'Pressure Gauge 0-10 bar', 'Pressure', 'Wika 213.53', 'Utility Room', 'Kumar S.', 12, -352, 'S4', 620, 150],
        ['TMP-003', 'Thermocouple Calibrator', 'Temperature', 'Fluke 724', 'QA Lab', 'Lim Wei Jie', 12, -200, 'S2', 12500, 280],
        ['OVN-010', 'Oven Temperature Sensor', 'Temperature', 'Omega PT100', 'Heat Treatment', 'Tan Mei Ling', 6, -170, 'S4', 380, 280],
        ['BAL-005', 'Precision Balance 0.1mg', 'Balance', 'Mettler XS205', 'Chemical Lab', 'Tan Mei Ling', 12, -300, 'S2', 18500, 350],
        ['HGT-009', 'Height Gauge 300mm', 'Gauge', 'Mitutoyo 570-312', 'Press Shop B', 'Aziz Rahman', 12, -60, 'S1', 5200, 120],
        ['DMM-016', 'Digital Multimeter', 'Electrical', 'Fluke 87V', 'Maintenance', 'Kumar S.', 12, -330, 'S4', 2400, 260],
        ['PRB-018', 'Dial Test Indicator', 'Gauge', 'Mitutoyo 513-404', 'Press Shop B', 'Aziz Rahman', 12, -90, 'S1', 420, 120],
        ['MSC-004', 'Microscope Stage Scale', 'Optical', 'Nikon NIS', 'QA Lab', 'Lim Wei Jie', 24, -500, 'S2', 3600, 300],
        ['TQS-025', 'Torque Screwdriver', 'Torque', 'Tohnichi 2 NCL', 'Assembly Line 1', 'Nurul Huda', 6, -178, 'S3', 950, 220],
        ['FLM-011', 'Flow Meter 0-50 L/min', 'Flow', 'Endress E+H', 'Utility Room', 'Kumar S.', 12, -368, 'S4', 4800, 400],
        ['GAU-002', 'Dial Gauge 0-10mm (old)', 'Gauge', 'Mitutoyo 2046', 'Press Shop A', 'Aziz Rahman', 12, -420, 'S1', 280, 120],
    ];
    const RES = {
        'TQW-022': ['Pass', 'Adjusted', 'Adjusted'], 'TQS-025': ['Pass', 'Pass', 'Adjusted'], 'PRG-007': ['Pass', 'Fail', 'Adjusted'],
        'OVN-010': ['Pass', 'Adjusted', 'Fail'], 'FLM-011': ['Pass', 'Adjusted', 'Pass'],
    };
    const MSA = {
        'MIC-001': [12, -250, 8.2], 'VER-014': [12, -390, 14.5], 'CMM-002': [6, -100, 6.1], 'HGT-009': [12, -40, 9.4],
        'TQW-021': [12, -200, 11.0], 'TQW-022': [12, -340, 18.7], 'PRB-018': [12, -60, 7.5], 'MSC-004': [12, -300, 9.9],
    };
    const items = rows.map((r, i) => {
        const last = rel(r[7]);
        const calibrations = [];
        for (let k = 2; k >= 0; k--) {
            const date = addMonths(last, -r[6] * k);
            calibrations.push({
                id: `C-${r[0]}-${k}`, date, labId: LABS[(i + k) % 4], certificateNo: `CERT-${date.slice(0, 4)}-${String(100 + i * 3 + k).padStart(4, '0')}`,
                result: (RES[r[0]] || [])[2 - k] || 'Pass', cost: r[10], fileName: `CERT-${date.slice(0, 4)}-${100 + i * 3 + k}.pdf`, enteredAt: date, enteredBy: r[5],
            });
        }
        const inst = {
            id: r[0], name: r[1], type: r[2], model: r[3], serial: 'SN' + (48200 + i * 37), location: r[4], owner: r[5],
            intervalMonths: r[6], supplierId: r[8], price: r[9], calibrationCost: r[10], calibrations,
        };
        const m = MSA[r[0]];
        if (m) {
            const l = rel(m[1]);
            const mk = (date, grr, n) => ({ id: `M-${r[0]}-${n}`, date, grr, result: msaResult(grr), enteredAt: date, enteredBy: r[5] });
            inst.msa = { intervalMonths: m[0], studies: [mk(addMonths(l, -m[0]), +(m[2] + 1.3).toFixed(1), 0), mk(l, m[2], 1)] };
        }
        if (r[0] === 'GAU-002') {
            inst.obsoleteDate = rel(-45);
            inst.obsoleteReason = 'Replaced by MIC-001';
        }
        return inst;
    });
    const repairs = [
        { id: 'R1', tag: 'OVN-010', reportedDate: d(-12), reason: 'Sensor drift found during calibration', supplierId: 'S4', appointmentDate: d(5), expectedReturn: d(12), status: 'Scheduled', note: '', closedDate: '' },
        { id: 'R2', tag: 'DMM-016', reportedDate: d(-30), reason: 'Display fault', supplierId: 'S4', appointmentDate: d(-20), expectedReturn: d(3), status: 'In repair', note: 'Waiting for spare part', closedDate: '' },
        { id: 'R3', tag: 'PRB-018', reportedDate: d(-25), reason: 'Stylus damaged', supplierId: 'S1', appointmentDate: d(-18), expectedReturn: d(-8), status: 'Restored', note: '', closedDate: d(-6) },
    ];
    const sent = [{
            id: 'M0', sentAt: addDays_(-2).toISOString(), kind: 'Calibration', refId: 'MIC-001', recipientName: 'Aziz Rahman', recipientEmail: 'aziz.rahman@example.com',
            recipientPhone: '+60 12-555 0100', channels: ['WhatsApp', 'Email'], cc: 'ops-team@example.com', subject: 'Reminder: calibration MIC-001 Digital Micrometer 0-25mm',
            body: 'Hi Aziz,\n\nThe calibration for Digital Micrometer 0-25mm (MIC-001) is due soon.\n\nAutomatic message from the Calibration Equipment Management System.',
            attachmentName: 'Quotation-MIC-001.pdf', sentBy: 'Admin (demo)',
        }];
    return { items, suppliers, repairs, sent, settings: { alertDays: 30, opsMailbox: 'ops-team@example.com' }, userId: null };
}
let db = (() => {
    try {
        const r = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (r && r.items)
            return r;
    }
    catch { /* ignore */ }
    return seed();
})();
const save = () => { try {
    localStorage.setItem(KEY, JSON.stringify(db));
}
catch { /* storage full or blocked */ } };
const me = () => { const u = USERS.find((x) => x.id === db.userId); if (!u)
    throw new Error('Not signed in'); return u; };
const admin = () => me();
const requireAdmin = () => { const u = me(); if (u.role !== 'admin')
    throw new Error('Admin only'); return u; };
const strip = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const find = (tag) => { const i = db.items.find((x) => x.id === tag); if (!i)
    throw new Error('Instrument not found'); return i; };
const htmlBlob = (title, rows) => {
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return new Blob([`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title></head><body style="font-family:Georgia,serif;max-width:640px;margin:40px auto;border:2px solid #0f5fa8;padding:28px"><h2 style="text-align:center;color:#0f5fa8">${esc(title)}</h2><table cellpadding="6">${rows.map(([a, b]) => `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table><p style="color:#c4302b;text-align:center;font:bold 12px system-ui">SAMPLE DOCUMENT – DEMO ONLY. The real system stores and serves the uploaded file.</p></body></html>`], { type: 'text/html' });
};
export const mockApi = {
    async login(email, password) {
        const u = USERS.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
        if (!u)
            throw new Error('Wrong email or password');
        db.userId = u.id;
        save();
        return strip(u);
    },
    async logout() { db.userId = null; save(); },
    async me() { const u = USERS.find((x) => x.id === db.userId); return u ? strip(u) : null; },
    async listUsers() { requireAdmin(); return USERS.map((u) => ({ ...strip(u), created_at: '' })); },
    async createStaff(data) {
        requireAdmin();
        const email = String(data.email || '').trim().toLowerCase();
        if (USERS.some((u) => u.email.toLowerCase() === email)) throw new Error('An account with this email already exists');
        const user = { id: uid('U'), name: String(data.name || '').trim(), email, role: 'staff', password: data.password };
        USERS.push(user);
        return strip(user);
    },
    async listInstruments() { me(); return structuredClone(db.items); },
    async createInstrument(n) {
        const u = admin();
        if (db.items.some((x) => x.id === n.id))
            throw new Error(`Tag ${n.id} already exists`);
        const inst = {
            id: n.id, name: n.name, type: n.type, model: n.model, serial: n.serial, location: n.location, owner: n.owner, intervalMonths: n.intervalMonths,
            supplierId: n.supplierId, price: n.price, calibrationCost: n.calibrationCost, rangeMin: n.rangeMin, rangeMax: n.rangeMax, unit: n.unit, tolerance: n.tolerance,
            calibrations: [{ id: uid('C'), date: n.lastCalibrated, labId: n.calibrationLabId || 'S8', certificateNo: 'ONBOARD-' + n.id, result: 'Pass', enteredAt: todayIso(), enteredBy: u.name }],
        };
        if (n.msa)
            inst.msa = { intervalMonths: n.msa.intervalMonths, studies: [{ id: uid('M'), date: n.msa.lastStudy || todayIso(), grr: n.msa.grr, result: n.msa.grr < 10 ? 'Acceptable' : n.msa.grr <= 30 ? 'Conditional' : 'Not acceptable', enteredAt: todayIso(), enteredBy: u.name }] };
        db.items.push(inst);
        save();
        return structuredClone(inst);
    },
    async updateInstrument(tag, n) {
        admin();
        const i = find(tag);
        Object.assign(i, { name: n.name, type: n.type, model: n.model, serial: n.serial, location: n.location,
            owner: n.owner, ownerEmail: n.ownerEmail, ownerPhone: n.ownerPhone, intervalMonths: n.intervalMonths,
            supplierId: n.supplierId, price: n.price, calibrationCost: n.calibrationCost });
        save();
        return structuredClone(i);
    },
    async recordCalibration(tag, n) {
        const u = admin();
        const i = find(tag);
        const c = { id: uid('C'), date: n.date, labId: n.labId, certificateNo: n.certificateNo, result: n.result, cost: i.calibrationCost, fileName: n.file?.name, enteredAt: todayIso(), enteredBy: u.name };
        i.calibrations.push(c);
        i.calibrations.sort((a, b) => a.date.localeCompare(b.date));
        if (n.needsRepair)
            db.repairs.push({ id: uid('R'), tag, reportedDate: todayIso(), reason: n.needsRepair.reason || 'Found during calibration', supplierId: n.needsRepair.supplierId, appointmentDate: n.needsRepair.appointmentDate || '', expectedReturn: '', status: n.needsRepair.appointmentDate ? 'Scheduled' : 'Reported', note: '', closedDate: '' });
        save();
        return c;
    },
    async recordMsaStudy(tag, n) {
        const u = admin();
        const i = find(tag);
        const s = { id: uid('M'), date: n.date, grr: n.grr, result: msaResult(n.grr), enteredAt: todayIso(), enteredBy: u.name };
        if (!i.msa)
            i.msa = { intervalMonths: n.intervalMonths, studies: [] };
        i.msa.intervalMonths = n.intervalMonths;
        i.msa.studies.push(s);
        i.msa.studies.sort((a, b) => a.date.localeCompare(b.date));
        save();
        return s;
    },
    async markObsolete(tag, reason) { admin(); const i = find(tag); i.obsoleteDate = todayIso(); i.obsoleteReason = reason; save(); },
    async reinstate(tag) { admin(); const i = find(tag); delete i.obsoleteDate; delete i.obsoleteReason; save(); },
    async getCalibrationFile(id) {
        me();
        for (const i of db.items) {
            const c = i.calibrations.find((x) => x.id === id);
            if (c) {
                const lab = db.suppliers.find((s) => s.id === c.labId)?.name || '';
                const l = latestCalibration(i);
                return { fileName: c.certificateNo + '.html', blob: htmlBlob('CALIBRATION CERTIFICATE', [['Certificate no.', c.certificateNo], ['Laboratory', lab], ['Instrument', `${i.name} (${i.id})`], ['Serial no.', i.serial], ['Calibration date', c.date], ['Next due', addMonths(c.date, i.intervalMonths)], ['Result', c.result], ['Latest on record', l?.certificateNo || '']]) };
            }
        }
        throw new Error('File not found');
    },
    async getAccreditationFile(id) {
        me();
        const s = db.suppliers.find((x) => x.id === id);
        if (!s)
            throw new Error('Supplier not found');
        return { fileName: s.accreditationNo + '.html', blob: htmlBlob('CERTIFICATE OF ACCREDITATION', [['Organisation', s.name], ['Standard', s.standard], ['Certificate no.', s.accreditationNo], ['Scope', s.scope], ['Valid until', s.accreditationExpiry]]) };
    },
    async getSentEml(id) {
        me();
        const r = db.sent.find((x) => x.id === id);
        if (!r)
            throw new Error('Not found');
        return { fileName: r.subject.replace(/[^A-Za-z0-9 _.-]/g, '').slice(0, 60) + '.eml', blob: new Blob([buildEml(r)], { type: 'message/rfc822' }) };
    },
    async listSuppliers() { me(); return structuredClone(db.suppliers); },
    async createSupplier(n) { admin(); const s = { ...n, id: uid('S') }; db.suppliers.push(s); save(); return structuredClone(s); },
    async updateSupplier(id, n) {
        admin();
        const s = db.suppliers.find((x) => x.id === String(id));
        if (!s) throw new Error('Supplier not found');
        Object.assign(s, n);
        save();
        return structuredClone(s);
    },
    async listRepairs() { me(); return structuredClone(db.repairs); },
    async createRepair(n) {
        admin();
        find(n.tag);
        const r = { id: uid('R'), tag: n.tag, reportedDate: todayIso(), reason: n.reason, supplierId: n.supplierId, appointmentDate: n.appointmentDate || '', expectedReturn: n.expectedReturn || '', status: n.appointmentDate ? 'Scheduled' : 'Reported', note: '', closedDate: '' };
        db.repairs.push(r);
        save();
        return r;
    },
    async updateRepair(id, p) {
        admin();
        const r = db.repairs.find((x) => x.id === id);
        if (!r)
            throw new Error('Repair not found');
        Object.assign(r, p);
        r.closedDate = r.status === 'Restored' ? r.closedDate || todayIso() : '';
        save();
        return structuredClone(r);
    },
    async listSent() { me(); return structuredClone(db.sent); },
    async sendReminder(n) {
        const u = admin();
        const email = n.channels.includes('Email');
        let name = '', data = '';
        if (email) {
            if (n.attachment) {
                name = n.attachment.name;
                if (n.attachment.size < 300000)
                    data = await readBase64(n.attachment);
            }
            else if (n.sampleAttachmentName)
                name = n.sampleAttachmentName;
        }
        const r = { id: uid('M'), sentAt: new Date().toISOString(), kind: n.kind, refId: n.refId, recipientName: n.recipientName, recipientEmail: n.recipientEmail, recipientPhone: n.recipientPhone, channels: n.channels, cc: email ? n.cc : '', subject: n.subject, body: n.body, attachmentName: name, attachmentData: data || undefined, sentBy: u.name };
        db.sent.push(r);
        save();
        return structuredClone(r);
    },
    async getSettings() { me(); return { ...db.settings }; },
    async updateSettings(p) { admin(); Object.assign(db.settings, p); save(); return { ...db.settings }; },
    async importRows(kind, rows) {
        const u = admin();
        rows.forEach((o, n) => {
            if (kind === 'instruments') {
                const sp = db.suppliers.find((x) => x.name.toLowerCase() === (o.Supplier || '').toLowerCase());
                db.items.push({ id: o.Tag.toUpperCase(), name: o.Name, type: o.Type || 'Other', model: o.Model, serial: o.Serial, location: o.Location, owner: o.Owner, intervalMonths: +o.IntervalMonths, supplierId: sp?.id, price: +o.PurchasePrice || 0, calibrationCost: +o.CalibrationCost || 0, calibrations: [{ id: uid('C'), date: o.LastCalibrated, labId: 'S8', certificateNo: 'IMP-' + o.Tag.toUpperCase(), result: 'Pass', enteredAt: todayIso(), enteredBy: u.name }] });
            }
            else if (kind === 'history') {
                const i = find(o.Tag.toUpperCase());
                const lab = db.suppliers.find((s) => s.name === o.Lab);
                i.calibrations.push({ id: uid('C'), date: o.Date, labId: lab?.id || 'S8', certificateNo: o.CertificateNo || '—', result: o.Result, enteredAt: todayIso(), enteredBy: u.name });
                i.calibrations.sort((a, b) => a.date.localeCompare(b.date));
            }
            else {
                db.suppliers.push({ id: uid('S') + n, name: o.Name, type: /lab/i.test(o.Type) ? 'Calibration lab' : 'Equipment supplier', contactName: o.Contact, phone: o.Phone, email: o.Email, standard: o.Standard || 'None', accreditationNo: o.AccreditationNo, accreditationExpiry: o.ValidUntil, scope: o.Scope || '—' });
            }
        });
        save();
        return { imported: rows.length };
    },
};
/** For the demo only: wipes the browser copy and restores the sample data. */
export function resetMock() { db = seed(); save(); }
