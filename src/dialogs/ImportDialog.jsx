import { useState } from 'react';
import { api } from '../api';
import { useAll } from '../app/data';
import { useModal, useRun } from '../app/modal';
import { IMPORT_COLUMNS, IMPORT_SAMPLE, parseCsv, toCsv, validateImport } from '../lib/csv';
import { saveText } from '../lib/files';
/** CSV import with validation preview. The backend must validate again and should also accept .xlsx. */
export default function ImportDialog() {
    const d = useAll();
    const { close } = useModal();
    const run = useRun();
    const [kind, setKind] = useState('instruments');
    const [file, setFile] = useState();
    const [res, setRes] = useState(null);
    const [msg, setMsg] = useState('');
    async function check(k, f) {
        setRes(null);
        setMsg('');
        if (!f)
            return;
        const rows = parseCsv(await f.text());
        if (!rows.length)
            return setMsg('The file is empty.');
        setRes(validateImport(k, rows, d.items, d.suppliers));
    }
    return (<>
      <h1>Import data</h1><p className="sub">Load your existing sheets. In Excel use Save As, CSV. Column names are matched loosely and dates like 05/11/2025 are accepted.</p>
      <div className="form">
        <label className="f">What are you importing?
          <select value={kind} onChange={(e) => { const k = e.target.value; setKind(k); void check(k, file); }}>
            <option value="instruments">Instruments</option><option value="history">Calibration history (back-dated records)</option><option value="suppliers">Suppliers</option>
          </select></label>
        <div className="f bar" style={{ margin: 0 }}><button type="button" className="btn" onClick={() => saveText(kind + '-template.csv', toCsv(IMPORT_COLUMNS[kind], IMPORT_SAMPLE[kind]), 'text/csv')}>Download CSV template</button></div>
        <label className="f">CSV file<input type="file" accept=".csv,text/csv" onChange={(e) => { const f = e.target.files?.[0]; setFile(f); void check(kind, f); }}/></label>
      </div>
      <div style={{ margin: '12px 0' }} aria-live="polite">
        {msg && <p className="mute">{msg}</p>}
        {res && <>
          <p><b>{res.ok.length}</b> rows ready to import{res.bad.length > 0 && <> · <b style={{ color: 'var(--bad)' }}>{res.bad.length}</b> with problems</>}</p>
          {res.bad.slice(0, 6).map((b) => <div key={b.row} className="mute small">Row {b.row}: {b.msg}</div>)}
          {res.ok.length > 0 && <div className="tw" style={{ marginTop: 8 }}><table><tbody>{res.ok.slice(0, 3).map((o, n) => <tr key={n}>{Object.values(o).slice(0, 5).map((v, k) => <td key={k}>{v}</td>)}</tr>)}</tbody></table></div>}
        </>}
      </div>
      <div className="bar" style={{ justifyContent: 'flex-end', margin: 0 }}>
        <button className="btn" onClick={close}>Cancel</button>
        <button className="btn p" disabled={!res || !res.ok.length} onClick={async () => { if (res && (await run(() => api.importRows(kind, res.ok), `${res.ok.length} rows imported`)))
        close(); }}>Import</button>
      </div>
    </>);
}
