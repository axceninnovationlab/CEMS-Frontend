import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAll } from '../app/data';
import { useAuth } from '../app/auth';
import { useModal } from '../app/modal';
import { Drawer } from '../app/modal';
import { Empty, Loading, Mute, PageHead, StatusPill } from '../components/ui';
import InstrumentDrawer, { InstrumentPill } from '../components/InstrumentDrawer';
import { AddInstrument, EditInstrument } from '../dialogs/InstrumentDialogs';
import ImportDialog from '../dialogs/ImportDialog';
import { fmt } from '../lib/dates';
import { calStatus, daysLeft, dueText, isObsolete, msaDays, msaNextDue, msaStatus, nextDue, openRepair, STATUS_LABEL } from '../lib/rules';
export default function Instruments() {
    const d = useAll();
    const { isAdmin } = useAuth();
    const modal = useModal();
    const { tag } = useParams();
    const nav = useNavigate();
    const [f, setF] = useState({ q: '', st: '', loc: '', typ: '' });
    if (!d.ready)
        return <Loading />;
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const locs = [...new Set(d.items.map((i) => i.location))].sort();
    const types = [...new Set(d.items.map((i) => i.type))].sort();
    const q = f.q.toLowerCase();
    const supName = (id) => d.suppliers.find((s) => s.id === id)?.name || '';
    const stOk = (i) => !f.st || (f.st === 'obsolete' ? isObsolete(i) : f.st === 'repair' ? !isObsolete(i) && !!openRepair(i, d.repairs) : !isObsolete(i) && calStatus(i, d.alertDays) === f.st);
    const rows = d.items
        .filter((i) => stOk(i) && (!f.loc || i.location === f.loc) && (!f.typ || i.type === f.typ) &&
        (!q || [i.id, i.name, i.model, i.owner, i.serial, i.type, supName(i.supplierId)].join(' ').toLowerCase().includes(q)))
        .sort((a, b) => Number(isObsolete(a)) - Number(isObsolete(b)) || daysLeft(a) - daysLeft(b));
    const current = tag ? d.items.find((i) => i.id === tag) : undefined;
    return (<>
      <PageHead title="Instrument inventory" sub="All instruments with location, owner, calibration and MSA due dates."/>
      <div className="bar">
        <input type="search" placeholder="Search tag, name, model, owner, supplier…" value={f.q} onChange={set('q')} aria-label="Search"/>
        <select value={f.st} onChange={set('st')} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          <option value="repair">Under repair</option><option value="obsolete">Obsolete</option>
        </select>
        <select value={f.loc} onChange={set('loc')} aria-label="Location"><option value="">All locations</option>{locs.map((l) => <option key={l}>{l}</option>)}</select>
        <select value={f.typ} onChange={set('typ')} aria-label="Type"><option value="">All types</option>{types.map((t) => <option key={t}>{t}</option>)}</select>
        <button className="btn" onClick={() => modal.open(<ImportDialog />, 'min(720px,94%)')}>Import data</button>
        <button className="btn p" onClick={() => modal.open(<AddInstrument />, 'min(620px,94%)')}>+ Onboard instrument</button>
      </div>
      <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
        <thead><tr><th>Tag</th><th>Instrument</th><th>Type</th><th>Location</th><th>Owner</th><th>Next calibration</th><th>Next MSA</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr></thead>
        <tbody>{rows.length ? rows.map((i) => (<tr key={i.id} className="click" onClick={() => nav(`/instruments/${encodeURIComponent(i.id)}`)}>
            <td className="mono"><Link className="plain" to={`/instruments/${encodeURIComponent(i.id)}`}>{i.id}</Link></td>
            <td>{i.name}<div className="mute small">{i.model}</div></td><td>{i.type}</td><td>{i.location}</td><td>{i.owner}</td>
            <td>{isObsolete(i) ? <Mute>—</Mute> : <>{fmt(nextDue(i))}<div className="mute small">{dueText(daysLeft(i))}</div></>}</td>
            <td>{isObsolete(i) ? <Mute>—</Mute> : i.msa ? <>{fmt(msaNextDue(i))}<div style={{ marginTop: 2 }}><StatusPill s={msaStatus(i, d.alertDays)}/></div><span className="sr-only">{dueText(msaDays(i))}</span></> : <Mute>n/a</Mute>}</td>
            <td><InstrumentPill i={i}/></td>
            {isAdmin && <td><button className="btn" onClick={(e) => { e.stopPropagation(); modal.open(<EditInstrument instrument={i}/> , 'min(620px,94%)'); }}>Edit</button></td>}
          </tr>)) : <Empty cols={isAdmin ? 9 : 8}>No instruments match.</Empty>}</tbody>
      </table></div></div>
      <p className="mute" style={{ marginTop: 8 }}>{rows.length} of {d.items.length} shown · click a row for details, history, certificates, MSA, repairs and sticker.</p>
      {tag && current && <Drawer onClose={() => nav('/instruments')}><InstrumentDrawer tag={tag} onClose={() => nav('/instruments')}/></Drawer>}
      {tag && !current && <Drawer onClose={() => nav('/instruments')}><p>Instrument <b>{tag}</b> was not found.</p></Drawer>}
    </>);
}
