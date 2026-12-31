import { useState } from 'react';
import { api, IS_MOCK } from '../api';
import { useAll } from '../app/data';
import { useModal, useRun } from '../app/modal';
import { useToast } from '../app/toast';
import { buildEml, emlFileName } from '../lib/eml';
import { saveText } from '../lib/files';
import { reminderBody } from '../lib/messages';
/** Step 1: choose channels, CC and an attachment, then send. Step 2: preview of what the recipient receives. */
export default function ReminderDialog({ draft, subtitle }) {
    const d = useAll();
    const { close, open } = useModal();
    const run = useRun();
    const toast = useToast();
    const [wa, setWa] = useState(true), [em, setEm] = useState(true), [sample, setSample] = useState(false);
    const [cc, setCc] = useState(d.opsMailbox);
    const [file, setFile] = useState();
    async function send() {
        const channels = [wa && 'WhatsApp', em && 'Email'].filter(Boolean);
        if (!channels.length)
            return toast('Choose WhatsApp, Email or both', { type: 'error' });
        let sent;
        const ok = await run(async () => {
            sent = await api.sendReminder({
                kind: draft.kind, refId: draft.refId, recipientName: draft.person, recipientEmail: draft.email, recipientPhone: draft.phone,
                channels, cc: cc.trim(), subject: draft.subject, body: reminderBody(draft), attachment: file, sampleAttachmentName: sample ? draft.sampleName : undefined,
            });
        }, `Reminder sent via ${channels.join(' + ')}`);
        if (ok && sent)
            open(<ReminderPreview draft={draft} sent={sent}/>, 'min(820px,94%)');
    }
    return (<>
      <h1>Send reminder</h1><p className="sub">{subtitle}</p>
      <dl className="dl" style={{ marginTop: 0 }}>
        <dt>Recipient</dt><dd>{draft.person}</dd><dt>WhatsApp</dt><dd className="mono">{draft.phone}</dd>
        <dt>Email</dt><dd className="mono">{draft.email}</dd><dt>Reason</dt><dd>{draft.reason}</dd>
      </dl>
      <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
        <label><input type="checkbox" checked={wa} onChange={(e) => setWa(e.target.checked)}/> Send via WhatsApp</label>
        <label><input type="checkbox" checked={em} onChange={(e) => setEm(e.target.checked)}/> Send via Email</label>
      </div>
      <div className="form" style={{ marginBottom: 12 }}>
        <label className="f">CC (for example the operations team mailbox)<input value={cc} onChange={(e) => setCc(e.target.value)}/></label>
        <label className="f">Attach a file to the email, such as the quotation (PDF)<input type="file" onChange={(e) => setFile(e.target.files?.[0])}/></label>
        {IS_MOCK && <label className="f" style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}><input type="checkbox" style={{ width: 'auto' }} checked={sample} onChange={(e) => setSample(e.target.checked)}/> Attach a sample quotation ({draft.sampleName})</label>}
      </div>
      <div className="bar" style={{ justifyContent: 'flex-end', margin: 0 }}>
        <button className="btn" onClick={close}>Cancel</button>
        <button className="btn p" onClick={send}>Send now</button>
      </div>
      <p className="mute small" style={{ marginBottom: 0 }}>Every email is saved in the sent history. Contact details come from the owner and supplier records.</p>
    </>);
}
export function ReminderPreview({ draft, sent }) {
    const { close } = useModal();
    const wa = sent.channels.includes('WhatsApp'), em = sent.channels.includes('Email');
    const time = new Date(sent.sentAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return (<>
      <h1>Reminder sent ✓</h1><p className="sub">This is what {draft.person} receives.</p>
      <div className="pv">
        {wa && <div><h5>WhatsApp message</h5><div className="ph"><div className="wah"><b>CEMS Alerts</b><span style={{ opacity: .8, fontSize: 11 }}>to {draft.phone}</span></div>
          <div className="wab"><div className="bub"><b>⚠️ CEMS {draft.title}</b><br />Hi {draft.first}, {draft.line}<br />{draft.extra && <>{draft.extra}<br /></>}{draft.ask}<small>{time} ✓✓</small></div></div></div></div>}
        {em && <div><h5>Email</h5><div className="em">
          <div className="emh"><b>From:</b> CEMS Alerts &lt;no-reply@cems.example.com&gt;<br /><b>To:</b> {sent.recipientName} &lt;{sent.recipientEmail}&gt;<br />{sent.cc && <><b>CC:</b> {sent.cc}<br /></>}<b>Subject:</b> {sent.subject}</div>
          <div className="emb"><p style={{ marginTop: 0 }}>Hi {draft.first},</p><p>{draft.line}</p>{draft.extra && <p>{draft.extra}</p>}<p>{draft.ask}</p>
            {sent.attachmentName && <p style={{ marginBottom: 6 }}><span className="chip">📎 {sent.attachmentName}</span></p>}
            <p style={{ color: '#667085', fontSize: 12, marginBottom: 0 }}>Automatic message from the Calibration Equipment Management System.</p></div></div></div>}
      </div>
      <div className="bar" style={{ justifyContent: 'space-between', margin: 0 }}>
        <span className="mute small">Preview. The real system sends through the client's mail server and WhatsApp account, and saves a copy.</span>
        <span className="bar" style={{ margin: 0 }}>
          {em && <button className="btn" onClick={() => saveText(emlFileName(sent), buildEml(sent), 'message/rfc822')}>Save as .eml</button>}
          <button className="btn p" onClick={close}>Done</button>
        </span>
      </div>
    </>);
}
