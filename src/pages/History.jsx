import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAll } from '../app/data';
import { Empty, Loading, PageHead } from '../components/ui';
import { fmt, fmtDateTime } from '../lib/dates';
export default function History() {
    const d = useAll();
    const [q, setQ] = useState('');
    const [res, setRes] = useState('');
    if (!d.ready)
        return <Loading />;
    const lab = (id) => d.suppliers.find((s) => s.id === id)?.name || '—';
    const instrumentByTag = new Map(d.items.map((i) => [i.id, i]));
    const rows = d.calibrations.map((c) => ({ i: instrumentByTag.get(c.instrumentTag) || { id: c.instrumentTag, name: c.instrumentName, type: c.type }, c }))
        .filter(({ i, c }) => (!res || c.result === res) && (!q || [i.id, i.name, i.type, c.certificateNo, lab(c.labId), c.date, fmt(c.date)].join(' ').toLowerCase().includes(q.toLowerCase())))
        .sort((a, b) => b.c.date.localeCompare(a.c.date));
    return (<>
      <PageHead title="Calibration history" sub="Full audit trail – search by instrument, date, type or certificate number."/>
      <div className="bar">
        <input type="search" placeholder="e.g. Torque, 2026, CERT-2025…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search history"/>
        <select value={res} onChange={(e) => setRes(e.target.value)} aria-label="Result">
          <option value="">All results</option>{['Pass', 'Adjusted', 'Fail'].map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>
      <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
        <thead><tr><th>Date</th><th>Instrument</th><th>Certificate</th><th>Lab</th><th>Result</th><th>Entered</th></tr></thead>
        <tbody>{rows.length ? rows.slice(0, 500).map(({ i, c }) => (<tr key={c.id}>
            <td>{fmt(c.date)}</td>
            <td><Link className="lnk" to={`/instruments/${encodeURIComponent(i.id)}`}>{i.id}</Link> {i.name}</td>
            <td className="mono">{c.certificateNo}</td><td>{lab(c.labId)}</td><td>{c.result}</td>
            <td className="small mute">{fmtDateTime(c.enteredAt)} · {c.enteredBy || 'System'}</td>
          </tr>)) : <Empty cols={6}>No records match.</Empty>}</tbody>
      </table></div></div>
      <p className="mute" style={{ marginTop: 8 }}>{rows.length} records{rows.length > 500 ? ' (first 500 shown; the real list should be paginated by the server)' : ''}</p>
    </>);
}
