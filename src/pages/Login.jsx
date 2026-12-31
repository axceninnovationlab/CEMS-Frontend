import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, IS_MOCK } from '../api';
import { useAuth } from '../app/auth';
import { ThemeToggle } from '../app/theme';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState(() => location.pathname === '/reset-password' ? 'reset' : location.pathname === '/forgot-password' ? 'forgot' : 'login');
  const resetToken = new URLSearchParams(location.search).get('token') || '';

  function changeMode(next) {
    setMode(next); setErr(''); setNotice(''); setShowPassword(false);
    if (next === 'forgot') nav('/forgot-password');
    else if (next === 'login' || next === 'register') nav('/login');
  }

  async function submitLogin(email, password, name = '') {
    setBusy(true); setErr('');
    try {
      if (mode === 'register') await api.register({ email, password, name });
      await login(email, password);
      nav(from, { replace: true });
    } catch (e) { setErr(e instanceof Error ? e.message : 'Sign-in failed'); }
    finally { setBusy(false); }
  }

  const submit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    setErr(''); setNotice(''); setBusy(true);
    try {
      if (mode === 'forgot') {
        await api.requestPasswordReset(email);
        setNotice('If an account exists for that email, a password reset link has been sent.');
      } else if (mode === 'reset') {
        const confirm = String(f.get('confirmPassword') || '');
        if (!resetToken) throw new Error('This reset link is invalid. Request a new one.');
        if (password !== confirm) throw new Error('The passwords do not match.');
        await api.resetPassword(resetToken, password);
        setMode('login'); nav('/login', { replace: true });
        setNotice('Password updated. Sign in with your new password.');
      } else {
        if (mode === 'register') await api.register({ email, password, name: String(f.get('name') || '') });
        await login(email, password);
        nav(from, { replace: true });
      }
    } catch (e) { setErr(e instanceof Error ? e.message : 'Request failed'); }
    finally { setBusy(false); }
  };

  const hasPassword = mode !== 'forgot';
  const isRegister = mode === 'register';
  const isReset = mode === 'reset';
  return (<div className="login">
    <div className="login-theme"><ThemeToggle/></div>
    <form className="card" onSubmit={submit}>
      <div className="logo login-logo" style={{ padding: 0 }}>
        <span className="logo-mark" aria-hidden="true"><b>CE</b><i/></span>
        <span className="logo-copy"><b>CEMS</b><small>Calibration Equipment Management System</small></span>
      </div>
      {isRegister && <label>Name<input name="name" required autoComplete="name"/></label>}
      {mode !== 'reset' && <label>Email<input name="email" type="email" required autoComplete="username" autoFocus/></label>}
      {hasPassword && <label>{isReset ? 'New password' : 'Password'}<span className="password-field"><input name="password" type={showPassword ? 'text' : 'password'} required minLength={isRegister || isReset ? 8 : undefined} maxLength={72} autoComplete={isRegister || isReset ? 'new-password' : 'current-password'}/><button className="password-visibility" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></span></label>}
      {isReset && <label>Confirm new password<span className="password-field"><input name="confirmPassword" type={showPassword ? 'text' : 'password'} required minLength={8} maxLength={72} autoComplete="new-password"/><button className="password-visibility" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></span></label>}
      {err && <div className="err" role="alert">{err}</div>}
      {notice && <div className="small notice" role="status">{notice}</div>}
      <button className="btn p" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : isReset ? 'Update password' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</button>
      {!IS_MOCK && mode === 'login' && <button type="button" className="btn auth-secondary" onClick={() => changeMode('forgot')}>Forgot password?</button>}
      {!IS_MOCK && (mode === 'forgot' || mode === 'reset') && <button type="button" className="btn auth-secondary" onClick={() => changeMode('login')}>Back to sign in</button>}
      {!IS_MOCK && mode === 'login' && <button type="button" className="btn auth-secondary" onClick={() => changeMode('register')}>First time? Create account</button>}
      {!IS_MOCK && isRegister && <p className="small mute">The first account becomes the admin. Later accounts must be created by an admin.</p>}
      {IS_MOCK && mode === 'login' && (<div className="small mute">
        Sample data mode. Sign in as:
        <div className="bar" style={{ margin: '6px 0 0' }}>
          <button type="button" className="btn" onClick={() => submitLogin('admin@example.com', 'admin123')}>Admin</button>
          <button type="button" className="btn" onClick={() => submitLogin('staff@example.com', 'staff123')}>Staff</button>
        </div>
      </div>)}
    </form>
  </div>);
}
