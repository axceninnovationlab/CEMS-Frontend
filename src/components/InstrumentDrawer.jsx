import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAll } from '../app/data';
import { useAuth } from '../app/auth';
import { useModal, useRun } from '../app/modal';
import { Mute, Pill, StatusPill } from './ui';
import FilePreview from '../dialogs/FilePreview';
import LabelDialog from '../dialogs/Label';
import { EditInstrument, MsaForm, ObsoleteForm, RecordCalibration } from '../dialogs/InstrumentDialogs';
import { RepairForm } from '../dialogs/RepairDialogs';
import { fmt, fmtDateTime, money } from '../lib/dates';
import { calStatus, daysLeft, dueText, isLab, isObsolete, msaDays, msaNextDue, msaStatus, nextDue, openRepair } from '../lib/rules';
/** Status chip shown in lists: Obsolete, Under repair, or the calibration status. */
export function InstrumentPill({ i }) {
    const d = useAll();
    if (isObsolete(i))
        return <Pill kind="none">Obsolete</Pill>;
    if (openRepair(i, d.repairs))
        return <Pill kind="soon">Under repair</Pill>;
    return <StatusPill s={calStatus(i, d.alertDays)}/>;
}
const H = { fontSize: 13, color: 'var(--mute)', textTransform: 'uppercase', letterSpacing: '.04em', margin: '18px 0 6px' };
export default function InstrumentDrawer({ tag, onClose }) {
    const d = useAll();
    const { isAdmin } = useAuth();
    const modal = useModal();
    const run = useRun();
    const summary = d.items.find((x) => x.id === tag);
    const [detail, setDetail] = useState(null);
    const [detailError, setDetailError] = useState('');
    useEffect(() => {
        let active = true;
        setDetail(null);
        setDetailError('');
        api.getInstrument(tag).then((value) => { if (active) setDetail(value); })
            .catch((error) => { if (active) setDetailError(error instanceof Error ? error.message : 'Could not load instrument details.'); });
        return () => { active = false; };
    }, [tag]);
    const i = detail || summary;
    if (!i)
        return null;
    if (!detail) return <p className="mute">{detailError || 'Loading instrument details…'}</p>;
    const sup = (id) => d.suppliers.find((s) => s.id === id);
    const rp = openRepair(i, d.repairs);
    const reps = d.repairs.filter((r) => r.tag === i.id);
    const can = !isObsolete(i);
    const calHist = [...i.calibrations].sort((a, b) => b.date.localeCompare(a.date));
    const labs = d.suppliers.filter(isLab);
    return (<>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <div><span className="mono mute">{i.id}</span><h1 style={{ marginTop: 2 }}>{i.name}</h1></div>
        <button className="btn" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div><InstrumentPill i={i}/>{' '}
        {isObsolete(i) ? <Mute>Retired {fmt(i.obsoleteDate)}{i.obsoleteReason ? ' · ' + i.obsoleteReason : ''}</Mute>
            : <Mute>Next calibration {fmt(nextDue(i))} · {dueText(daysLeft(i))}</Mute>}</div>
      {rp && <p className="banner" style={{ margin: '10px 0 0' }}>Under repair at {sup(rp.supplierId)?.name} · {rp.status}{rp.appointmentDate ? ' · appointment ' + fmt(rp.appointmentDate) : ''}</p>}
      <dl className="dl">
        <dt>Type</dt><dd>{i.type}</dd><dt>Make / model</dt><dd>{i.model}</dd><dt>Serial no.</dt><dd className="mono">{i.serial}</dd>
        <dt>Location</dt><dd>{i.location}</dd><dt>Owner</dt><dd>{i.owner}</dd><dt>Interval</dt><dd>Every {i.intervalMonths} months</dd>
        {i.rangeMin !== undefined && <><dt>Range</dt><dd>{i.rangeMin} to {i.rangeMax} {i.unit}{i.tolerance ? ` · tolerance ${i.tolerance}` : ''}</dd></>}
        <dt>Supplier</dt><dd>{sup(i.supplierId) ? <Link className="lnk" to={`/suppliers/${i.supplierId}`}>{sup(i.supplierId).name}</Link> : '—'}</dd>
        <dt>Purchase price</dt><dd>{money(i.price)}</dd><dt>Calibration cost</dt><dd>{money(i.calibrationCost)} per calibration</dd>
      </dl>
      <div className="bar">
        {isAdmin && <button className="btn" onClick={() => modal.open(<EditInstrument instrument={i}/>, 'min(620px,94%)')}>Edit instrument</button>}
        <button className="btn p" disabled={!can} onClick={() => modal.open(<RecordCalibration i={i}/>)}>Record calibration</button>
        <button className="btn" disabled={!can} onClick={() => modal.open(<MsaForm i={i}/>)}>{i.msa ? 'Record MSA study' : 'Add MSA schedule'}</button>
        <button className="btn" disabled={!can} onClick={() => modal.open(<RepairForm tag={i.id}/>)}>Report repair</button>
        <button className="btn" disabled={isObsolete(i)} onClick={() => modal.open(<LabelDialog i={i} labs={labs}/>, 'min(560px,94%)')}>Print sticker</button>
        {isObsolete(i)
            ? <button className="btn" onClick={() => run(() => api.reinstate(i.id), i.id + ' reinstated')}>Reinstate</button>
            : <button className="btn" onClick={() => modal.open(<ObsoleteForm i={i}/>)}>Mark obsolete</button>}
      </div>

      <h3 style={H}>Calibration history</h3>
      <div className="tw"><table>
        <thead><tr><th>Date</th><th>Certificate</th><th>Lab</th><th>Result</th></tr></thead>
        <tbody>{calHist.map((c) => (<tr key={c.id}>
            <td>{fmt(c.date)}{c.enteredAt !== c.date && <div className="mute small">entered {fmtDateTime(c.enteredAt)} · {c.enteredBy}</div>}</td>
            <td>{c.fileId ? <a href="#" className="link" onClick={(e) => { e.preventDefault(); modal.open(<FilePreview title={c.certificateNo} load={() => api.getCalibrationFile(c.fileId)}/>, 'min(640px,94%)'); }}>{c.certificateNo}</a> : c.certificateNo}</td>
            <td>{sup(c.labId)?.name || c.labName || 'Lab not set'}</td><td>{c.result}</td>
          </tr>))}</tbody>
      </table></div>
      <p className="mute">Click a certificate number to preview it.</p>

      {i.msa && <>
        <h3 style={H}>MSA schedule</h3>
        <p style={{ margin: '0 0 8px' }}><StatusPill s={msaStatus(i, d.alertDays)}/> Next study {fmt(msaNextDue(i))} · {dueText(msaDays(i))} · every {i.msa.intervalMonths} months
          {i.msa.plannedMonth && <> · planned {i.msa.plannedMonth}</>}{i.msa.controlNo && <> · control no. {i.msa.controlNo}</>}</p>
        <div className="tw"><table>
          <thead><tr><th>Date</th><th>Gauge R&amp;R</th><th>Result</th></tr></thead>
          <tbody>{[...i.msa.studies].sort((a, b) => b.date.localeCompare(a.date)).map((s) => (<tr key={s.id}><td>{fmt(s.date)}{s.enteredAt !== s.date && <div className="mute small">entered {fmtDateTime(s.enteredAt)} · {s.enteredBy}</div>}</td><td>{s.grr == null ? '—' : s.grr + '%'}</td><td>{s.result}</td></tr>))}</tbody>
        </table></div>
      </>}

      {reps.length > 0 && <>
        <h3 style={H}>Repair history</h3>
        <div className="tw"><table>
          <thead><tr><th>Reported</th><th>Reason</th><th>Supplier</th><th>Status</th></tr></thead>
          <tbody>{reps.map((r) => <tr key={r.id}><td>{fmt(r.reportedDate)}</td><td>{r.reason}</td><td>{sup(r.supplierId)?.name}</td><td>{r.status}</td></tr>)}</tbody>
        </table></div>
      </>}
    </>);
}
