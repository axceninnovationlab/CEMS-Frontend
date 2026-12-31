const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'cems-session-token';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function req(method, path, body) {
  const form = body instanceof FormData;
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !form) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method, headers, body: body ? (form ? body : JSON.stringify(body)) : undefined,
  });
  if (res.status === 204) return undefined;
  if (!res.ok) {
    let message = res.statusText;
    try { const data = await res.json(); message = data.error || data.message || message; } catch { /* non-JSON error */ }
    throw new ApiError(res.status, message);
  }
  return (res.headers.get('content-type') || '').includes('json') ? res.json() : undefined;
}

async function file(path) {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(BASE + path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError(res.status, res.statusText);
  const cd = res.headers.get('content-disposition') || '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  return { blob: await res.blob(), fileName: match ? decodeURIComponent(match[1]) : 'download' };
}

async function upload(input) {
  if (!input) return undefined;
  const form = new FormData(); form.append('file', input);
  return req('POST', '/files', form);
}
const supplierFromApi = (s) => ({
  ...s, id: String(s.id), contactName: s.person || '', standard: s.std || 'None',
  accreditationNo: s.accNo || '', accreditationExpiry: s.accExpiry || '',
});
const instrumentFromApi = (i) => ({
  ...i, id: i.id, location: i.loc || '', intervalMonths: Number(i.interval || 0),
  supplierId: i.supplier == null ? '' : String(i.supplier), price: Number(i.price || 0),
  calibrationCost: Number(i.calCost || 0), obsoleteDate: i.obsolete || '', obsoleteReason: i.obsReason || '',
  calibrations: (i.hist || []).map((c) => ({ id: String(c.id), date: c.date, labName: c.lab,
    certificateNo: c.cert, result: c.result, fileId: c.fileId, enteredAt: c.entered, enteredBy: c.enteredBy,
    labId: c.labId == null ? undefined : String(c.labId) })),
  msa: i.msaInterval ? { intervalMonths: Number(i.msaInterval), dueDate: i.msaDue, studies: (i.msaHist || []).map((s) => ({ ...s, id: String(s.id), enteredAt: s.enteredAt || s.entered })) } : undefined,
});
const calibrationFromApi = (c) => ({
  id: String(c.id), instrumentTag: c.tag, instrumentName: c.name, type: c.type, date: c.date,
  labName: c.lab || '', labId: c.labId == null ? undefined : String(c.labId), certificateNo: c.cert,
  result: c.result, fileId: c.fileId, enteredAt: c.enteredAt, enteredBy: c.enteredBy || '',
});
const repairFromApi = (r) => ({ ...r, id: String(r.id), supplierId: r.supplierId == null ? '' : String(r.supplierId),
  reportedDate: r.reported || '', appointmentDate: r.appt || '', expectedReturn: r.expected || '', closedDate: r.closed || '' });
const reminderFromApi = (r) => ({ ...r, id: String(r.id), sentAt: r.sent_at || r.sentAt,
  recipientName: r.recipient_name || r.recipientName || '', recipientEmail: r.email || r.recipientEmail || '',
  recipientPhone: r.phone || r.recipientPhone || '', attachmentName: r.attachment || '',
  channels: r.channels || [], cc: r.cc || '', subject: r.subject || '', body: r.body || '' });
const csv = (kind, rows) => {
  const colsByKind = {
    instruments: ['Tag','Name','Type','Model','Serial','Location','Owner','IntervalMonths','LastCalibrated','Supplier','PurchasePrice','CalibrationCost'],
    history: ['Tag','Date','Lab','CertificateNo','Result'],
    suppliers: ['Name','Type','Contact','Phone','Email','Standard','AccreditationNo','ValidUntil','Scope'],
  };
  const cols = colsByKind[kind];
  const quote = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  return [cols, ...rows.map((r) => cols.map((c) => r[c] ?? r[c[0].toLowerCase() + c.slice(1)]))]
    .map((row) => row.map(quote).join(',')).join('\r\n');
};

export const httpApi = {
  login: async (email, password) => { const result = await req('POST', '/auth/login', { email, password }); localStorage.setItem(TOKEN_KEY, result.token); return result.user; },
  logout: async () => { localStorage.removeItem(TOKEN_KEY); },
  me: async () => { if (!localStorage.getItem(TOKEN_KEY)) return null; try { return await req('GET', '/auth/me'); } catch (e) { if (e instanceof ApiError && e.status === 401) { localStorage.removeItem(TOKEN_KEY); return null; } throw e; } },
  register: (data) => req('POST', '/auth/register', data),
  requestPasswordReset: (email) => req('POST', '/auth/forgot-password', { email }),
  resetPassword: (token, password) => req('POST', '/auth/reset-password', { token, password }),
  listUsers: () => req('GET', '/users'),
  createStaff: (data) => req('POST', '/auth/register', { ...data, role: 'staff' }).then((result) => result.user),
  listInstruments: async () => (await req('GET', '/instruments')).map(instrumentFromApi),
  listCalibrations: async () => (await req('GET', '/calibrations')).map(calibrationFromApi),
  getInstrument: async (tag) => instrumentFromApi(await req('GET', `/instruments/${encodeURIComponent(tag)}`)),
  createInstrument: async (n) => {
    return instrumentFromApi(await req('POST', '/instruments', {
      id: n.id, name: n.name, type: n.type, model: n.model, serial: n.serial, loc: n.location,
      owner: n.owner, ownerEmail: n.ownerEmail, ownerPhone: n.ownerPhone, interval: n.intervalMonths, lastCalibrated: n.lastCalibrated, supplier: n.supplierId ? Number(n.supplierId) : null,
      price: n.price, calCost: n.calibrationCost, labId: n.calibrationLabId ? Number(n.calibrationLabId) : undefined,
      msa: n.msa ? { interval: n.msa.intervalMonths, lastStudy: n.msa.lastStudy, grr: n.msa.grr } : undefined,
    }));
  },
  updateInstrument: async (tag, n) => instrumentFromApi(await req('PUT', `/instruments/${encodeURIComponent(tag)}`, {
    name: n.name, type: n.type, model: n.model, serial: n.serial, loc: n.location, owner: n.owner,
    ownerEmail: n.ownerEmail, ownerPhone: n.ownerPhone, interval: n.intervalMonths,
    supplier: n.supplierId ? Number(n.supplierId) : null, price: n.price, calCost: n.calibrationCost,
  })),
  recordCalibration: async (tag, n) => { const uploaded = await upload(n.file); return req('POST', `/instruments/${encodeURIComponent(tag)}/calibrations`, {
    date: n.date, result: n.result, cert: n.certificateNo, labId: n.labId ? Number(n.labId) : undefined,
    fileId: uploaded?.id, repair: n.needsRepair ? { supplierId: n.needsRepair.supplierId ? Number(n.needsRepair.supplierId) : null,
      reason: n.needsRepair.reason, appt: n.needsRepair.appointmentDate } : undefined,
  }); },
  recordMsaStudy: async (tag, n) => { const uploaded = await upload(n.file); return req('POST', `/instruments/${encodeURIComponent(tag)}/msa`, {
    date: n.date, grr: n.grr, interval: n.intervalMonths, fileId: uploaded?.id,
  }); },
  markObsolete: (tag, reason) => req('PATCH', `/instruments/${encodeURIComponent(tag)}/obsolete`, { reason }),
  reinstate: (tag) => req('PATCH', `/instruments/${encodeURIComponent(tag)}/reinstate`),
  getCalibrationFile: async (id) => { const fileId = String(id); return file(`/files/${fileId}`); },
  getAccreditationFile: async (id) => { const supplier = await req('GET', `/suppliers/${id}`); if (!supplier.fileId) throw new ApiError(404, 'No accreditation file has been uploaded.'); return file(`/files/${supplier.fileId}`); },
  getSentEml: (id) => file(`/reminders/${id}/eml`),
  listSuppliers: async () => (await req('GET', '/suppliers')).map(supplierFromApi),
  createSupplier: async (n) => { const uploaded = await upload(n.file); return req('POST', '/suppliers', {
    name: n.name, type: n.type, person: n.contactName, phone: n.phone, email: n.email, std: n.standard,
    accNo: n.accreditationNo, accExpiry: n.accreditationExpiry, scope: n.scope, fileId: uploaded?.id,
  }); },
  updateSupplier: async (id, n) => { const uploaded = await upload(n.file); return req('PUT', `/suppliers/${encodeURIComponent(id)}`, {
    name: n.name, type: n.type, person: n.contactName, phone: n.phone, email: n.email, std: n.standard,
    accNo: n.accreditationNo, accExpiry: n.accreditationExpiry, scope: n.scope, ...(uploaded ? { fileId: uploaded.id } : {}),
  }); },
  listRepairs: async () => (await req('GET', '/repairs')).map(repairFromApi),
  createRepair: (n) => req('POST', '/repairs', { tag: n.tag, reason: n.reason, supplierId: n.supplierId ? Number(n.supplierId) : null,
    appt: n.appointmentDate || null, expected: n.expectedReturn || null }),
  updateRepair: (id, p) => req('PATCH', `/repairs/${id}`, { status: p.status, appt: p.appointmentDate, expected: p.expectedReturn, note: p.note }),
  listSent: async () => (await req('GET', '/reminders')).map(reminderFromApi),
  sendReminder: async (n) => { const uploaded = await upload(n.attachment); const sent = await req('POST', '/reminders', {
    kind: n.kind, ref: String(n.refId), channels: n.channels, cc: n.cc || undefined, fileId: uploaded?.id,
  }); return { ...reminderFromApi(sent), attachmentName: n.attachment?.name || '' }; },
  getSettings: async () => { const s = await req('GET', '/settings'); return { ...s, opsMailbox: s.ccEmail || '' }; },
  updateSettings: (p) => req('PUT', '/settings', { alertDays: p.alertDays, ccEmail: p.opsMailbox }),
  importRows: async (kind, rows) => { const form = new FormData(); form.append('file', new Blob([csv(kind, rows)], { type: 'text/csv' }), `${kind}.csv`); return req('POST', `/import/${kind}`, form); },
};
