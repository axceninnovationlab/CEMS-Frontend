import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../app/auth';
import { useToast } from '../app/toast';
import { Empty, Loading, PageHead } from '../components/ui';

export default function Users() {
  const toast = useToast();
  const { user } = useAuth();
  const key = `cems-users-cache-v1:${user.id}`;
  const [cached] = useState(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) || 'null');
      return Array.isArray(value) ? value : null;
    } catch { return null; }
  });
  const [users, setUsers] = useState(cached || []);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!cached) setLoading(true);
    setError('');
    try {
      const result = await api.listUsers();
      setUsers(result);
      try { sessionStorage.setItem(key, JSON.stringify(result)); } catch { /* Ignore full session storage. */ }
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load users'); }
    finally { setLoading(false); }
  }, [cached, key]);
  useEffect(() => { void load(); }, [load]);

  async function submit(e) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    setBusy(true); setError('');
    try {
      const user = await api.createStaff({ name: String(form.get('name')).trim(), email: String(form.get('email')).trim(), password: String(form.get('password')) });
      setUsers((current) => {
        const updated = [...current, user];
        try { sessionStorage.setItem(key, JSON.stringify(updated)); } catch { /* Ignore full session storage. */ }
        return updated;
      });
      formElement.reset();
      toast(`Staff account created for ${user.email}`, { type: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not create staff account';
      setError(message);
      toast(message, { type: 'error', duration: 6000 });
    }
    finally { setBusy(false); }
  }

  return (<>
    <PageHead title="Staff accounts" sub="Create staff sign-ins. Staff can use the CEMS work areas; account management stays with admins."/>
    <div className="card" style={{ marginBottom: 14 }}>
      <h3 style={{ marginTop: 0 }}>Create staff account</h3>
      <form className="form" onSubmit={submit}>
        <label className="f">Name<input name="name" autoComplete="name" required/></label>
        <label className="f">Email<input name="email" type="email" autoComplete="email" required/></label>
        <label className="f">Temporary password<input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required/></label>
        {error && <p className="err f" role="alert">{error}</p>}
        <div className="f bar" style={{ justifyContent: 'flex-end', margin: 0 }}><button className="btn p" disabled={busy}>{busy ? 'Creating…' : 'Create staff account'}</button></div>
      </form>
      <p className="mute small" style={{ marginBottom: 0 }}>Share the temporary password with the staff member securely. They can sign in with the email and password you enter here.</p>
    </div>
    <div className="card" style={{ padding: '4px 6px' }}><div className="tw"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th></tr></thead>
      <tbody>{loading ? <tr><td colSpan={4}><Loading/></td></tr> : users.length ? users.map((user) => <tr key={user.id}>
        <td>{user.name || '—'}</td><td>{user.email}</td><td>{user.role}</td><td>{user.created_at ? new Date(user.created_at).toLocaleString() : '—'}</td>
      </tr>) : error ? <tr><td colSpan={4} className="err">{error}</td></tr> : <Empty cols={4}>No accounts found.</Empty>}</tbody>
    </table></div></div>
    {!loading && error && users.length > 0 && <p className="err" role="alert">{error}</p>}
  </>);
}
