/** Saves a Blob through the browser's normal download. */
export function saveBlob(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const saveText = (name, text, type = 'text/plain') => saveBlob(name, new Blob([text], { type }));
export const readBase64 = (f) => new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => res('');
    r.readAsDataURL(f);
});
