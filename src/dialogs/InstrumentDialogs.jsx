import { useState } from 'react';
import { api } from '../api';
import { useAll } from '../app/data';
import { useModal, useRun } from '../app/modal';
import { Field, FormButtons } from '../components/ui';
import { fmt, todayIso } from '../lib/dates';
import { isLab, msaNextDue, msaResult } from '../lib/rules';
const val = (f, k) => String(f.get(k) ?? '').trim();
const num = (f, k) => (val(f, k) === '' ? undefined : Number(val(f, k)));
export function RecordCalibration({ i }) {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const [repair, setRepair] = useState(false);
    const hasOpenRepair = d.repairs.some((r) => r.tag === i.id && r.status !== 'Restored');
    const labs = d.suppliers.filter(isLab), eq = d.suppliers.filter((s) => !isLab(s));
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const file = f.get('file');
        const ok = await run(() => api.recordCalibration(i.id, {
            date: val(f, 'date'), labId: val(f, 'lab'), certificateNo: val(f, 'cert'), result: val(f, 'result'),
            file: file && file.size ? file : undefined,
            needsRepair: repair ? { supplierId: val(f, 'rsup'), reason: val(f, 'rreason'), appointmentDate: val(f, 'rappt') || undefined } : undefined,
        }), repair ? 'Saved and sent to the repair list' : 'Calibration recorded');
        if (ok)
            close();
    }
    return (<>
      <h1>Record calibration</h1><p className="sub">{i.id} · {i.name}</p>
      <form className="form" onSubmit={submit}>
        <Field label="Calibration date"><input name="date" type="date" defaultValue={todayIso()} max={todayIso()} required/></Field>
        <Field label="Result"><select name="result"><option>Pass</option><option>Adjusted</option><option>Fail</option></select></Field>
        <Field label="Calibration lab" wide><select name="lab" defaultValue={i.calibrations.at(-1)?.labId || ''}>{labs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Certificate no." wide><input name="cert" required placeholder={`CERT-${new Date().getFullYear()}-0200`}/></Field>
        <Field label="Certificate file (PDF or image)" wide><input name="file" type="file" accept=".pdf,image/*"/></Field>
        <label className="f" style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={repair} disabled={hasOpenRepair} onChange={(e) => setRepair(e.target.checked)}/> This instrument needs repair
        </label>
        {hasOpenRepair && <p className="f mute small" style={{ margin: 0 }}>This instrument already has an open repair. Update it from the Repairs page instead of reporting another.</p>}
        {repair && <div className="f form">
          <Field label="Repair supplier"><select name="rsup">{eq.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Supplier appointment (optional)"><input name="rappt" type="date"/></Field>
          <Field label="Fault / reason" wide><input name="rreason" placeholder="e.g. Reading unstable"/></Field>
        </div>}
        <p className="f mute small" style={{ margin: 0 }}>Past dates are allowed, so historical records can be loaded. The entry date and user are kept for audit.</p>
        <FormButtons onCancel={close} submit="Save record"/>
      </form>
    </>);
}
export function MsaForm({ i }) {
    const { close } = useModal();
    const run = useRun();
    const [grr, setGrr] = useState('');
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const file = f.get('file');
        const ok = await run(() => api.recordMsaStudy(i.id, { date: val(f, 'date'), grr: Number(val(f, 'grr')), intervalMonths: Number(val(f, 'interval')), file: file && file.size ? file : undefined }), 'MSA study saved');
        if (ok)
            close();
    }
    const g = parseFloat(grr);
    return (<>
      <h1>{i.msa ? 'Record MSA study' : 'Add MSA schedule'}</h1><p className="sub">{i.id} · {i.name}{i.msa && msaNextDue(i) ? ` · next due ${fmt(msaNextDue(i))}` : ''}</p>
      <form className="form" onSubmit={submit}>
        <Field label="Study date"><input name="date" type="date" defaultValue={todayIso()} max={todayIso()} required/></Field>
        <Field label="Gauge R&R (% of tolerance)"><input name="grr" type="number" min={0} max={100} step={0.1} required value={grr} onChange={(e) => setGrr(e.target.value)}/></Field>
        <Field label="Interval"><select name="interval" defaultValue={i.msa?.intervalMonths ?? 12}>{[6, 12, 24].map((n) => <option key={n} value={n}>{n} months</option>)}</select></Field>
        <Field label="Result (under 10% acceptable, 10 to 30% conditional)"><input readOnly value={isNaN(g) ? '—' : msaResult(g)}/></Field>
        <Field label="Study report" wide><input name="file" type="file" accept=".pdf,image/*"/></Field>
        <FormButtons onCancel={close} submit="Save study"/>
      </form>
    </>);
}
export function ObsoleteForm({ i }) {
    const { close } = useModal();
    const run = useRun();
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (await run(() => api.markObsolete(i.id, val(f, 'reason')), `${i.id} marked obsolete`))
            close();
    }
    return (<>
      <h1>Mark as obsolete</h1><p className="sub">{i.id} · {i.name}</p>
      <form className="form" onSubmit={submit}>
        <Field label="Reason" wide><input name="reason" required placeholder="e.g. Replaced by MIC-001"/></Field>
        <p className="f mute small" style={{ margin: 0 }}>The instrument stays in the history for audit, but no more calibration or MSA alerts are sent.</p>
        <FormButtons onCancel={close} submit="Mark obsolete"/>
      </form>
    </>);
}
export function AddInstrument() {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const [msa, setMsa] = useState(false);
    const [msaGrr, setMsaGrr] = useState('');
    const labs = d.suppliers.filter(isLab), eq = d.suppliers.filter((s) => !isLab(s));
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const id = val(f, 'tag').toUpperCase();
        if (d.items.some((x) => x.id === id))
            return void run(() => Promise.reject(new Error(`Tag ${id} already exists`)));
        const ok = await run(() => api.createInstrument({
            id, name: val(f, 'name'), type: val(f, 'type'), model: val(f, 'model'), serial: val(f, 'serial'), location: val(f, 'location'), owner: val(f, 'owner'), ownerEmail: val(f, 'ownerEmail'), ownerPhone: val(f, 'ownerPhone'),
            intervalMonths: Number(val(f, 'interval')), supplierId: val(f, 'supplier') || undefined, price: num(f, 'price') ?? 0, calibrationCost: num(f, 'calcost') ?? 0,
            lastCalibrated: val(f, 'last'), calibrationLabId: val(f, 'lab'),
            msa: msa ? { intervalMonths: Number(val(f, 'minterval')), lastStudy: val(f, 'mlast'), grr: Number(val(f, 'mgrr')) } : undefined,
        }), id + ' onboarded');
        if (ok)
            close();
    }
    return (<>
      <h1>Onboard new instrument</h1><p className="sub">Register it and set its calibration cycle.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Tag no."><input name="tag" required placeholder="MIC-099"/></Field>
        <Field label="Type"><input name="type" required placeholder="Micrometer"/></Field>
        <Field label="Instrument name" wide><input name="name" required placeholder="Digital Micrometer 25-50mm"/></Field>
        <Field label="Make / model"><input name="model" required/></Field>
        <Field label="Serial no."><input name="serial" required/></Field>
        <Field label="Location"><input name="location" required placeholder="Press Shop A"/></Field>
        <Field label="Owner"><input name="owner" required/></Field>
        <Field label="Owner email"><input name="ownerEmail" type="email"/></Field>
        <Field label="Owner phone"><input name="ownerPhone" type="tel"/></Field>
        <Field label="Interval"><select name="interval" defaultValue="12">{[6, 12, 24].map((n) => <option key={n} value={n}>{n} months</option>)}</select></Field>
        <Field label="Last calibrated"><input name="last" type="date" defaultValue={todayIso()} max={todayIso()} required/></Field>
        <Field label="Supplier (who sold it)"><select name="supplier">{eq.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Purchase price (RM)"><input name="price" type="number" min={0}/></Field>
        <Field label="Calibration cost (RM)"><input name="calcost" type="number" min={0}/></Field>
        <Field label="Calibration lab" wide><select name="lab" required defaultValue=""><option value="" disabled>Select calibration lab</option>{labs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}><input type="checkbox" style={{ width: 'auto' }} checked={msa} onChange={(e) => setMsa(e.target.checked)}/> MSA schedule applies</label>
        {msa && <div className="f form">
          <Field label="MSA interval"><select name="minterval" defaultValue="12">{[6, 12, 24].map((n) => <option key={n} value={n}>{n} months</option>)}</select></Field>
          <Field label="Last MSA study"><input name="mlast" type="date" defaultValue={todayIso()} max={todayIso()} required/></Field>
          <Field label="Gauge R&R (% of tolerance)"><input name="mgrr" type="number" min={0} max={100} step={0.1} value={msaGrr} onChange={(e) => setMsaGrr(e.target.value)} required/></Field>
          <Field label="MSA result"><input readOnly value={msaGrr === '' ? '' : msaResult(Number(msaGrr))} placeholder="Calculated from Gauge R&R"/></Field>
        </div>}
        <FormButtons onCancel={close} submit="Add instrument"/>
      </form>
    </>);
}
export function EditInstrument({ instrument }) {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const eq = d.suppliers.filter((s) => !isLab(s));
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const ok = await run(() => api.updateInstrument(instrument.id, {
            name: val(f, 'name'), type: val(f, 'type'), model: val(f, 'model'), serial: val(f, 'serial'),
            location: val(f, 'location'), owner: val(f, 'owner'), ownerEmail: val(f, 'ownerEmail'), ownerPhone: val(f, 'ownerPhone'),
            intervalMonths: Number(val(f, 'interval')), supplierId: val(f, 'supplier') || undefined,
            price: num(f, 'price') ?? 0, calibrationCost: num(f, 'calcost') ?? 0,
        }), `${instrument.id} updated`);
        if (ok) close();
    }
    const intervals = [...new Set([6, 12, 24, Number(instrument.intervalMonths)])].sort((a, b) => a - b);
    return <>
      <h1>Edit instrument</h1><p className="sub">Update the instrument details. Calibration and MSA history remain in the audit record.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Tag no."><input value={instrument.id} readOnly/></Field>
        <Field label="Type"><input name="type" defaultValue={instrument.type} required/></Field>
        <Field label="Instrument name" wide><input name="name" defaultValue={instrument.name} required/></Field>
        <Field label="Make / model"><input name="model" defaultValue={instrument.model}/></Field>
        <Field label="Serial no."><input name="serial" defaultValue={instrument.serial}/></Field>
        <Field label="Location"><input name="location" defaultValue={instrument.location} required/></Field>
        <Field label="Owner"><input name="owner" defaultValue={instrument.owner} required/></Field>
        <Field label="Owner email"><input name="ownerEmail" type="email" defaultValue={instrument.ownerEmail}/></Field>
        <Field label="Owner phone"><input name="ownerPhone" type="tel" defaultValue={instrument.ownerPhone}/></Field>
        <Field label="Interval"><select name="interval" defaultValue={instrument.intervalMonths}>{intervals.map((n) => <option key={n} value={n}>{n} months</option>)}</select></Field>
        <Field label="Supplier (who sold it)"><select name="supplier" defaultValue={instrument.supplierId || ''}><option value="">Not set</option>{eq.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label="Purchase price (RM)"><input name="price" type="number" min={0} step="0.01" defaultValue={instrument.price}/></Field>
        <Field label="Calibration cost (RM)"><input name="calcost" type="number" min={0} step="0.01" defaultValue={instrument.calibrationCost}/></Field>
        <FormButtons onCancel={close} submit="Save changes"/>
      </form>
    </>;
}
