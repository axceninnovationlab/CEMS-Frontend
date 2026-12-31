import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAll } from '../app/data';
import { useAuth } from '../app/auth';
import { Drawer, useModal } from '../app/modal';
import { AccPill, Empty, Kpi, Loading, Mute, PageHead, Pill, StatusPill } from '../components/ui';
import FilePreview from '../dialogs/FilePreview';
import ReminderDialog from '../dialogs/ReminderDialog';
import SupplierForm from '../dialogs/SupplierForm';
import { accDays, accState, ACC_LABEL, calStatus, isLab, supplierStats } from '../lib/rules';
import { accreditationDraft } from '../lib/messages';
import { fmt, money } from '../lib/dates';
const RATING_TONE = { Good: 'valid', Watch: 'soon', Problem: 'over' };
export default function Suppliers() {
    const d = useAll();
    const { isAdmin } = useAuth();
    const modal = useModal();
    const { id } = useParams();
    const nav = useNavigate();
    const [q, setQ] = useState('');
    const [st, setSt] = useState('');
    if (!d.ready)
        return <Loading />;
    const rows = d.suppliers.filter((x) => (!st || accState(x) === st) && (!q || [x.name, x.type, x.accreditationNo, x.contactName, x.scope].join(' ').toLowerCase().includes(q.toLowerCase())));
    const stats = d.suppliers.map((s) => supplierStats(s, d.items));
    const cur = id ? d.suppliers.find((s) => s.id === id) : undefined;
    return (<>
      <PageHead title="Suppliers" sub="Who supplies and calibrates your instruments, whether they are accredited, and how reliable they are."/>
      <div className="grid k4" style={{ marginBottom: 14 }}>
        <Kpi n={d.suppliers.length} label="Suppliers on file"/>
        <Kpi n={d.suppliers.filter((s) => accState(s) === 'active').length} tone="ok" label="Accreditation active"/>
        <Kpi n={d.suppliers.filter((s) => ['expiring', 'expired'].includes(accState(s))).length} tone="warn" label="Accreditation expiring or expired"/>
        <Kpi n={stats.filter((s) => s.rating === 'Problem').length} tone="bad" label="Suppliers with a problem record"/>
      </div>
      <div className="bar">
        <input type="search" placeholder="Search supplier, type, accreditation no…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search suppliers"/>
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Accreditation"><option value="">All accreditation</option>{Object.entries(ACC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn p" onClick={() => modal.open(<SupplierForm />, 'min(620px,94%)')}>+ Add supplier</button>
      </div>
      <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
        <thead><tr><th>Supplier</th><th>Type</th><th>Accreditation</th><th>Valid until</th><th>Provided</th><th>Issue rate</th><th>Purchase value</th><th>Rating</th>{isAdmin && <th>Actions</th>}</tr></thead>
        <tbody>{rows.length ? rows.map((x) => {
            const t = supplierStats(x, d.items);
            const lab = isLab(x);
            return (<tr key={x.id} className="click" onClick={() => nav(`/suppliers/${x.id}`)}>
            <td><Link className="plain" to={`/suppliers/${x.id}`}>{x.name}</Link></td><td>{x.type}</td>
            <td><AccPill s={accState(x)}/><div className="mute small">{x.standard}{x.accreditationNo ? ' · ' + x.accreditationNo : ''}</div></td>
            <td>{x.accreditationNo ? <>{fmt(x.accreditationExpiry)}<div className="mute small">{accDays(x) < 0 ? Math.abs(accDays(x)) + ' d ago' : 'in ' + accDays(x) + ' d'}</div></> : <Mute>—</Mute>}</td>
            <td>{lab ? t.done.length + ' calibrations' : t.supplied.length + ' instruments'}</td>
            <td>{lab || !t.records ? <Mute>—</Mute> : Math.round(t.rate * 100) + '%'}</td>
            <td>{lab ? <Mute>—</Mute> : money(t.spend)}</td>
            <td>{t.rating ? <Pill kind={RATING_TONE[t.rating]}>{t.rating}</Pill> : <Mute>—</Mute>}</td>
            {isAdmin && <td><button className="btn" onClick={(e) => { e.stopPropagation(); modal.open(<SupplierForm supplier={x}/>, 'min(620px,94%)'); }}>Edit</button></td>}
          </tr>);
        }) : <Empty cols={isAdmin ? 9 : 8}>No suppliers match.</Empty>}</tbody>
      </table></div></div>
      <p className="mute" style={{ marginTop: 8 }}>Issue rate = share of an equipment supplier's calibrations that needed adjustment or failed. Click a row for details.</p>
      {id && <Drawer onClose={() => nav('/suppliers')}>{cur ? <SupplierDrawer id={cur.id} onClose={() => nav('/suppliers')}/> : <p>Supplier not found.</p>}</Drawer>}
    </>);
}
function SupplierDrawer({ id, onClose }) {
    const d = useAll();
    const { isAdmin } = useAuth();
    const modal = useModal();
    const x = d.suppliers.find((s) => s.id === id);
    const t = supplierStats(x, d.items), lab = isLab(x), state = accState(x);
    const H = { fontSize: 13, color: 'var(--mute)', textTransform: 'uppercase', letterSpacing: '.04em', margin: '18px 0 6px' };
    return (<>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <div><span className="mute">{x.type}</span><h1 style={{ marginTop: 2 }}>{x.name}</h1></div>
        <button className="btn" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div><AccPill s={state}/>{x.accreditationNo && <> <Mute>valid until {fmt(x.accreditationExpiry)}</Mute></>}</div>
      <dl className="dl">
        <dt>Contact</dt><dd>{x.contactName}</dd><dt>Phone</dt><dd>{x.phone}</dd><dt>Email</dt><dd>{x.email}</dd>
        <dt>Standard</dt><dd>{x.standard}</dd><dt>Certificate no.</dt><dd className="mono">{x.accreditationNo || '—'}</dd><dt>Scope</dt><dd>{x.scope}</dd>
        {!lab && <><dt>Issue rate</dt><dd>{t.records ? Math.round(t.rate * 100) + '% (' + t.bad + ' of ' + t.records + ')' : '—'}</dd>
          <dt>Purchase value</dt><dd>{money(t.spend)}</dd><dt>Calibration cost / yr</dt><dd>{money(Math.round(t.yearlyCalibrationCost))}</dd></>}
      </dl>
      <div className="bar">
        {isAdmin && <button className="btn" onClick={() => modal.open(<SupplierForm supplier={x}/>, 'min(620px,94%)')}>Edit supplier</button>}
        {x.accreditationNo && x.fileId && <button className="btn" onClick={() => modal.open(<FilePreview title={x.accreditationNo} load={() => api.getAccreditationFile(x.id)}/>, 'min(640px,94%)')}>View accreditation certificate</button>}
        <button className="btn p" disabled={!x.accreditationNo} title={!x.accreditationNo ? 'Not accredited' : ''} onClick={() => modal.open(<ReminderDialog draft={accreditationDraft(x)} subtitle={<>{x.name} · <AccPill s={state}/></>}/>, 'min(560px,94%)')}>Send reminder</button>
      </div>
      {!lab && <>
        <h3 style={H}>Instruments provided ({t.supplied.length})</h3>
        <div className="tw"><table><thead><tr><th>Tag</th><th>Instrument</th><th>Price</th><th>Calibration</th></tr></thead>
          <tbody>{t.supplied.map((i) => <tr key={i.id}><td><Link className="lnk" to={`/instruments/${encodeURIComponent(i.id)}`}>{i.id}</Link></td><td>{i.name}</td><td>{money(i.price)}</td><td><StatusPill s={calStatus(i, d.alertDays)}/></td></tr>)}</tbody></table></div>
      </>}
      {lab && <>
        <h3 style={H}>Calibrations done ({t.done.length})</h3>
        <div className="tw"><table><thead><tr><th>Date</th><th>Instrument</th><th>Certificate</th><th>Result</th></tr></thead>
          <tbody>{t.done.slice(0, 30).map(({ i, c }) => <tr key={c.id}><td>{fmt(c.date)}</td><td>{i.id} {i.name}</td><td className="mono">{c.certificateNo}</td><td>{c.result}</td></tr>)}</tbody></table></div>
      </>}
    </>);
}
