import { api } from '../api';
import { useModal, useRun } from '../app/modal';
import { Field, FormButtons } from '../components/ui';
export default function SupplierForm({ supplier }) {
    const { close } = useModal();
    const run = useRun();
    async function submit(e) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const v = (k) => String(f.get(k) ?? '').trim();
        const values = {
            file: f.get('file')?.size ? f.get('file') : undefined,
            name: v('name'), type: v('type'), contactName: v('contact'), phone: v('phone'), email: v('email'),
            standard: v('std') || supplier?.standard || 'None', accreditationNo: v('accno'), accreditationExpiry: v('exp'), scope: v('scope') || '—',
        };
        const ok = await run(() => supplier ? api.updateSupplier(supplier.id, values) : api.createSupplier(values), supplier ? 'Supplier updated' : 'Supplier added');
        if (ok)
            close();
    }
    return (<>
      <h1>{supplier ? 'Edit supplier' : 'Add supplier'}</h1><p className="sub">Supplier or calibration lab, with its accreditation.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Name" wide><input name="name" defaultValue={supplier?.name} required/></Field>
        <Field label="Type"><select name="type" defaultValue={supplier?.type || 'Equipment supplier'}><option>Equipment supplier</option><option>Calibration lab</option></select></Field>
        <Field label="Contact person"><input name="contact" defaultValue={supplier?.contactName} required/></Field>
        <Field label="Phone"><input name="phone" defaultValue={supplier?.phone} required/></Field>
        <Field label="Email"><input name="email" type="email" defaultValue={supplier?.email} required/></Field>
        <Field label="Accreditation standard"><input name="std" defaultValue={supplier?.standard === "None" ? "" : supplier?.standard} placeholder="ISO 9001, ISO/IEC 17025 (SAMM)…"/></Field>
        <Field label="Certificate no."><input name="accno" defaultValue={supplier?.accreditationNo}/></Field>
        <Field label="Valid until"><input name="exp" type="date" defaultValue={supplier?.accreditationExpiry}/></Field>
        <Field label="Accreditation certificate (optional)" wide><input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"/></Field>
        <Field label="Scope" wide><input name="scope" defaultValue={supplier?.scope}/></Field>
        <FormButtons onCancel={close} submit={supplier ? 'Save changes' : 'Add supplier'}/>
      </form>
    </>);
}
