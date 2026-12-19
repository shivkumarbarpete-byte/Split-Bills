// Group detail page: balance hero card (count-up), 2-col bento grid, animated diverging bars, and category icons.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Car,
  Home,
  Plane,
  ShoppingBag,
  Ticket,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { api, expenseCategoryKey, getStoredUser, relativeDate, rupees, rupeesToPaise } from '../api.js';
import Avatar from '../components/Avatar.jsx';

const CATEGORY_ICONS = {
  food: UtensilsCrossed,
  transport: Car,
  travel: Plane,
  shopping: ShoppingBag,
  home: Home,
  entertainment: Ticket,
  default: Wallet,
};

// Smoothly animates a numeric integer value in paise on load/update (respects reduced motion)
function useCountUp(target) {
  const [value, setValue] = useState(target);
  const prevRef = useRef(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      prevRef.current = target;
      const id = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(id);
    }

    const from = prevRef.current;
    const start = performance.now();
    const duration = 360;
    let raf = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return value;
}

export default function Group({ user, showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = user || getStoredUser();
  const formRef = useRef(null);
  const descInputRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [barsReady, setBarsReady] = useState(false);

  // Add Expense / Settle Up state
  const [activeTab, setActiveTab] = useState('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseError, setExpenseError] = useState('');

  const [settleFrom, setSettleFrom] = useState('');
  const [settleTo, setSettleTo] = useState('');
  const [settleAmount, setSettleAmount] = useState('');
  const [settleNote, setSettleNote] = useState('');
  const [savingSettle, setSavingSettle] = useState(false);
  const [settleError, setSettleError] = useState('');

  const applyGroupData = useCallback(
    (d) => {
      setData(d);
      const ids = d.balances.map((b) => b.userId);
      setPaidBy((prev) =>
        prev && ids.includes(prev) ? prev : currentUser?.id && ids.includes(currentUser.id) ? currentUser.id : ids[0] || ''
      );
      setSettleFrom((prev) => (prev && ids.includes(prev) ? prev : ids[0] || ''));
      setSettleTo((prev) => (prev && ids.includes(prev) ? prev : ids[1] || ids[0] || ''));
    },
    [currentUser]
  );

  const loadGroup = useCallback(async () => {
    setPageError('');
    try {
      const d = await api(`/groups/${id}`);
      applyGroupData(d);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      setPageError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, navigate, applyGroupData]);

  useEffect(() => {
    let active = true;
    api(`/groups/${id}`)
      .then((d) => {
        if (!active) return;
        setPageError('');
        applyGroupData(d);
        requestAnimationFrame(() => {
          if (active) setBarsReady(true);
        });
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          navigate('/login', { replace: true });
          return;
        }
        setPageError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate, applyGroupData]);

  const myBalanceRaw =
    data?.balances.find((b) => b.userId === currentUser?.id)?.balance ?? 0;
  const animatedBalance = useCountUp(myBalanceRaw);

  const focusExpenseForm = () => {
    setActiveTab('expense');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => descInputRef.current?.focus(), 180);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setExpenseError('');

    const paise = rupeesToPaise(amount);
    if (!description.trim()) {
      setExpenseError('Description is required.');
      return;
    }
    if (!Number.isInteger(paise) || paise < 100 || paise > 10000000) {
      setExpenseError('Amount must be between ₹1.00 and ₹1,00,000.00.');
      return;
    }

    setSavingExpense(true);
    try {
      await api(`/groups/${id}/expenses`, {
        method: 'POST',
        body: { description: description.trim(), amount: paise, paidBy },
      });
      setDescription('');
      setAmount('');
      showToast?.('Expense added', 'success');
      await loadGroup();
    } catch (err) {
      setExpenseError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleSettle = async (e) => {
    e.preventDefault();
    setSettleError('');

    const paise = rupeesToPaise(settleAmount);
    if (settleFrom === settleTo) {
      setSettleError('Payer and receiver must differ.');
      return;
    }
    if (!Number.isInteger(paise) || paise < 1 || paise > 10000000) {
      setSettleError('Enter a valid amount (e.g. 33.33).');
      return;
    }

    setSavingSettle(true);
    try {
      await api(`/groups/${id}/settlements`, {
        method: 'POST',
        body: { from: settleFrom, to: settleTo, amount: paise, note: settleNote.trim() },
      });
      setSettleAmount('');
      setSettleNote('');
      showToast?.('Settlement recorded', 'success');
      await loadGroup();
    } catch (err) {
      setSettleError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setSavingSettle(false);
    }
  };

  const handleQuickSettle = async (s) => {
    setSettleError('');
    setSavingSettle(true);
    try {
      await api(`/groups/${id}/settlements`, {
        method: 'POST',
        body: { from: s.from, to: s.to, amount: s.amount, note: 'Settled' },
      });
      showToast?.(`${s.fromName} paid ${s.toName} ${rupees(s.amount)}`, 'success');
      await loadGroup();
    } catch (err) {
      setSettleError(err.message);
      showToast?.(err.message, 'error');
    } finally {
      setSavingSettle(false);
    }
  };

  if (loading) {
    return (
      <section className="stack-lg" aria-busy="true" aria-label="Loading group">
        <div className="skeleton skeleton--hero" />
        <div className="bento-grid">
          <div className="card stack">
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--bar" />
            <div className="skeleton skeleton--bar" />
            <div className="skeleton skeleton--bar" />
          </div>
          <div className="card stack">
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line" />
          </div>
        </div>
      </section>
    );
  }

  if (pageError || !data) {
    return (
      <div className="empty-state">
        <div className="inline-error">
          <AlertCircle size={16} />
          <span>{pageError || 'Group not found'}</span>
        </div>
        <Link to="/groups" className="btn">
          Back to groups
        </Link>
      </div>
    );
  }

  const nameOf = (uid) => data.balances.find((b) => b.userId === uid)?.name || 'Unknown';
  const maxAbs = Math.max(...data.balances.map((b) => Math.abs(b.balance)), 1);
  const heroTone = myBalanceRaw > 0 ? 'is-pos' : myBalanceRaw < 0 ? 'is-neg' : '';
  const heroSub =
    myBalanceRaw > 0
      ? `You are owed ${rupees(myBalanceRaw)}`
      : myBalanceRaw < 0
      ? `You owe ${rupees(Math.abs(myBalanceRaw))}`
      : 'All settled up';

  return (
    <section className="stack-lg">
      <div>
        <Link to="/groups" className="back-link">
          <ArrowLeft size={16} />
          <span>My Groups</span>
        </Link>

        {/* Hero Balance Card */}
        <div className="balance-hero fade-up">
          <div>
            <div className="balance-hero__label">Your balance · {data.group.name}</div>
            <div className={`balance-hero__amount ${heroTone}`}>
              {rupees(animatedBalance, { signed: true })}
            </div>
            <div className="balance-hero__sub">{heroSub}</div>
          </div>

          <div className="balance-hero__meta">
            <div className="avatar-stack">
              {data.balances.slice(0, 6).map((b) => (
                <Avatar key={b.userId} name={b.name} size="sm" />
              ))}
            </div>
            <div className="hero-stat">
              <span className="hero-stat__label">Total spent</span>
              <span className="hero-stat__val">{rupees(data.totalSpent || 0)}</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat__label">Members</span>
              <span className="hero-stat__val">{data.balances.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bento Grid (2 columns on desktop) */}
      <div className="bento-grid">
        {/* Card 1: Balances */}
        <div className="card fade-up stagger-1">
          <div className="card__head">
            <h2>Balances</h2>
            <div className="legend-row">
              <span className="legend-item">
                <span className="legend-dot legend-dot--owes" aria-hidden="true" />
                <span>Owes</span>
              </span>
              <span className="legend-item">
                <span className="legend-dot legend-dot--gets" aria-hidden="true" />
                <span>Gets back</span>
              </span>
            </div>
          </div>

          <div className="chart-list">
            {data.balances.map((b) => {
              const targetPct =
                b.balance === 0 ? 0 : Math.max(6, Math.round((Math.abs(b.balance) / maxAbs) * 100));
              const pct = barsReady ? targetPct : 0;
              const isNeg = b.balance < 0;
              const isPos = b.balance > 0;
              const badgeClass = isPos ? 'badge--pos' : isNeg ? 'badge--neg' : 'badge--neutral';

              return (
                <div key={b.userId} className="chart-row">
                  <div className="chart-row__person">
                    <Avatar name={b.name} size="sm" />
                    <span className="chart-row__name" title={b.name}>{b.name}</span>
                  </div>

                  <div className="chart-track" role="img" aria-label={`${b.name}: ${rupees(b.balance, { signed: true })}`}>
                    <div className="chart-half chart-half--neg">
                      {isNeg && <div className="chart-bar chart-bar--neg" style={{ width: `${pct}%` }} />}
                    </div>
                    <div className="chart-zero" aria-hidden="true" />
                    <div className="chart-half chart-half--pos">
                      {isPos && <div className="chart-bar chart-bar--pos" style={{ width: `${pct}%` }} />}
                    </div>
                  </div>

                  <span className={`badge chart-row__amount ${badgeClass}`}>
                    {rupees(b.balance, { signed: true })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 2: Who pays whom */}
        <div className="card fade-up stagger-2">
          <div className="card__head">
            <h2>Who pays whom</h2>
            <span className="badge badge--neutral">{data.suggestions.length} transfers</span>
          </div>

          {data.suggestions.length === 0 ? (
            <div className="empty-state empty-state--inline">
              <p className="muted small">Everyone is settled up.</p>
              <button type="button" className="btn btn--sm btn--primary" onClick={focusExpenseForm}>
                Add expense
              </button>
            </div>
          ) : (
            <div className="arrow-list">
              {data.suggestions.map((s) => (
                <div key={`${s.from}-${s.to}`} className="arrow-row">
                  <div className="arrow-row__flow">
                    <Avatar name={s.fromName} size="sm" />
                    <strong className="small">{s.fromName}</strong>
                    <ArrowRight size={15} className="muted" aria-hidden="true" />
                    <Avatar name={s.toName} size="sm" />
                    <strong className="small">{s.toName}</strong>
                  </div>

                  <div className="arrow-row__right">
                    <span className="mono small">{rupees(s.amount)}</span>
                    <button
                      type="button"
                      className="btn btn--sm btn--lime"
                      onClick={() => handleQuickSettle(s)}
                      disabled={savingSettle}
                    >
                      {savingSettle ? '...' : 'Settle'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card 3: Add expense / Settle up */}
        <div className="card fade-up stagger-3" ref={formRef}>
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'expense'}
              className={`tab ${activeTab === 'expense' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('expense')}
            >
              Add expense
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settle'}
              className={`tab ${activeTab === 'settle' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('settle')}
            >
              Settle up
            </button>
          </div>

          {activeTab === 'expense' ? (
            <form onSubmit={handleAddExpense} className="stack">
              <label className="field">
                <span className="field__label">Description</span>
                <input
                  ref={descInputRef}
                  type="text"
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Dinner, cab, groceries"
                  disabled={savingExpense}
                />
              </label>

              <div className="form-grid">
                <label className="field">
                  <span className="field__label">Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max="100000"
                    className="input mono"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="100.00"
                    disabled={savingExpense}
                  />
                </label>

                <label className="field">
                  <span className="field__label">Paid by</span>
                  <select
                    className="input"
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    disabled={savingExpense}
                  >
                    {data.balances.map((b) => (
                      <option key={b.userId} value={b.userId}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <p className="small muted">Split equally among {data.balances.length} members.</p>

              {expenseError && (
                <div className="inline-error">
                  <AlertCircle size={16} />
                  <span>{expenseError}</span>
                </div>
              )}

              <button type="submit" className="btn btn--primary btn--full" disabled={savingExpense}>
                {savingExpense ? 'Adding...' : 'Add expense'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSettle} className="stack">
              <div className="form-grid">
                <label className="field">
                  <span className="field__label">From</span>
                  <select
                    className="input"
                    value={settleFrom}
                    onChange={(e) => setSettleFrom(e.target.value)}
                    disabled={savingSettle}
                  >
                    {data.balances.map((b) => (
                      <option key={b.userId} value={b.userId}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field__label">To</span>
                  <select
                    className="input"
                    value={settleTo}
                    onChange={(e) => setSettleTo(e.target.value)}
                    disabled={savingSettle}
                  >
                    {data.balances.map((b) => (
                      <option key={b.userId} value={b.userId}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span className="field__label">Amount (₹)</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="100000"
                    className="input mono"
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    placeholder="33.33"
                    disabled={savingSettle}
                  />
                </label>

                <label className="field">
                  <span className="field__label">Note (optional)</span>
                  <input
                    type="text"
                    className="input"
                    value={settleNote}
                    onChange={(e) => setSettleNote(e.target.value)}
                    placeholder="UPI"
                    disabled={savingSettle}
                  />
                </label>
              </div>

              {settleError && (
                <div className="inline-error">
                  <AlertCircle size={16} />
                  <span>{settleError}</span>
                </div>
              )}

              <button type="submit" className="btn btn--lime btn--full" disabled={savingSettle}>
                {savingSettle ? 'Saving...' : 'Record settlement'}
              </button>
            </form>
          )}
        </div>

        {/* Card 4: Expenses */}
        <div className="card fade-up stagger-4">
          <div className="card__head">
            <h2>Expenses</h2>
            <span className="badge badge--neutral">{data.expenses.length}</span>
          </div>

          {data.expenses.length === 0 ? (
            <div className="empty-state empty-state--inline">
              <p className="muted small">No expenses yet.</p>
              <button type="button" className="btn btn--sm btn--primary" onClick={focusExpenseForm}>
                Add expense
              </button>
            </div>
          ) : (
            <ul className="expense-list">
              {data.expenses.map((exp) => {
                const Icon = CATEGORY_ICONS[expenseCategoryKey(exp.description)];
                return (
                  <li key={exp._id} className="expense-row">
                    <div className="expense-row__left">
                      <span className="cat-icon" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <div className="expense-row__info">
                        <div className="expense-row__title">{exp.description}</div>
                        <div className="expense-row__meta">
                          {nameOf(exp.paidBy)} paid · {relativeDate(exp.createdAt)}
                        </div>
                        <div className="expense-row__shares">
                          {exp.shares.map((sh) => `${nameOf(sh.userId)} ${rupees(sh.amount)}`).join(' · ')}
                        </div>
                      </div>
                    </div>
                    <div className="expense-row__amount">{rupees(exp.amount)}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recorded Settlements */}
        {data.settlements && data.settlements.length > 0 && (
          <div className="card bento-span-2 fade-up">
            <div className="card__head">
              <h2>Settlements</h2>
              <span className="badge badge--pos">{data.settlements.length} paid</span>
            </div>

            <div className="arrow-list">
              {data.settlements.map((st) => (
                <div key={st._id} className="arrow-row">
                  <div className="arrow-row__flow">
                    <Avatar name={nameOf(st.from)} size="sm" />
                    <strong className="small">{nameOf(st.from)}</strong>
                    <ArrowRight size={15} className="muted" aria-hidden="true" />
                    <Avatar name={nameOf(st.to)} size="sm" />
                    <strong className="small">{nameOf(st.to)}</strong>
                    <span className="small muted">
                      · {relativeDate(st.createdAt)}
                      {st.note ? ` · ${st.note}` : ''}
                    </span>
                  </div>
                  <span className="badge badge--pos">{rupees(st.amount)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
