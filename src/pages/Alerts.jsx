import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAll } from '../app/data';
import { useModal, useRun } from '../app/modal';
import { AccPill, Empty, Loading, PageHead, Pill, StatusPill } from '../components/ui';
import ReminderDialog from '../dialogs/ReminderDialog';
import { MsaForm, RecordCalibration } from '../dialogs/InstrumentDialogs';
import { accDays, accState, activeOnly, calStatus, daysLeft, dueText, msaDays, msaNextDue, msaStatus, nextDue } from '../lib/rules';
import { accreditationDraft, calibrationDraft } from '../lib/messages';
import { saveBlob } from '../lib/files';
import { fmt, fmtDateTime } from '../lib/dates';
export default function Alerts() {
    const d = useAll();
    const modal = useModal();
    const run = useRun();
    const [act, setAct] = useState('');
    if (!d.ready)
        return <Loading />;
    const rows = [];
    activeOnly(d.items).forEach((i) => {
        if (calStatus(i, d.alertDays) !== 'valid')
            rows.push({ t: 'Calibration', i, d: daysLeft(i), s: calStatus(i, d.alertDays), due: nextDue(i) });
        if (i.msa && msaStatus(i, d.alertDays) !== 'valid')
            rows.push({ t: 'MSA', i, d: msaDays(i), s: msaStatus(i, d.alertDays), due: msaNextDue(i) });
    });
    rows.sort((a, b) => a.d - b.d);
    const list = rows.filter((r) => !act || r.t === act);
    const sw = d.suppliers.filter((s) => ['expiring', 'expired'].includes(accState(s)));
    async function fromServer(id) { const f = await api.getSentEml(id); saveBlob(f.fileName, f.blob); }
    return (<>
      <PageHead title="Alerts" sub="Calibration and MSA due dates, and supplier accreditation expiry. Reminders can go by WhatsApp and email, with a file attached."/>
      <div className="card" style={{ marginBottom: 14 }}><div className="bar" style={{ margin: 0 }}>
        <b>Alert lead time</b>
        <select value={d.alertDays} aria-label="Alert lead time" onChange={(e) => run(() => api.updateSettings({ alertDays: +e.target.value }))}>
          {[7, 14, 30, 60].map((n) => <option key={n} value={n}>{n} days before due</option>)}
        </select>
        <select value={act} onChange={(e) => setAct(e.target.value)} aria-label="Activity"><option value="">Calibration and MSA</option><option>Calibration</option><option>MSA</option></select>
      </div></div>
      <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
        <thead><tr><th>Status</th><th>Activity</th><th>Instrument</th><th>Owner</th><th>Due</th><th>Next step</th><th>Reminder</th></tr></thead>
        <tbody>{list.length ? list.map((r) => (<tr key={r.t + r.i.id}>
            <td><StatusPill s={r.s}/></td><td>{r.t}</td>
            <td><Link className="lnk" to={`/instruments/${encodeURIComponent(r.i.id)}`}>{r.i.id}</Link> {r.i.name}</td>
            <td>{r.i.owner}</td><td>{fmt(r.due)} <span className="mute">· {dueText(r.d)}</span></td>
            <td><button className="btn p" onClick={() => modal.open(r.t === 'Calibration' ? <RecordCalibration i={r.i}/> : <MsaForm i={r.i}/>)}>{r.t === 'Calibration' ? 'Record calibration' : 'Record MSA'}</button></td>
            <td><button className="btn" onClick={() => modal.open(<ReminderDialog draft={calibrationDraft(r.i, r.t)} subtitle={<>{r.i.id} · {r.i.name} · <StatusPill s={r.s}/></>}/>, 'min(560px,94%)')}>Send reminder</button></td>
          </tr>)) : <Empty cols={7}>Nothing due. All instruments are within their schedules.</Empty>}</tbody>
      </table></div></div>

      <div className="card" style={{ marginTop: 14, paddingBottom: 6 }}>
        <h3>Supplier accreditation alerts</h3>
        <div className="tw"><table>
          <thead><tr><th>Status</th><th>Supplier</th><th>Accreditation</th><th>Valid until</th><th /></tr></thead>
          <tbody>{sw.length ? sw.map((s) => (<tr key={s.id}>
              <td><AccPill s={accState(s)}/></td><td><Link className="lnk" to={`/suppliers/${s.id}`}>{s.name}</Link></td>
              <td>{s.standard} · <span className="mono">{s.accreditationNo}</span></td>
              <td>{fmt(s.accreditationExpiry)} <span className="mute">· {accDays(s) < 0 ? Math.abs(accDays(s)) + ' d ago' : 'in ' + accDays(s) + ' d'}</span></td>
              <td style={{ textAlign: 'right' }}><button className="btn" onClick={() => modal.open(<ReminderDialog draft={accreditationDraft(s)} subtitle={<>{s.name} · <AccPill s={accState(s)}/></>}/>, 'min(560px,94%)')}>Send reminder</button></td>
            </tr>)) : <Empty cols={5}>All supplier accreditations are valid.</Empty>}</tbody>
        </table></div>
      </div>

      <div className="card" style={{ marginTop: 14, paddingBottom: 6 }}>
        <h3>Sent reminders (history)</h3>
        <div className="tw"><table>
          <thead><tr><th>Sent</th><th>To</th><th>Channel</th><th>Subject</th><th>CC</th><th>Attachment</th><th /></tr></thead>
          <tbody>{d.sent.length ? [...d.sent].reverse().map((r) => (<tr key={r.id}>
              <td className="nowrap">{fmtDateTime(r.sentAt)}</td>
              <td>{r.recipientName}<div className="mute small">{r.recipientEmail}</div></td>
              <td>{r.channels.join(' + ')}</td><td>{r.subject}</td><td>{r.cc || '—'}</td><td>{r.attachmentName ? '📎 ' + r.attachmentName : '—'}</td>
              <td style={{ textAlign: 'right' }}>{r.channels.includes('Email') && <button className="btn" onClick={() => fromServer(r.id)}>Save as .eml</button>}</td>
            </tr>)) : <Empty cols={7}>No reminders sent yet.</Empty>}</tbody>
        </table></div>
        <p className="mute small" style={{ margin: '8px 0 6px' }}>Each email is kept here. The live system stores a copy on the server and can CC your operations mailbox. <Pill kind="none">.eml opens in Outlook</Pill></p>
      </div>
    </>);
}
