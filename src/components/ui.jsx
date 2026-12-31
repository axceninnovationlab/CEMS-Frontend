import { ACC_LABEL, STATUS_LABEL } from '../lib/rules';
import { useAll, useRefresh } from '../app/data';
export const Pill = ({ kind, children }) => (<span className={'pill ' + kind}>{children}</span>);
export const StatusPill = ({ s }) => <Pill kind={s}>{STATUS_LABEL[s]}</Pill>;
export const AccPill = ({ s }) => (<Pill kind={s === 'none' ? 'none' : s === 'active' ? 'valid' : s === 'expiring' ? 'soon' : 'over'}>{ACC_LABEL[s]}</Pill>);
export const Kpi = ({ n, label, tone }) => (<div className={'card kpi ' + (tone || '')}><b>{n}</b><span>{label}</span></div>);
export const Mute = ({ children }) => <span className="mute">{children}</span>;
export const Empty = ({ cols, children }) => (<tr><td colSpan={cols} className="empty">{children}</td></tr>);
export const PageHead = ({ title, sub }) => (<><h1>{title}</h1><p className="sub">{sub}</p></>);
export function Loading() {
    const { error } = useAll();
    const refresh = useRefresh();
    if (error) return <div className="card" role="alert"><b>Could not load CEMS data.</b><p className="mute">{error.message}</p><button className="btn" onClick={() => void refresh()}>Try again</button></div>;
    return <p className="mute">Loading…</p>;
}
export function Field({ label, wide, children }) {
    return <label className={wide ? 'f' : undefined}>{label}{children}</label>;
}
export function FormButtons({ onCancel, submit, disabled }) {
    return (<div className="f bar" style={{ justifyContent: 'flex-end', margin: 0 }}>
      <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      <button className="btn p" disabled={disabled}>{submit}</button>
    </div>);
}
export const AdminOnly = 'Admin only';
