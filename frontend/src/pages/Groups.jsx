// Groups dashboard: grid of group cards with overlapping avatars and a modal/bottom-sheet to create groups.
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Plus, X } from 'lucide-react';
import { api, getStoredUser, rupees } from '../api.js';
import Avatar from '../components/Avatar.jsx';

export default function Groups({ user, showToast }) {
  const navigate = useNavigate();
  const currentUser = user || getStoredUser();

  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [gData, uData] = await Promise.all([api('/groups'), api('/auth/users')]);
      setGroups(gData);
      setUsers(uData);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    let active = true;
    Promise.all([api('/groups'), api('/auth/users')])
      .then(([gData, uData]) => {
        if (!active) return;
        setGroups(gData);
        setUsers(uData);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          navigate('/login', { replace: true });
          return;
        }
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const otherUsers = users.filter((u) => u.id !== currentUser?.id);

  const toggleMember = (uid) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const openModal = () => {
    setFormError('');
    setName('');
    setSelectedIds([]);
    setModalOpen(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('Group name is required.');
      return;
    }
    if (selectedIds.length < 1) {
      setFormError('Select at least 1 other member.');
      return;
    }

    setCreating(true);
    try {
      const created = await api('/groups', {
        method: 'POST',
        body: { name: name.trim(), memberIds: selectedIds },
      });
      setModalOpen(false);
      setName('');
      setSelectedIds([]);
      showToast?.(`Created "${created.name}"`, 'success');
      await loadData();
    } catch (err) {
      setFormError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="fade-up">
      <div className="page-header">
        <h1>My Groups</h1>
        <button type="button" className="btn btn--primary" onClick={openModal}>
          <Plus size={18} />
          <span>New group</span>
        </button>
      </div>

      {loading ? (
        <div className="groups-grid" aria-busy="true" aria-label="Loading groups">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card stack">
              <div className="skeleton skeleton--title" />
              <div className="skeleton skeleton--avatars" />
              <div className="skeleton skeleton--line" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="inline-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn" onClick={loadData}>
            Retry
          </button>
        </div>
      ) : groups.length === 0 ? (
        <div className="empty-state">
          <p className="muted">No groups yet.</p>
          <button type="button" className="btn btn--primary" onClick={openModal}>
            <Plus size={18} />
            <span>New group</span>
          </button>
        </div>
      ) : (
        <div className="groups-grid">
          {groups.map((g, idx) => {
            const bal = g.myBalance || 0;
            const badgeClass = bal > 0 ? 'badge--pos' : bal < 0 ? 'badge--neg' : 'badge--neutral';

            return (
              <Link
                key={g._id}
                to={`/groups/${g._id}`}
                className="group-card"
                style={{ animationDelay: `${idx * 45}ms` }}
              >
                <div className="group-card__top">
                  <span className="group-card__name">{g.name}</span>
                  <span className={`badge ${badgeClass}`}>{rupees(bal, { signed: true })}</span>
                </div>

                <div className="avatar-stack">
                  {g.members.slice(0, 6).map((m) => (
                    <Avatar key={m._id} name={m.name} size="sm" />
                  ))}
                  {g.members.length > 6 && (
                    <span className="badge badge--neutral" style={{ marginLeft: 8 }}>
                      +{g.members.length - 6}
                    </span>
                  )}
                </div>

                <div className="group-card__footer">
                  <span className="small muted">{g.members.length} members</span>
                  <span className="mono small">{rupees(g.totalSpent || 0)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Modal / Mobile Bottom Sheet */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-group-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !creating) setModalOpen(false);
          }}
        >
          <div className="modal">
            <div className="modal__head">
              <h2 id="new-group-title">New group</h2>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={() => setModalOpen(false)}
                disabled={creating}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="stack">
              <label className="field">
                <span className="field__label">Group name</span>
                <input
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Goa Weekend"
                  autoFocus
                  disabled={creating}
                />
              </label>

              <div className="field">
                <span className="field__label">Select members (you are included)</span>
                <div className="member-picker">
                  {otherUsers.map((u) => {
                    const selected = selectedIds.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        className={`member-btn ${selected ? 'is-selected' : ''}`}
                        onClick={() => toggleMember(u.id)}
                        disabled={creating}
                      >
                        <Avatar name={u.name} size="sm" />
                        <span>{u.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="inline-error">
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              <div className="form-grid">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setModalOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={creating}>
                  {creating ? 'Creating...' : `Create (${selectedIds.length + 1})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
