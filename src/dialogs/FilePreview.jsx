import { useEffect, useState } from 'react';
import { useModal } from '../app/modal';
import { saveBlob } from '../lib/files';
/** Shows a file (PDF, image or HTML) inside a dialog, with a download button. `load` returns the file as a Blob. */
export default function FilePreview({ title, load }) {
    const { close } = useModal();
    const [f, setF] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => {
        let url = '';
        load().then((r) => { url = URL.createObjectURL(r.blob); setF({ ...r, url }); }).catch((e) => setErr(e instanceof Error ? e.message : 'Could not load the file'));
        return () => { if (url)
            URL.revokeObjectURL(url); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (<>
      <h1>{title}</h1>
      {err && <p className="err" role="alert">{err}</p>}
      {!f && !err && <p className="mute">Loading…</p>}
      {f && <iframe title={title} src={f.url} style={{ width: '100%', height: 360, border: '1px solid var(--line)', borderRadius: 8, background: '#fff' }}/>}
      <div className="bar" style={{ margin: '14px 0 0', justifyContent: 'flex-end' }}>
        <button className="btn p" disabled={!f} onClick={() => f && saveBlob(f.fileName, f.blob)}>Download</button>
        <button className="btn" onClick={close}>Close</button>
      </div>
    </>);
}
