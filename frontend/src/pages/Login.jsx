// Split-screen login page: branded balance preview on desktop left, sign-in form + 8 demo chips on right.
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { api, getToken, setAuth } from '../api.js';
import Avatar from '../components/Avatar.jsx';

const DEMO_ACCOUNTS = [
  { name: 'Amit', email: 'amit@example.com' },
  { name: 'Riya', email: 'riya@example.com' },
  { name: 'Rahul', email: 'rahul@example.com' },
  { name: 'Neha', email: 'neha@example.com' },
  { name: 'Karan', email: 'karan@example.com' },
  { name: 'Pooja', email: 'pooja@example.com' },
  { name: 'Sneha', email: 'sneha@example.com' },
  { name: 'Vikram', email: 'vikram@example.com' },
];

export default function Login({ onLogin, showToast }) {
  const [email, setEmail] = useState('amit@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (getToken()) return <Navigate to="/groups" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setAuth(data.token, data.user);
      onLogin?.(data.user);
      navigate('/groups', { replace: true });
    } catch (err) {
      setError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell">
      {/* Desktop Left Branded Panel */}
      <section className="login-visual" aria-hidden="true">
        <div className="brand login-visual__brand">
          <span className="brand__mark">SB</span>
          <span>Split Bills</span>
        </div>

        <div className="login-preview">
          <div className="login-preview__head">
            <span className="login-preview__title">Goa Weekend</span>
            <div className="avatar-stack">
              <Avatar name="Amit" size="sm" />
              <Avatar name="Riya" size="sm" />
              <Avatar name="Rahul" size="sm" />
            </div>
          </div>

          <div className="login-preview__amount">+₹600.00</div>
          <div className="login-preview__sub">You are owed</div>

          <div className="preview-bars">
            <div className="preview-bar-row">
              <span>Amit</span>
              <div className="preview-track">
                <span />
                <span className="preview-fill preview-fill--pos" style={{ width: '100%' }} />
              </div>
              <span className="mono" style={{ textAlign: 'right', color: '#c6f432' }}>+₹600</span>
            </div>
            <div className="preview-bar-row">
              <span>Riya</span>
              <div className="preview-track">
                <span className="preview-fill preview-fill--neg" style={{ width: '50%' }} />
                <span />
              </div>
              <span className="mono" style={{ textAlign: 'right', color: '#ff7369' }}>-₹300</span>
            </div>
            <div className="preview-bar-row">
              <span>Rahul</span>
              <div className="preview-track">
                <span className="preview-fill preview-fill--neg" style={{ width: '50%' }} />
                <span />
              </div>
              <span className="mono" style={{ textAlign: 'right', color: '#ff7369' }}>-₹300</span>
            </div>
          </div>
        </div>

        <div className="login-visual__foot">Exact paise math · Zero rounding drift</div>
      </section>

      {/* Form Pane */}
      <section className="login-form-pane">
        <div className="card login-card fade-up">
          <div className="login-card__head">
            <span className="brand__mark login-card__mobile-brand" aria-hidden="true">SB</span>
            <h1>Sign in</h1>
          </div>

          <form onSubmit={handleSubmit} className="stack">
            <label className="field">
              <span className="field__label">Email</span>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amit@example.com"
                autoComplete="email"
                disabled={loading}
              />
            </label>

            <label className="field">
              <span className="field__label">Password</span>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password123"
                autoComplete="current-password"
                disabled={loading}
              />
            </label>

            {error && (
              <div className="inline-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="demo-section">
            <span className="demo-section__label">Demo accounts · password123</span>
            <div className="chip-grid">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className={`chip ${email === acc.email ? 'is-active' : ''}`}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('password123');
                    setError('');
                  }}
                  disabled={loading}
                >
                  {acc.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
