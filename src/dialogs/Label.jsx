import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useModal } from '../app/modal';
import { useToast } from '../app/toast';
import { fmt } from '../lib/dates';
import { saveText } from '../lib/files';
import { qrPath, qrTarget } from '../lib/qr';
import { latestCalibration, nextDue } from '../lib/rules';
export const LABEL_SIZES = { '62x29': { w: 62, h: 29, label: '62 × 29 mm (small)' }, '100x50': { w: 100, h: 50, label: '100 × 50 mm (large)' } };
/** The sticker itself. Millimetre sizes and inline styles so it prints at true size and can be exported as standalone HTML.
 *  The final layout must follow the client's label stock and printer. */
export function StickerLabel({ i, size, labName }) {
    const big = size === '100x50', { w, h } = LABEL_SIZES[size];
    const fs = big ? [11, 13, 8, 10] : [7, 9, 5.5, 7], qw = big ? 30 : 19;
    const l = latestCalibration(i);
    const qr = qrPath(qrTarget(i.id));
    return (<div className="print-only" style={{ width: `${w}mm`, height: `${h}mm`, border: '1px solid #000', background: '#fff', color: '#000', fontFamily: 'Arial,Helvetica,sans-serif', display: 'flex', boxSizing: 'border-box', overflow: 'hidden' }}>
      <div style={{ flex: 1, minWidth: 0, padding: '1.5mm 2mm', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ background: '#000', color: '#fff', fontWeight: 700, fontSize: `${fs[0]}pt`, textAlign: 'center', padding: '.4mm 0' }}>CALIBRATED</div>
        <div style={{ fontWeight: 700, fontSize: `${fs[1]}pt` }}>{i.id}</div>
        <div style={{ fontSize: `${fs[2]}pt`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i.name}</div>
        <div style={{ fontSize: `${fs[2]}pt` }}>Calibrated: {l ? fmt(l.date) : '—'}</div>
        <div style={{ fontWeight: 700, fontSize: `${fs[3]}pt` }}>Next due: {fmt(nextDue(i))}</div>
        {big && <div style={{ fontSize: `${fs[2]}pt` }}>Cert: {l?.certificateNo} · {labName}</div>}
      </div>
      <div style={{ width: `${qw}mm`, padding: '1.5mm', display: 'flex', alignItems: 'center', flex: 'none' }}>
        <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" style={{ width: '100%', height: '100%' }}><path d={qr.path} fill="#000"/></svg>
      </div>
    </div>);
}
export default function LabelDialog({ i, labs }) {
    const { close } = useModal();
    const toast = useToast();
    const [size, setSize] = useState('62x29');
    const { w, h } = LABEL_SIZES[size];
    const labName = labs.find((s) => s.id === latestCalibration(i)?.labId)?.name || '';
    const download = () => saveText(`${i.id}-sticker.html`, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${i.id} sticker</title><style>@page{size:${w}mm ${h}mm;margin:0}body{margin:0}</style></head><body>${renderToStaticMarkup(<StickerLabel i={i} size={size} labName={labName}/>)}</body></html>`, 'text/html');
    const print = () => { try {
        window.print();
    }
    catch {
        toast('Printing is not available here. Use Download label.', { type: 'error' });
    } };
    return (<>
      <style>{`@media print{@page{size:${w}mm ${h}mm;margin:0}}`}</style>
      <h1>Calibration sticker</h1><p className="sub">{i.id} · {i.name}</p>
      <div className="bar"><label>Label size{' '}
        <select value={size} onChange={(e) => setSize(e.target.value)}>{Object.entries(LABEL_SIZES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
      </label></div>
      <div className="lblwrap"><StickerLabel i={i} size={size} labName={labName}/></div>
      <p className="mute small">Sample template. The final layout follows the client's label stock and printer. The QR code opens this instrument's page: {qrTarget(i.id)}</p>
      <div className="bar" style={{ justifyContent: 'flex-end', margin: 0 }}>
        <button className="btn" onClick={close}>Close</button>
        <button className="btn" onClick={download}>Download label</button>
        <button className="btn p" onClick={print}>Print sticker</button>
      </div>
    </>);
}
