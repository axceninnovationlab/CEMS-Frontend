/** Builds an RFC 822 .eml file (opens in Outlook). The real backend should produce and store this on send. */
export function buildEml(r) {
    const b = '----CEMS' + r.id;
    const nl = (t) => t.replace(/\r?\n/g, '\r\n');
    let t = 'From: CEMS Alerts <no-reply@cems.example.com>\r\n' +
        `To: ${r.recipientName} <${r.recipientEmail}>\r\n` +
        (r.cc ? `Cc: ${r.cc}\r\n` : '') +
        `Subject: ${r.subject}\r\nDate: ${new Date(r.sentAt).toUTCString()}\r\nMIME-Version: 1.0\r\n` +
        `Content-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n` +
        nl(r.body) + (r.attachmentName && !r.attachmentData ? `\r\n\r\n[Attachment: ${r.attachmentName}]` : '') + '\r\n';
    if (r.attachmentName && r.attachmentData) {
        t += `--${b}\r\nContent-Type: application/octet-stream; name="${r.attachmentName}"\r\nContent-Transfer-Encoding: base64\r\n` +
            `Content-Disposition: attachment; filename="${r.attachmentName}"\r\n\r\n` +
            r.attachmentData.replace(/(.{76})/g, '$1\r\n') + '\r\n';
    }
    return t + `--${b}--\r\n`;
}
export const emlFileName = (r) => (r.subject.replace(/[^A-Za-z0-9 _.-]/g, '').slice(0, 60) || 'reminder') + '.eml';
