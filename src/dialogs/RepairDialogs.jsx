import { api } from '../api';
import { useAll } from '../app/data';
import { useModal, useRun } from '../app/modal';
import { Field, FormButtons } from '../components/ui';
import { activeOnly, isLab } from '../lib/rules';
const STATUSES = ['Reported', 'Scheduled', 'In repair', 'Extended', 'Restored'];
export function RepairForm({ tag }) {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const eq = d.suppliers.filter((s) => !isLab(s));
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const ok = await run(() => api.createRepair({
            tag: String(f.get('tag')), supplierId: String(f.get('supplier')), reason: String(f.get('reason')).trim(),
            appointmentDate: String(f.get('appt') || ''), expectedReturn: String(f.get('exp') || ''),
        }), 'Added to the repair list');
        if (ok)
            close();
    }
    return (<>
      <h1>Report repair</h1><p className="sub">Send an instrument to the repair list.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Instrument" wide><select name="tag" defaultValue={tag} disabled={!!tag}>{activeOnly(d.items).map((i) => <option key={i.id} value={i.id}>{i.id} · {i.name}</option>)}</select></Field>
        {tag && <input type="hidden" name="tag" value={tag}/>}
        <Field label="Repair supplier" wide><select name="supplier">{eq.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Fault / reason" wide><input name="reason" required/></Field>
        <Field label="Supplier appointment"><input name="appt" type="date"/></Field>
        <Field label="Expected return"><input name="exp" type="date"/></Field>
        <FormButtons onCancel={close} submit="Save"/>
      </form>
    </>);
}
export function RepairUpdate({ repair }) {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const i = d.items.find((x) => x.id === repair.tag);
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const status = String(f.get('status'));
        const ok = await run(() => api.updateRepair(repair.id, { status, appointmentDate: String(f.get('appt')), expectedReturn: String(f.get('exp')), note: String(f.get('note')).trim() }), status === 'Restored' ? 'Restored. Record a calibration to return it to service.' : 'Repair updated');
        if (ok)
            close();
    }
    return (<>
      <h1>Update repair</h1><p className="sub">{repair.tag} · {i?.name}</p>
      <form className="form" onSubmit={submit}>
        <Field label="Status" wide><select name="status" defaultValue={repair.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Supplier appointment"><input name="appt" type="date" defaultValue={repair.appointmentDate}/></Field>
        <Field label="Expected return"><input name="exp" type="date" defaultValue={repair.expectedReturn}/></Field>
        <Field label="Note" wide><input name="note" defaultValue={repair.note}/></Field>
        <FormButtons onCancel={close} submit="Save"/>
      </form>
    </>);
}
