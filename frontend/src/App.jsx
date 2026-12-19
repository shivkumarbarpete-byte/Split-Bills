// Root app component: dark-default theme, frosted sidebar (desktop), bottom nav (mobile), toasts, and routes.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGrid, LogOut, Moon, Sun } from 'lucide-react';
import { api, clearAuth, getStoredUser, getToken, setAuth } from './api.js';
import Avatar from './components/Avatar.jsx';
import Toast from './components/Toast.jsx';
import Login from './pages/Login.jsx';
import Groups from './pages/Groups.jsx';
import Group from './pages/Group.jsx';

function PrivateRoute({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(getStoredUser);
  const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark'; // dark mode is default
  });
  const timerRef = useRef(null);
  const toastSeq = useRef(0);

  const token = getToken();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!token || user) return;
    let active = true;
    api('/auth/me')
      .then((me) => {
        if (!active) return;
        setUser(me);
        setAuth(token, me);
      })
      .catch(() => {
        if (!active) return;
        clearAuth();
        setUser(null);
        navigate('/login', { replace: true });
      });
    return () => {
      active = false;
    };
  }, [token, user, navigate]);

  const showToast = useCallback((message, type = 'success') => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, message, type });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    showToast(`Signed in as ${loggedInUser.name}`, 'success');
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    showToast('Signed out', 'success');
    navigate('/login', { replace: true });
  };

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const isLogin = location.pathname === '/login' || !token;
  const onGroups = location.pathname.startsWith('/groups');

  if (isLogin) {
    return (
      <>
        <button
          type="button"
          className="btn btn--ghost btn--icon login-theme-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <Routes>
          <Route path="/login" element={<Login onLogin={handleLogin} showToast={showToast} />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>

        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="app-shell">
      {/* Desktop Frosted Glass Sidebar */}
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar__top">
          <Link to="/groups" className="brand">
            <span className="brand__mark" aria-hidden="true">SB</span>
            <span>Split Bills</span>
          </Link>

          <nav className="sidebar__nav">
            <Link to="/groups" className={`sidebar__link ${onGroups ? 'is-active' : ''}`}>
              <LayoutGrid size={18} />
              <span>My Groups</span>
            </Link>
            <button type="button" className="sidebar__link" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </nav>
        </div>

        <div className="sidebar__bottom">
          {user && (
            <div className="sidebar__user">
              <Avatar name={user.name} size="sm" />
              <div className="sidebar__user-meta">
                <span className="sidebar__user-name">{user.name}</span>
                <span className="sidebar__user-email">{user.email}</span>
              </div>
            </div>
          )}

          <button type="button" className="btn btn--ghost btn--full" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="mobile-topbar">
        <Link to="/groups" className="brand">
          <span className="brand__mark" aria-hidden="true">SB</span>
          <span>Split Bills</span>
        </Link>
        {user && <Avatar name={user.name} size="sm" />}
      </header>

      {/* Main Content */}
      <main className="main-area">
        <div className="main-inner">
          <Routes>
            <Route path="/login" element={<Navigate to="/groups" replace />} />
            <Route
              path="/groups"
              element={
                <PrivateRoute>
                  <Groups user={user} showToast={showToast} />
                </PrivateRoute>
              }
            />
            <Route
              path="/groups/:id"
              element={
                <PrivateRoute>
                  <Group user={user} showToast={showToast} />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/groups" replace />} />
          </Routes>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <Link to="/groups" className={`bottom-nav__item ${onGroups ? 'is-active' : ''}`}>
          <LayoutGrid size={18} />
          <span>Groups</span>
        </Link>
        <button type="button" className="bottom-nav__item" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
        <button type="button" className="bottom-nav__item" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </nav>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
