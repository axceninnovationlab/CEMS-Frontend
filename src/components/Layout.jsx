import { useEffect, useLayoutEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../app/auth';
import { useAll } from '../app/data';
import { activeOnly, calStatus, msaStatus } from '../lib/rules';
import { IS_MOCK } from '../api';
import { resetMock } from '../api/mock';
import { ThemeToggle } from '../app/theme';
const NAV = [['/', 'Dashboard'], ['/instruments', 'Instruments'], ['/repairs', 'Repairs'], ['/suppliers', 'Suppliers'], ['/alerts', 'Alerts'], ['/history', 'History'], ['/users', 'Staff accounts']];
export default function Layout() {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const { user, logout } = useAuth();
    const d = useAll();
    let badge = 0;
    activeOnly(d.items).forEach((i) => { if (calStatus(i, d.alertDays) !== 'valid')
        badge++; if (i.msa && msaStatus(i, d.alertDays) !== 'valid')
        badge++; });
    useEffect(() => {
        if (!menuOpen) return;
        const closeOnEscape = (event) => event.key === 'Escape' && setMenuOpen(false);
        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [menuOpen]);
    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, [location.pathname]);
    return (<div className="app">
      <aside>
        <div className="mobile-head">
          <div className="logo">
            <span className="logo-mark" aria-hidden="true"><b>CE</b><i/></span>
            <span className="logo-copy"><b>CEMS</b><small>Calibration Equipment<br className="logo-break"/> Management</small></span>
          </div>
          <button className="mobile-menu-btn" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>}
          </button>
        </div>
        <nav id="main-navigation" className={`mobile-nav${menuOpen ? ' open' : ''}`} aria-label="Main">
          {NAV.filter(([to]) => (user?.role === 'admin' || to !== '/') && (user?.role === 'admin' || to !== '/users')).map(([to, label]) => (<NavLink key={to} to={to} end={to === '/'}>
              {({ isActive }) => (<span className={'navitem' + (isActive ? ' on' : '')} onClick={() => setMenuOpen(false)}>
                  {label}{to === '/alerts' && badge > 0 && <span className="badge">{badge}</span>}
                </span>)}
            </NavLink>))}
        </nav>
        <div className="side-foot">
          <div className="side-identity">Signed in as <b>{user?.name}</b> ({user?.role})</div>
          <div className="side-theme"><ThemeToggle/></div>
          <div className="side-signout"><button className="btn" onClick={logout}>Sign out</button></div>
          {IS_MOCK && <div className="side-mock"><button className="btn" onClick={() => { resetMock(); location.reload(); }}>Reset sample data</button></div>}
        </div>
      </aside>
      <main>
        {IS_MOCK && <div className="banner">Running on built-in sample data (VITE_API_MODE=mock). Changes are kept only in this browser.</div>}
        <Outlet />
      </main>
    </div>);
}
