import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAll } from '../app/data';
import { useAuth } from '../app/auth';
import { useModal } from '../app/modal';
import { Empty, Kpi, Loading, PageHead, StatusPill } from '../components/ui';
import { EditInstrument } from '../dialogs/InstrumentDialogs';
import { activeOnly, calStatus, dueText, daysLeft, msaStatus, nextDue, recalNeeded, STATUS_LABEL } from '../lib/rules';
import { addMonths, fmt, parse, todayIso } from '../lib/dates';
const COLORS = { valid: 'var(--ok)', soon: 'var(--warn)', over: 'var(--bad)' };
export default function Dashboard() {
    const [dailyMonth, setDailyMonth] = useState('');
    const d = useAll();
    const { isAdmin } = useAuth();
    const modal = useModal();
    if (!d.ready)
        return <Loading />;
    const act = activeOnly(d.items);
    const currentMonth = todayIso().slice(0, 7);
    const nearestDueMonth = act.map(nextDue).filter((due) => due >= todayIso()).sort()[0]?.slice(0, 7);
    const selectedDailyMonth = dailyMonth || nearestDueMonth || currentMonth;
    const [dailyYear, dailyMonthNum] = selectedDailyMonth.split('-').map(Number);
    const currentYear = Number(currentMonth.slice(0, 4));
    const dailyYears = Array.from({ length: 31 }, (_, index) => currentYear - 10 + index);
    if (!dailyYears.includes(dailyYear))
        dailyYears.push(dailyYear);
    const c = { valid: 0, soon: 0, over: 0 };
    act.forEach((i) => c[calStatus(i, d.alertDays)]++);
    const tot = act.length || 1;
    const comp = Math.round((c.valid / tot) * 100);
    // donut
    const R = 52, C = 2 * Math.PI * R;
    let off = 0;
    const arcs = ['valid', 'soon', 'over'].map((k) => {
        const f = (c[k] / tot) * C;
        const el = (<circle key={k} r={R} cx={70} cy={70} fill="none" stroke={COLORS[k]} strokeWidth={18} strokeDasharray={`${f} ${C - f}`} strokeDashoffset={-off} transform="rotate(-90 70 70)"/>);
        off += f;
        return el;
    });
    // due per month, next 12 months
    const first = todayIso().slice(0, 8) + '01';
    const mons = Array.from({ length: 13 }, (_, m) => { const s = addMonths(first, m); return { key: s.slice(0, 7), label: parse(s).toLocaleDateString('en-GB', { month: 'short' }), n: 0 }; });
    act.forEach((i) => { const m = mons.find((x) => x.key === nextDue(i).slice(0, 7)); if (m)
        m.n++; });
    const mx = Math.max(1, ...mons.map((m) => m.n));
    const daysInMonth = new Date(dailyYear, dailyMonthNum, 0).getDate();
    const daily = Array.from({ length: daysInMonth }, (_, index) => ({ day: index + 1, count: 0 }));
    act.forEach((i) => { const due = nextDue(i); if (due.slice(0, 7) === selectedDailyMonth) daily[Number(due.slice(8, 10)) - 1].count++; });
    const dailyMax = Math.max(1, ...daily.map((x) => x.count));
    const dailyTotal = daily.reduce((sum, x) => sum + x.count, 0);
    const urgent = [...act].sort((a, b) => daysLeft(a) - daysLeft(b)).slice(0, 6);
    const msaDue = act.filter((i) => i.msa && msaStatus(i, d.alertDays) !== 'valid').length;
    const msaCounts = { valid: 0, soon: 0, over: 0 };
    act.filter((i) => i.msa).forEach((i) => msaCounts[msaStatus(i, d.alertDays)]++);
    const outcomes = ['Pass', 'Adjusted', 'Fail'].map((result) => ({ result, count: d.items.reduce((n, i) => n + i.calibrations.filter((c) => c.result === result).length, 0) }));
    const maxOutcome = Math.max(1, ...outcomes.map((x) => x.count));
    const open = d.repairs.filter((r) => r.status !== 'Restored').length;
    const recal = d.repairs.filter((r) => recalNeeded(r, d.items)).length;
    return (<>
      <PageHead title="Dashboard" sub={'Calibration compliance at a glance · ' + new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}/>
      <div className="grid k4">
        <Kpi n={act.length} label="Instruments registered"/>
        <Kpi n={c.valid} tone="ok" label={`Calibration valid · ${comp}% compliant`}/>
        <Kpi n={c.soon} tone="warn" label={`Due within ${d.alertDays} days`}/>
        <Kpi n={c.over} tone="bad" label="Overdue – action needed"/>
      </div>
      <div className="grid k4" style={{ marginTop: 14 }}>
        <Kpi n={msaDue} tone="warn" label="MSA studies due or overdue"/>
        <Kpi n={open} label="Instruments under repair"/>
        <Kpi n={recal} tone="warn" label="Repaired, awaiting recalibration"/>
        <Kpi n={d.items.length - act.length} label="Obsolete (retired)"/>
      </div>
      <div className="grid k2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3>Status mix</h3>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <svg viewBox="0 0 140 140" width={140} role="img" aria-label={`Status donut: ${c.valid} valid, ${c.soon} due soon, ${c.over} overdue`}>
              {arcs}<text x={70} y={75} textAnchor="middle" fontSize={24} fontWeight={700} fill="var(--ink)">{comp}%</text>
            </svg>
            <div className="legend" style={{ flexDirection: 'column', margin: 0 }}>
              {['valid', 'soon', 'over'].map((k) => <span key={k}><i style={{ background: COLORS[k] }}/>{STATUS_LABEL[k]} · {c[k]}</span>)}
            </div>
          </div>
        </div>
        <div className="card">
          <h3>Calibrations falling due – next 12 months</h3>
          <div className="tw"><svg viewBox="0 0 670 144" width="100%" style={{ minWidth: 540 }} role="img" aria-label="Instruments due per month through the 12-month boundary">
            {mons.map((m, i) => {
            const h = (m.n / mx) * 100;
            return (<g key={m.key}>
                <rect x={i * 50 + 8} y={120 - h} width={28} height={h} rx={4} fill="var(--brand)"/>
                <text x={i * 50 + 22} y={136} textAnchor="middle" fontSize={12} fill="var(--mute)">{m.label}</text>
                <text x={i * 50 + 22} y={114 - h} textAnchor="middle" fontSize={12} fill="var(--ink)">{m.n}</text>
              </g>);
        })}
          </svg></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="bar" style={{ justifyContent: 'space-between' }}>
          <div><h3 style={{ marginBottom: 2 }}>Daily calibration due dates</h3><p className="mute small" style={{ margin: 0 }}>Number of instruments due on each day of the selected month.</p></div>
          <div className="bar" style={{ margin: 0 }}>
            <label className="small">Month{' '}
              <select aria-label="Choose month for daily calibration chart" value={dailyMonthNum} onChange={(e) => setDailyMonth(`${dailyYear}-${String(Number(e.target.value)).padStart(2, '0')}`)}>
                {Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2000, index, 1).toLocaleDateString('en-GB', { month: 'long' })}</option>)}
              </select>
            </label>
            <label className="small">Year{' '}
              <select aria-label="Choose year for daily calibration chart" value={dailyYear} onChange={(e) => setDailyMonth(`${e.target.value}-${String(dailyMonthNum).padStart(2, '0')}`)}>
                {dailyYears.sort((a, b) => a - b).map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="tw"><svg viewBox={`0 0 ${daysInMonth * 24} 154`} width="100%" style={{ minWidth: 650 }} role="img" aria-label={`Daily calibration due dates for ${parse(`${selectedDailyMonth}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`}>
          {daily.map((x, index) => {
            const height = (x.count / dailyMax) * 96, xpos = index * 24 + 4;
            return <g key={x.day}><rect x={xpos} y={116 - height} width={16} height={height} rx={3} fill="var(--brand)"/><text x={xpos + 8} y={110 - height} textAnchor="middle" fontSize={11} fill="var(--ink)">{x.count || ''}</text><text x={xpos + 8} y={136} textAnchor="middle" fontSize={11} fill="var(--mute)">{x.day}</text></g>;
          })}
        </svg></div>
        <p className="mute small" style={{ marginBottom: 0 }}>{dailyTotal ? `${dailyTotal} calibration${dailyTotal === 1 ? '' : 's'} due in ${parse(`${selectedDailyMonth}-01`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.` : 'No calibrations are due in this month.'}</p>
      </div>
      <div className="grid k2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3>MSA schedule status</h3>
          {act.some((i) => i.msa) ? <>
            <svg viewBox="0 0 620 180" width="100%" role="img" aria-label={`MSA status: ${msaCounts.valid} valid, ${msaCounts.soon} due soon, ${msaCounts.over} overdue`}>
              {[48, 94, 140].map((y) => <line key={y} x1="24" x2="596" y1={y} y2={y} stroke="var(--line)" strokeDasharray="3 5"/>)}
              {['valid', 'soon', 'over'].map((k, index) => {
                const count = msaCounts[k], height = (count / Math.max(1, ...Object.values(msaCounts))) * 94, x = 92 + index * 172, base = 140;
                return <g key={k}><rect x={x} y={base - height} width={64} height={height} rx={8} fill={COLORS[k]}/><text x={x + 32} y={164} textAnchor="middle" fontSize={14} fill="var(--mute)">{STATUS_LABEL[k]}</text><text x={x + 32} y={Math.max(24, base - height - 10)} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">{count}</text></g>;
              })}
            </svg>
            <p className="mute small">{act.filter((i) => i.msa).length} instruments have an MSA schedule.</p>
          </> : <p className="mute">No MSA schedules yet. Add one from an instrument’s details.</p>}
        </div>
        <div className="card">
          <h3>Calibration results</h3>
          {outcomes.some((x) => x.count) ? <>
            <svg viewBox="0 0 620 180" width="100%" role="img" aria-label={outcomes.map((x) => `${x.result}: ${x.count}`).join(', ')}>
              {[48, 94, 140].map((y) => <line key={y} x1="24" x2="596" y1={y} y2={y} stroke="var(--line)" strokeDasharray="3 5"/>)}
              {outcomes.map((x, index) => {
                const height = (x.count / maxOutcome) * 94, xpos = 92 + index * 172, fill = x.result === 'Pass' ? 'var(--ok)' : x.result === 'Adjusted' ? 'var(--warn)' : 'var(--bad)', base = 140;
                return <g key={x.result}><rect x={xpos} y={base - height} width={64} height={height} rx={8} fill={fill}/><text x={xpos + 32} y={164} textAnchor="middle" fontSize={14} fill="var(--mute)">{x.result}</text><text x={xpos + 32} y={Math.max(24, base - height - 10)} textAnchor="middle" fontSize={14} fontWeight={600} fill="var(--ink)">{x.count}</text></g>;
              })}
            </svg>
            <p className="mute small">All recorded calibration results.</p>
          </> : <p className="mute">No calibration results recorded yet.</p>}
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h3>Most urgent</h3>
        <div className="tw"><table>
          <thead><tr><th>Tag</th><th>Instrument</th><th>Location</th><th>Due</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr></thead>
          <tbody>{urgent.length ? urgent.map((i) => (<tr key={i.id}>
              <td className="mono"><Link className="lnk" to={`/instruments/${encodeURIComponent(i.id)}`}>{i.id}</Link></td>
              <td>{i.name}</td><td>{i.location}</td>
              <td>{fmt(nextDue(i))} <span className="mute">· {dueText(daysLeft(i))}</span></td>
              <td><StatusPill s={calStatus(i, d.alertDays)}/></td>
              {isAdmin && <td><button className="btn" onClick={() => modal.open(<EditInstrument instrument={i}/>, 'min(620px,94%)')}>Edit</button></td>}
            </tr>)) : <Empty cols={isAdmin ? 6 : 5}>No instruments need calibration right now.</Empty>}</tbody>
        </table></div>
      </div>
    </>);
}
