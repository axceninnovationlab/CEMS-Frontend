import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useToast } from '../app/toast';
import { Empty, Loading, PageHead } from '../components/ui';

export default function Users() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setUsers(await api.listUsers()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load users'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submit(e) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    setBusy(true); setError('');
    try {
      const user = await api.createStaff({ name: String(form.get('name')).trim(), email: String(form.get('email')).trim(), password: String(form.get('password')) });
      setUsers((current) => [...current, user]);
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
      </tr>) : <Empty cols={4}>No accounts found.</Empty>}</tbody>
    </table></div></div>
    {!loading && error && users.length > 0 && <p className="err" role="alert">{error}</p>}
  </>);
}
