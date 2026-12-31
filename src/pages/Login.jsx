import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, IS_MOCK } from '../api';
import { useAuth } from '../app/auth';
import { ThemeToggle } from '../app/theme';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/';
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [register, setRegister] = useState(false);

  async function go(email, password, name = '') {
    setBusy(true); setErr('');
    try {
      if (register) await api.register({ email, password, name });
      await login(email, password);
      nav(from, { replace: true });
    } catch (e) { setErr(e instanceof Error ? e.message : 'Sign-in failed'); }
    finally { setBusy(false); }
  }
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void go(String(f.get('email')), String(f.get('password')), String(f.get('name') || ''));
  };
  return (<div className="login">
    <div className="login-theme"><ThemeToggle/></div>
    <form className="card" onSubmit={submit}>
      <div className="logo login-logo" style={{ padding: 0 }}>
        <span className="logo-mark" aria-hidden="true"><b>CE</b><i/></span>
        <span className="logo-copy"><b>CEMS</b><small>Calibration Equipment Management System</small></span>
      </div>
      {register && <label>Name<input name="name" required autoComplete="name"/></label>}
      <label>Email<input name="email" type="email" required autoComplete="username" autoFocus/></label>
      <label>Password<input name="password" type="password" required minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'}/></label>
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn p" disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
      {!IS_MOCK && <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => { setRegister(!register); setErr(''); }}>
        {register ? 'Back to sign in' : 'First time? Create account'}
      </button>}
      {!IS_MOCK && register && <p className="small mute">The first account becomes the admin. Later accounts must be created by an admin.</p>}
      {IS_MOCK && (<div className="small mute">
        Sample data mode. Sign in as:
        <div className="bar" style={{ margin: '6px 0 0' }}>
          <button type="button" className="btn" onClick={() => go('admin@example.com', 'admin123')}>Admin</button>
          <button type="button" className="btn" onClick={() => go('staff@example.com', 'staff123')}>Staff</button>
        </div>
      </div>)}
    </form>
  </div>);
}
