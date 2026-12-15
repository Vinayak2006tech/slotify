const { useState, useEffect, useMemo, useCallback } = React;

const API_BASE = '/slots';
const AUTH_BASE = '/auth';
const TOKEN_KEY = 'slotify_token';

/**
 * Interactive 3D Slot Card with cursor-tracking tilt and specular glare.
 */
function SlotCard({ slot, index, isLoggedIn, onToggle, onEdit, onDelete }) {
  const [tilt, setTilt] = useState({ transform: '', glare: '' });
  const [toggling, setToggling] = useState(false);

  function handleMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateX = ((0.5 - py) * 11).toFixed(2);
    const rotateY = ((px - 0.5) * 11).toFixed(2);

    setTilt({
      transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px) scale(1.01)`,
      glare: `radial-gradient(circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.72), transparent 55%)`,
    });
  }

  function handleMouseLeave() {
    setTilt({ transform: '', glare: '' });
  }

  async function handleToggleClick() {
    setToggling(true);
    try {
      await onToggle(slot);
    } finally {
      setToggling(false);
    }
  }

  return (
    <article
      className="slot-card glass"
      style={{
        transform: tilt.transform,
        animationDelay: `${Math.min(index * 45, 280)}ms`,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div className="card-glare" style={{ background: tilt.glare }} />

      <div className="slot-top">
        <div>
          <div className="slot-date">{slot.date}</div>
          <div className="slot-time">{slot.time}</div>
        </div>
        <span className={`badge ${slot.isBooked ? 'badge-booked' : 'badge-available'}`}>
          {slot.isBooked ? 'Booked' : 'Available'}
        </span>
      </div>

      <div className="slot-meta">
        <span>
          Duration: <strong>{slot.duration} min</strong>
        </span>
      </div>

      {isLoggedIn && (
        <div className="slot-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-toggle"
            disabled={toggling}
            onClick={handleToggleClick}
          >
            {toggling ? 'Updating...' : slot.isBooked ? 'Mark Available' : 'Mark Booked'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(slot)}>
            Edit
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(slot)}>
            Delete
          </button>
        </div>
      )}
    </article>
  );
}

/**
 * Animated 3D Light-Mode Background with floating glass shapes & perspective grid.
 */
function AnimatedBackground() {
  return (
    <div className="scene-3d" aria-hidden="true">
      <div className="grid-floor" />
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />
      <div className="shape-3d shape-cube" />
      <div className="shape-3d shape-ring" />
      <div className="shape-3d shape-prism" />
    </div>
  );
}

function App() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState(null);
  const [filter, setFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('asc');
  const [toasts, setToasts] = useState([]);

  // Create form state
  const [cDate, setCDate] = useState('');
  const [cTime, setCTime] = useState('');
  const [cDuration, setCDuration] = useState('');
  const [cErrors, setCErrors] = useState({});
  const [creating, setCreating] = useState(false);

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authErrors, setAuthErrors] = useState({});
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Edit modal state
  const [editSlot, setEditSlot] = useState(null);
  const [eDate, setEDate] = useState('');
  const [eTime, setETime] = useState('');
  const [eDuration, setEDuration] = useState('');
  const [eBooked, setEBooked] = useState(false);
  const [eErrors, setEErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal state
  const [deleteSlot, setDeleteSlot] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const apiRequest = useCallback(
    async (url, options = {}) => {
      const token = localStorage.getItem(TOKEN_KEY);
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(url, { ...options, headers });
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (
        response.status === 401 &&
        !url.startsWith(`${AUTH_BASE}/login`) &&
        !url.startsWith(`${AUTH_BASE}/register`)
      ) {
        clearSession();
        if (!options.silent401) {
          addToast((payload && payload.message) || 'Session expired. Please login.', 'error');
          setAuthMode('login');
          setAuthModalOpen(true);
        }
        throw new Error((payload && payload.message) || 'Not authorized');
      }

      if (!response.ok) {
        const msg =
          (payload && (payload.message || payload.error)) || `Request failed (${response.status})`;
        throw new Error(msg);
      }

      return payload;
    },
    [addToast, clearSession]
  );

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await apiRequest(API_BASE);
      setSlots(data);
    } catch (err) {
      setLoadError(err.message);
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [apiRequest, addToast]);

  // Restore session and load slots on mount
  useEffect(() => {
    async function init() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        try {
          const data = await apiRequest(`${AUTH_BASE}/me`, { silent401: true });
          setUser(data.user);
        } catch {
          clearSession();
        }
      }
      await fetchSlots();
    }
    init();
  }, [apiRequest, clearSession, fetchSlots]);

  // Derived stats
  const stats = useMemo(() => {
    const total = slots.length;
    const booked = slots.filter((s) => s.isBooked).length;
    return { total, available: total - booked, booked };
  }, [slots]);

  // Filtered & sorted slots
  const visibleSlots = useMemo(() => {
    let list = [...slots];
    if (filter === 'available') list = list.filter((s) => !s.isBooked);
    if (filter === 'booked') list = list.filter((s) => s.isBooked);
    list.sort((a, b) => {
      const kA = `${a.date} ${a.time}`;
      const kB = `${b.date} ${b.time}`;
      return sortOrder === 'asc' ? kA.localeCompare(kB) : kB.localeCompare(kA);
    });
    return list;
  }, [slots, filter, sortOrder]);

  function validateSlotFields(dateVal, timeVal, durationVal) {
    const errs = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal.trim())) errs.date = 'Please select a valid date.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeVal.trim())) errs.time = 'Please select a valid time.';
    const num = Number(durationVal);
    if (!Number.isFinite(num) || num < 1) errs.duration = 'Duration must be at least 1 minute.';
    return errs;
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const errs = validateSlotFields(cDate, cTime, cDuration);
    setCErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCreating(true);
    try {
      await apiRequest(API_BASE, {
        method: 'POST',
        body: JSON.stringify({
          date: cDate.trim(),
          time: cTime.trim(),
          duration: Number(cDuration),
        }),
      });
      setCDate('');
      setCTime('');
      setCDuration('');
      addToast('Slot created successfully');
      await fetchSlots();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  }

  async function handleToggle(slot) {
    try {
      await apiRequest(`${API_BASE}/${slot._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isBooked: !slot.isBooked }),
      });
      addToast(`Slot marked as ${!slot.isBooked ? 'Booked' : 'Available'}`);
      await fetchSlots();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function openEdit(slot) {
    setEditSlot(slot);
    setEDate(slot.date);
    setETime(slot.time);
    setEDuration(String(slot.duration));
    setEBooked(Boolean(slot.isBooked));
    setEErrors({});
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    const errs = validateSlotFields(eDate, eTime, eDuration);
    setEErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingEdit(true);
    try {
      await apiRequest(`${API_BASE}/${editSlot._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          date: eDate.trim(),
          time: eTime.trim(),
          duration: Number(eDuration),
          isBooked: eBooked,
        }),
      });
      setEditSlot(null);
      addToast('Slot updated successfully');
      await fetchSlots();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteSlot) return;
    setDeleting(true);
    try {
      await apiRequest(`${API_BASE}/${deleteSlot._id}`, { method: 'DELETE' });
      setDeleteSlot(null);
      addToast('Slot deleted successfully');
      await fetchSlots();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  }

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthErrors({});
    setAuthModalOpen(true);
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (authMode === 'register' && !authName.trim()) errs.name = 'Name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) errs.email = 'Enter a valid email.';
    if (authMode === 'register' && authPassword.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    } else if (authMode === 'login' && !authPassword) {
      errs.password = 'Password is required.';
    }
    setAuthErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? `${AUTH_BASE}/register` : `${AUTH_BASE}/login`;
      const body =
        authMode === 'register'
          ? { name: authName.trim(), email: authEmail.trim(), password: authPassword }
          : { email: authEmail.trim(), password: authPassword };

      const data = await apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) });
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      setAuthModalOpen(false);
      setAuthName('');
      setAuthEmail('');
      setAuthPassword('');
      addToast(
        authMode === 'register'
          ? `Account created! Welcome, ${data.user.name}.`
          : `Welcome back, ${data.user.name}!`
      );
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleLogout() {
    clearSession();
    addToast('Logged out successfully');
  }

  return (
    <>
      <AnimatedBackground />

      <div className="app-shell">
        {/* Header */}
        <header className="header glass">
          <div className="brand">
            <div className="logo-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="4" width="18" height="17" rx="4" stroke="url(#grad)" strokeWidth="2" />
                <path d="M8 2V6M16 2V6M3 10H21" stroke="url(#grad)" strokeWidth="2" strokeLinecap="round" />
                <circle cx="12" cy="15" r="2.2" fill="url(#grad)" />
                <defs>
                  <linearGradient id="grad" x1="3" y1="2" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#6366f1" />
                    <stop offset="1" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div>
              <h1 className="brand-title">Slotify</h1>
              <p className="brand-tagline">Book smarter, not harder.</p>
            </div>
          </div>

          <div className="header-actions">
            {!user ? (
              <div className="auth-controls">
                <button type="button" className="btn btn-ghost" onClick={() => openAuth('login')}>
                  Login
                </button>
                <button type="button" className="btn btn-primary" onClick={() => openAuth('register')}>
                  Register
                </button>
              </div>
            ) : (
              <div className="auth-controls">
                <span className="user-pill">
                  <span className="user-dot" aria-hidden="true" />
                  <span>{user.name}</span>
                </span>
                <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn-ghost"
              disabled={loading}
              onClick={fetchSlots}
              title="Refresh slots"
            >
              <span>&#x21bb;</span>
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {/* Live Stats Bar */}
        <section className="stats-grid" aria-label="Slot statistics">
          <article className="stat-card glass">
            <span className="stat-label">Total Slots</span>
            <strong className="stat-value">{stats.total}</strong>
          </article>
          <article className="stat-card glass">
            <span className="stat-label">Available</span>
            <strong className="stat-value stat-green">{stats.available}</strong>
          </article>
          <article className="stat-card glass">
            <span className="stat-label">Booked</span>
            <strong className="stat-value stat-red">{stats.booked}</strong>
          </article>
        </section>

        {/* Auth Hint or Create Form */}
        {!user ? (
          <div className="auth-hint glass">
            <span>Login to manage slots (create, edit, book, or delete).</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openAuth('login')}>
              Login Now
            </button>
          </div>
        ) : (
          <section className="create-section glass" aria-labelledby="createHeading">
            <div className="section-head">
              <h2 id="createHeading">Create New Slot</h2>
              <p className="section-sub">Add a persistent booking slot to MongoDB.</p>
            </div>

            <form className="create-form" onSubmit={handleCreateSubmit} noValidate>
              <div className="field">
                <label htmlFor="createDate">Date</label>
                <input
                  id="createDate"
                  type="date"
                  className={cErrors.date ? 'invalid' : ''}
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                />
                <span className="field-error">{cErrors.date || ''}</span>
              </div>

              <div className="field">
                <label htmlFor="createTime">Time</label>
                <input
                  id="createTime"
                  type="time"
                  className={cErrors.time ? 'invalid' : ''}
                  value={cTime}
                  onChange={(e) => setCTime(e.target.value)}
                />
                <span className="field-error">{cErrors.time || ''}</span>
              </div>

              <div className="field">
                <label htmlFor="createDuration">Duration (min)</label>
                <input
                  id="createDuration"
                  type="number"
                  min="1"
                  step="5"
                  placeholder="30"
                  className={cErrors.duration ? 'invalid' : ''}
                  value={cDuration}
                  onChange={(e) => setCDuration(e.target.value)}
                />
                <span className="field-error">{cErrors.duration || ''}</span>
              </div>

              <div className="field field-submit">
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Adding...' : '+ Add Slot'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Filter & Sort Controls */}
        <section className="controls-bar" aria-label="Filter and sort slots">
          <div className="filter-pills" role="group" aria-label="Filter by status">
            {['all', 'available', 'booked'].map((f) => (
              <button
                key={f}
                type="button"
                className={`pill ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <div className="sort-control">
            <label htmlFor="sortSelect">Sort by date</label>
            <select
              id="sortSelect"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="asc">Oldest first</option>
              <option value="desc">Newest first</option>
            </select>
          </div>
        </section>

        {/* Slots Grid / Skeletons / Empty State */}
        <main>
          {loading ? (
            <div className="slots-grid">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="skeleton-card glass">
                  <div className="skeleton-line w-60" />
                  <div className="skeleton-line w-40" />
                  <div className="skeleton-line w-80" />
                </div>
              ))}
            </div>
          ) : visibleSlots.length === 0 ? (
            <div className="empty-state glass">
              <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <circle cx="32" cy="32" r="30" stroke="url(#emptyGrad)" strokeWidth="2" strokeDasharray="5 5" />
                <rect x="18" y="20" width="28" height="24" rx="5" stroke="url(#emptyGrad)" strokeWidth="2" />
                <path d="M24 16V22M40 16V22M18 28H46" stroke="url(#emptyGrad)" strokeWidth="2" strokeLinecap="round" />
                <defs>
                  <linearGradient id="emptyGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#6366f1" />
                    <stop offset="1" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
              </svg>
              <h3>
                {loadError
                  ? 'Could not load slots'
                  : slots.length === 0
                  ? 'No slots yet'
                  : `No ${filter} slots`}
              </h3>
              <p>
                {loadError ||
                  (slots.length === 0
                    ? 'Login and create your first booking slot to get started.'
                    : 'Try switching the filter or creating a new slot.')}
              </p>
            </div>
          ) : (
            <div className="slots-grid">
              {visibleSlots.map((slot, index) => (
                <SlotCard
                  key={slot._id}
                  slot={slot}
                  index={index}
                  isLoggedIn={Boolean(user)}
                  onToggle={handleToggle}
                  onEdit={openEdit}
                  onDelete={(s) => setDeleteSlot(s)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Edit Modal */}
      {editSlot && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setEditSlot(null)}
        >
          <div className="modal glass">
            <div className="modal-head">
              <h2>Edit Slot</h2>
              <button type="button" className="icon-close" onClick={() => setEditSlot(null)}>
                &times;
              </button>
            </div>

            <form className="modal-form" onSubmit={handleEditSubmit} noValidate>
              <div className="field">
                <label htmlFor="editDate">Date</label>
                <input
                  id="editDate"
                  type="date"
                  className={eErrors.date ? 'invalid' : ''}
                  value={eDate}
                  onChange={(e) => setEDate(e.target.value)}
                />
                <span className="field-error">{eErrors.date || ''}</span>
              </div>

              <div className="field">
                <label htmlFor="editTime">Time</label>
                <input
                  id="editTime"
                  type="time"
                  className={eErrors.time ? 'invalid' : ''}
                  value={eTime}
                  onChange={(e) => setETime(e.target.value)}
                />
                <span className="field-error">{eErrors.time || ''}</span>
              </div>

              <div className="field">
                <label htmlFor="editDuration">Duration (minutes)</label>
                <input
                  id="editDuration"
                  type="number"
                  min="1"
                  className={eErrors.duration ? 'invalid' : ''}
                  value={eDuration}
                  onChange={(e) => setEDuration(e.target.value)}
                />
                <span className="field-error">{eErrors.duration || ''}</span>
              </div>

              <div className="field checkbox-field">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={eBooked}
                    onChange={(e) => setEBooked(e.target.checked)}
                  />
                  <span>Mark as Booked</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setEditSlot(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteSlot && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setDeleteSlot(null)}
        >
          <div className="modal glass modal-sm">
            <div className="modal-head">
              <h2>Delete Slot</h2>
              <button type="button" className="icon-close" onClick={() => setDeleteSlot(null)}>
                &times;
              </button>
            </div>

            <p className="modal-body-text">
              Are you sure you want to delete the slot on{' '}
              <strong>
                {deleteSlot.date} at {deleteSlot.time}
              </strong>
              ? This action cannot be undone.
            </p>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setDeleteSlot(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting...' : 'Delete Slot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Modal (Login / Register) */}
      {authModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setAuthModalOpen(false)}
        >
          <div className="modal glass">
            <div className="modal-head">
              <h2>{authMode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
              <button
                type="button"
                className="icon-close"
                onClick={() => setAuthModalOpen(false)}
              >
                &times;
              </button>
            </div>

            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('login');
                  setAuthErrors({});
                }}
              >
                Login
              </button>
              <button
                type="button"
                className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setAuthMode('register');
                  setAuthErrors({});
                }}
              >
                Register
              </button>
            </div>

            <form className="modal-form" onSubmit={handleAuthSubmit} noValidate>
              {authMode === 'register' && (
                <div className="field">
                  <label htmlFor="authName">Name</label>
                  <input
                    id="authName"
                    type="text"
                    placeholder="Your full name"
                    className={authErrors.name ? 'invalid' : ''}
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                  />
                  <span className="field-error">{authErrors.name || ''}</span>
                </div>
              )}

              <div className="field">
                <label htmlFor="authEmail">Email</label>
                <input
                  id="authEmail"
                  type="email"
                  placeholder="you@example.com"
                  className={authErrors.email ? 'invalid' : ''}
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                />
                <span className="field-error">{authErrors.email || ''}</span>
              </div>

              <div className="field">
                <label htmlFor="authPassword">
                  {authMode === 'register' ? 'Password (min 6 characters)' : 'Password'}
                </label>
                <input
                  id="authPassword"
                  type="password"
                  placeholder={authMode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  className={authErrors.password ? 'invalid' : ''}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                />
                <span className="field-error">{authErrors.password || ''}</span>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setAuthModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={authSubmitting}>
                  {authSubmitting
                    ? authMode === 'login'
                      ? 'Logging in...'
                      : 'Creating...'
                    : authMode === 'login'
                    ? 'Login'
                    : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Container */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
