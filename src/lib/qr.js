import qrcode from 'qrcode-generator';
/** Returns an inline SVG path string for a QR code. Works offline, no network calls. */
export function qrPath(text) {
    const q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    let path = '';
    for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++)
            if (q.isDark(r, c))
                path += `M${c} ${r}h1v1h-1z`;
    return { path, size: n };
}
/** What the sticker QR code encodes: a link to the instrument page. */
export const qrTarget = (tag) => (import.meta.env.VITE_QR_BASE_URL || window.location.origin).replace(/\/$/, '') + '/instruments/' + encodeURIComponent(tag);
