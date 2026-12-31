import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './app/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Instruments from './pages/Instruments';
import Repairs from './pages/Repairs';
import Suppliers from './pages/Suppliers';
import Alerts from './pages/Alerts';
import History from './pages/History';
import Users from './pages/Users';
export default function App() {
    const { user, loading } = useAuth();
    const loc = useLocation();
    if (loading)
        return <p className="mute" style={{ padding: 24 }}>Loading…</p>;
    if (!user) {
        const publicAuthPaths = ['/login', '/forgot-password', '/reset-password'];
        return publicAuthPaths.includes(loc.pathname) ? <Login /> : <Navigate to="/login" replace state={{ from: loc.pathname }}/>;
    }
    const isAdmin = user.role === 'admin';
    return (<Routes>
      <Route path="/login" element={<Navigate to="/" replace/>}/>
      <Route element={<Layout />}>
        <Route index element={isAdmin ? <Dashboard /> : <Navigate to="/instruments" replace/>}/>
        <Route path="instruments/:tag?" element={<Instruments />}/>
        <Route path="repairs" element={<Repairs />}/>
        <Route path="suppliers/:id?" element={<Suppliers />}/>
        <Route path="alerts" element={<Alerts />}/>
        <Route path="history" element={<History />}/>
        <Route path="users" element={isAdmin ? <Users /> : <Navigate to="/instruments" replace/>}/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Route>
    </Routes>);
}
