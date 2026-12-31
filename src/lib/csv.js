import { todayIso } from './dates';
export const IMPORT_COLUMNS = {
    instruments: ['Tag', 'Name', 'Type', 'Model', 'Serial', 'Location', 'Owner', 'IntervalMonths', 'LastCalibrated', 'Supplier', 'PurchasePrice', 'CalibrationCost'],
    history: ['Tag', 'Date', 'Lab', 'CertificateNo', 'Result'],
    suppliers: ['Name', 'Type', 'Contact', 'Phone', 'Email', 'Standard', 'AccreditationNo', 'ValidUntil', 'Scope'],
};
export const IMPORT_SAMPLE = {
    instruments: [['MIC-101', 'Digital Micrometer 25-50mm', 'Micrometer', 'Mitutoyo MDC-50', 'SN90001', 'Press Shop A', 'Aziz Rahman', '12', '2025-11-20', 'Nippon Gauge Trading (M) Sdn Bhd', '520', '80']],
    history: [['MIC-001', '2023-11-20', 'Metro Calibration Services', 'CERT-2023-0450', 'Pass']],
    suppliers: [['Example Supplies Sdn Bhd', 'Equipment supplier', 'Jane Tan', '+60 3-5555 0900', 'jane@example.com', 'ISO 9001', 'QMS-0001', '2027-06-30', 'Gauges']],
};
export const toCsv = (cols, rows) => [cols, ...rows].map((r) => r.map((v) => (/[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v)).join(',')).join('\r\n');
export function parseCsv(t) {
    const rows = [];
    let r = [];
    let c = '';
    let q = false;
    const endRow = () => { r.push(c); c = ''; if (r.some((x) => x.trim() !== ''))
        rows.push(r); r = []; };
    for (let k = 0; k < t.length; k++) {
        const ch = t[k];
        if (q) {
            if (ch === '"') {
                if (t[k + 1] === '"') {
                    c += '"';
                    k++;
                }
                else
                    q = false;
            }
            else
                c += ch;
        }
        else if (ch === '"')
            q = true;
        else if (ch === ',') {
            r.push(c);
            c = '';
        }
        else if (ch === '\n' || ch === '\r') {
            if (ch === '\r' && t[k + 1] === '\n')
                k++;
            endRow();
        }
        else
            c += ch;
    }
    if (c !== '' || r.length)
        endRow();
    return rows;
}
/** Friendly header names people use in their own Excel sheets, mapped to the template columns. */
const ALIASES = {
    Tag: ['tag', 'tagno', 'equipmentid', 'equipmentno', 'instrumentid', 'idno', 'assetno', 'controlno'],
    Name: ['name', 'equipment', 'equipmentname', 'instrument', 'instrumentname', 'description'],
    Type: ['type', 'category', 'equipmenttype'],
    Model: ['model', 'makemodel', 'brandmodel'],
    Serial: ['serial', 'serialno', 'serialnumber', 'sn'],
    Location: ['location', 'area', 'department', 'dept'],
    Owner: ['owner', 'user', 'incharge', 'personincharge', 'pic'],
    IntervalMonths: ['intervalmonths', 'interval', 'calibrationinterval', 'frequencymonths', 'freq'],
    LastCalibrated: ['lastcalibrated', 'lastcalibration', 'lastcaldate', 'calibrationdate', 'lastcalibrationdate', 'caldate'],
    Supplier: ['supplier', 'vendor', 'supplier name'],
    PurchasePrice: ['purchaseprice', 'price', 'cost'],
    CalibrationCost: ['calibrationcost', 'costpercalibration', 'calcost'],
    Date: ['date', 'calibrationdate', 'caldate'],
    Lab: ['lab', 'calibrationlab', 'calibratedby'],
    CertificateNo: ['certificateno', 'certno', 'certificatenumber', 'certificate'],
    Result: ['result', 'status', 'outcome'],
    Contact: ['contact', 'contactperson', 'pic'],
    Phone: ['phone', 'tel', 'telephone', 'mobile', 'contactno'],
    Email: ['email', 'emailaddress'],
    Standard: ['standard', 'accreditation', 'accreditationstandard'],
    AccreditationNo: ['accreditationno', 'accreditationnumber', 'certno'],
    ValidUntil: ['validuntil', 'expiry', 'expirydate', 'accreditationexpiry', 'validity'],
    Scope: ['scope'],
};
const norm = (h) => h.toLowerCase().replace(/^\ufeff/, '').replace(/[^a-z0-9]/g, '');
/** Accept DD/MM/YYYY, DD-MM-YYYY and "5 Nov 2025" as well as YYYY-MM-DD. Returns the input unchanged if it is not a date. */
export function normalizeDate(s) {
    const t = s.trim();
    let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
    if (m)
        return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (/^[0-9]{1,2} [A-Za-z]{3,9} \d{4}$/.test(t)) {
        const d = new Date(t + ' 12:00');
        if (!isNaN(+d))
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    m = /^(\d{4}-\d{2}-\d{2})/.exec(t);
    return m ? m[1] : t;
}
/** Client-side check so users see problems before uploading. The server MUST validate again. */
export function validateImport(kind, rows, items, suppliers) {
    const cols = IMPORT_COLUMNS[kind];
    const head = rows[0].map(norm);
    const idx = cols.map((c) => head.findIndex((h) => h === norm(c) || (ALIASES[c] || []).includes(h)));
    const miss = cols.filter((_, k) => idx[k] < 0);
    if (miss.length)
        return { ok: [], bad: [{ row: 1, msg: 'Missing column(s): ' + miss.join(', ') }] };
    const ok = [];
    const bad = [];
    const seen = new Set();
    const dateOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+new Date(s)) && s <= todayIso();
    rows.slice(1).forEach((r, n) => {
        const row = n + 2;
        const o = {};
        cols.forEach((c, k) => { o[c] = (r[idx[k]] || '').trim(); });
        for (const dc of ['LastCalibrated', 'Date', 'ValidUntil'])
            if (dc in o)
                o[dc] = normalizeDate(o[dc]);
        if (kind === 'instruments') {
            const t = o.Tag.toUpperCase();
            if (!o.Tag || !o.Name)
                return void bad.push({ row, msg: 'Tag and Name are required' });
            if (items.some((x) => x.id === t) || seen.has(t))
                return void bad.push({ row, msg: `Tag ${t} already exists` });
            if (!(+o.IntervalMonths > 0))
                return void bad.push({ row, msg: 'IntervalMonths must be a number' });
            if (!dateOk(o.LastCalibrated))
                return void bad.push({ row, msg: 'LastCalibrated must be YYYY-MM-DD and not in the future' });
            seen.add(t);
            ok.push(o);
        }
        else if (kind === 'history') {
            if (!items.some((x) => x.id === o.Tag.toUpperCase()))
                return void bad.push({ row, msg: 'Unknown tag ' + o.Tag });
            if (!dateOk(o.Date))
                return void bad.push({ row, msg: 'Date must be YYYY-MM-DD and not in the future' });
            if (!['Pass', 'Adjusted', 'Fail'].includes(o.Result))
                return void bad.push({ row, msg: 'Result must be Pass, Adjusted or Fail' });
            ok.push(o);
        }
        else {
            const k = o.Name.toLowerCase();
            if (!k)
                return void bad.push({ row, msg: 'Name is required' });
            if (suppliers.some((x) => x.name.toLowerCase() === k) || seen.has(k))
                return void bad.push({ row, msg: 'Supplier already exists' });
            seen.add(k);
            ok.push(o);
        }
    });
    return { ok, bad };
}
