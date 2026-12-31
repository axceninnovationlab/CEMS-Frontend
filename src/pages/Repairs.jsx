import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAll } from '../app/data';
import { useModal } from '../app/modal';
import { Empty, Kpi, Loading, PageHead, Pill } from '../components/ui';
import { fmt } from '../lib/dates';
import { recalNeeded } from '../lib/rules';
import { RepairForm, RepairUpdate } from '../dialogs/RepairDialogs';
export const REPAIR_TONE = { Reported: 'soon', Scheduled: 'soon', 'In repair': 'soon', Extended: 'over', Restored: 'valid' };
export default function Repairs() {
    const d = useAll();
    const modal = useModal();
    const [st, setSt] = useState('');
    if (!d.ready)
        return <Loading />;
    const open = d.repairs.filter((r) => r.status !== 'Restored');
    const rows = d.repairs.filter((r) => !st || r.status === st)
        .sort((a, b) => Number(a.status === 'Restored') - Number(b.status === 'Restored') || a.reportedDate.localeCompare(b.reportedDate));
    const sup = (id) => d.suppliers.find((s) => s.id === id)?.name || '—';
    return (<>
      <PageHead title="Repairs" sub="Instruments sent for repair, supplier appointments and follow-up until they are back in calibration."/>
      <div className="grid k4" style={{ marginBottom: 14 }}>
        <Kpi n={open.length} label="Open repairs"/>
        <Kpi n={open.filter((r) => !r.appointmentDate).length} tone="warn" label="Waiting for a supplier appointment"/>
        <Kpi n={d.repairs.filter((r) => r.status === 'In repair' || r.status === 'Extended').length} label="At the supplier or extended"/>
        <Kpi n={d.repairs.filter((r) => recalNeeded(r, d.items)).length} tone="warn" label="Repaired, awaiting recalibration"/>
      </div>
      <div className="bar">
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>{Object.keys(REPAIR_TONE).map((k) => <option key={k}>{k}</option>)}
        </select>
        <span className="grow"/>
        <button className="btn p" onClick={() => modal.open(<RepairForm />)}>+ Report repair</button>
      </div>
      <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
        <thead><tr><th>Instrument</th><th>Fault</th><th>Supplier</th><th>Reported</th><th>Appointment</th><th>Expected back</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.length ? rows.map((r) => {
            const i = d.items.find((x) => x.id === r.tag);
            return (<tr key={r.id}>
            <td><Link className="lnk" to={`/instruments/${encodeURIComponent(r.tag)}`}>{r.tag}</Link> {i?.name}</td>
            <td>{r.reason}{r.note && <div className="mute small">{r.note}</div>}</td>
            <td>{sup(r.supplierId)}</td><td>{fmt(r.reportedDate)}</td>
            <td>{r.appointmentDate ? fmt(r.appointmentDate) : <span className="mute">Not set</span>}</td>
            <td>{r.expectedReturn ? fmt(r.expectedReturn) : <span className="mute">—</span>}</td>
            <td><Pill kind={REPAIR_TONE[r.status]}>{r.status}</Pill>{recalNeeded(r, d.items) && <div style={{ marginTop: 4 }}><Pill kind="over">Recalibration due</Pill></div>}</td>
            <td style={{ textAlign: 'right' }}><button className="btn" onClick={() => modal.open(<RepairUpdate repair={r}/>)}>Update</button></td>
          </tr>);
        }) : <Empty cols={8}>No repairs.</Empty>}</tbody>
      </table></div></div>
      <p className="mute" style={{ marginTop: 8 }}>A repaired instrument returns to service once a calibration is recorded after the repair date.</p>
    </>);
}
