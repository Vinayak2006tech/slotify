const API_BASE = '/slots';
const AUTH_BASE = '/auth';
const TOKEN_KEY = 'slotify_token';

// Application state
let allSlots = [];
let currentUser = null;
let currentFilter = 'all';
let currentSort = 'asc';
let pendingDeleteId = null;

// DOM references
const slotsGrid = document.getElementById('slotsGrid');
const emptyState = document.getElementById('emptyState');
const emptyTitle = document.getElementById('emptyTitle');
const emptyDesc = document.getElementById('emptyDesc');
const refreshBtn = document.getElementById('refreshBtn');

const statTotal = document.getElementById('statTotal');
const statAvailable = document.getElementById('statAvailable');
const statBooked = document.getElementById('statBooked');

const authGuestControls = document.getElementById('authGuestControls');
const authUserControls = document.getElementById('authUserControls');
const currentUserName = document.getElementById('currentUserName');
const openLoginBtn = document.getElementById('openLoginBtn');
const openRegisterBtn = document.getElementById('openRegisterBtn');
const logoutBtn = document.getElementById('logoutBtn');
const authHintBanner = document.getElementById('authHintBanner');
const hintLoginBtn = document.getElementById('hintLoginBtn');
const createSection = document.getElementById('createSection');

const createForm = document.getElementById('createForm');
const createDate = document.getElementById('createDate');
const createTime = document.getElementById('createTime');
const createDuration = document.getElementById('createDuration');
const createSubmitBtn = document.getElementById('createSubmitBtn');

const sortSelect = document.getElementById('sortSelect');
const filterPills = document.querySelectorAll('.pill');

const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editSlotId = document.getElementById('editSlotId');
const editDate = document.getElementById('editDate');
const editTime = document.getElementById('editTime');
const editDuration = document.getElementById('editDuration');
const editIsBooked = document.getElementById('editIsBooked');
const editSaveBtn = document.getElementById('editSaveBtn');

const deleteModal = document.getElementById('deleteModal');
const deleteSlotSummary = document.getElementById('deleteSlotSummary');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

const authModal = document.getElementById('authModal');
const authModalTitle = document.getElementById('authModalTitle');
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const loginForm = document.getElementById('loginForm');
const loginEmail = document.getElementById('loginEmail');
const loginPassword = document.getElementById('loginPassword');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const registerForm = document.getElementById('registerForm');
const registerName = document.getElementById('registerName');
const registerEmail = document.getElementById('registerEmail');
const registerPassword = document.getElementById('registerPassword');
const registerSubmitBtn = document.getElementById('registerSubmitBtn');

const toastContainer = document.getElementById('toastContainer');

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  currentUser = null;
  updateAuthUI();
}

/**
 * Show a temporary toast notification.
 */
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

/**
 * Open the Auth modal switched to either 'login' or 'register'.
 */
function openAuthModal(mode = 'login') {
  const isLogin = mode === 'login';
  authModalTitle.textContent = isLogin ? 'Welcome Back' : 'Create Account';
  tabLogin.classList.toggle('active', isLogin);
  tabRegister.classList.toggle('active', !isLogin);
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  loginForm.classList.toggle('hidden', !isLogin);
  registerForm.classList.toggle('hidden', isLogin);
  authModal.classList.remove('hidden');
}

/**
 * Sync header, create form, hint banner, and card action visibility with auth state.
 */
function updateAuthUI() {
  const isLoggedIn = Boolean(currentUser);
  authGuestControls.classList.toggle('hidden', isLoggedIn);
  authUserControls.classList.toggle('hidden', !isLoggedIn);
  createSection.classList.toggle('hidden', !isLoggedIn);
  authHintBanner.classList.toggle('hidden', isLoggedIn);

  if (isLoggedIn) {
    currentUserName.textContent = currentUser.name;
  }

  renderSlots();
}

/**
 * Wrapper around fetch that attaches Bearer token, parses JSON, and handles 401s.
 */
async function apiRequest(url, options = {}) {
  const token = getToken();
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

  if (response.status === 401 && !url.startsWith(`${AUTH_BASE}/login`) && !url.startsWith(`${AUTH_BASE}/register`)) {
    clearAuthSession();
    if (!options.silent401) {
      showToast((payload && payload.message) || 'Session expired. Please login.', 'error');
      openAuthModal('login');
    }
    throw new Error((payload && payload.message) || 'Not authorized');
  }

  if (!response.ok) {
    const errMsg = (payload && (payload.message || payload.error)) || `Request failed (${response.status})`;
    throw new Error(errMsg);
  }

  return payload;
}

/**
 * Render loading skeletons while fetching slots.
 */
function renderSkeletons(count = 6) {
  emptyState.classList.add('hidden');
  slotsGrid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card glass">
        <div class="skeleton-line w-60"></div>
        <div class="skeleton-line w-40"></div>
        <div class="skeleton-line w-80"></div>
      </div>`
    )
    .join('');
}

/**
 * Update the live stats counters.
 */
function updateStats() {
  const total = allSlots.length;
  const booked = allSlots.filter((s) => s.isBooked).length;
  const available = total - booked;

  statTotal.textContent = total;
  statAvailable.textContent = available;
  statBooked.textContent = booked;
}

function setFieldError(input, errId, msg) {
  const errEl = document.getElementById(errId);
  errEl.textContent = msg;
  input.classList.toggle('invalid', Boolean(msg));
  return !msg;
}

/**
 * Validate date, time, and duration inputs and display inline errors.
 */
function validateFields({ dateEl, timeEl, durationEl, dateErrId, timeErrId, durationErrId }) {
  const dateVal = dateEl.value.trim();
  const timeVal = timeEl.value.trim();
  const durationVal = Number(durationEl.value);

  const okDate = setFieldError(dateEl, dateErrId, /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? '' : 'Please select a valid date.');
  const okTime = setFieldError(timeEl, timeErrId, /^([01]\d|2[0-3]):[0-5]\d$/.test(timeVal) ? '' : 'Please select a valid time.');
  const okDur = setFieldError(
    durationEl,
    durationErrId,
    Number.isFinite(durationVal) && durationVal >= 1 ? '' : 'Duration must be at least 1 minute.'
  );

  return okDate && okTime && okDur;
}

/**
 * Render filtered and sorted slot cards into the grid.
 */
function renderSlots() {
  updateStats();

  let visible = [...allSlots];
  if (currentFilter === 'available') {
    visible = visible.filter((s) => !s.isBooked);
  } else if (currentFilter === 'booked') {
    visible = visible.filter((s) => s.isBooked);
  }

  visible.sort((a, b) => {
    const keyA = `${a.date} ${a.time}`;
    const keyB = `${b.date} ${b.time}`;
    return currentSort === 'asc' ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA);
  });

  if (visible.length === 0) {
    slotsGrid.innerHTML = '';
    emptyTitle.textContent = allSlots.length === 0 ? 'No slots yet' : `No ${currentFilter} slots`;
    emptyDesc.textContent =
      allSlots.length === 0
        ? 'Create your first booking slot to get started.'
        : 'Try switching the filter or creating a new slot.';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  const isLoggedIn = Boolean(currentUser);

  slotsGrid.innerHTML = visible
    .map((slot) => {
      const statusClass = slot.isBooked ? 'badge-booked' : 'badge-available';
      const statusText = slot.isBooked ? 'Booked' : 'Available';
      const toggleText = slot.isBooked ? 'Mark Available' : 'Mark Booked';

      const actionsHtml = isLoggedIn
        ? `
          <div class="slot-actions">
            <button type="button" class="btn btn-ghost btn-sm btn-toggle" data-action="toggle" data-id="${slot._id}">
              ${toggleText}
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${slot._id}">
              Edit
            </button>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${slot._id}">
              Delete
            </button>
          </div>`
        : '';

      return `
        <article class="slot-card glass" data-id="${slot._id}">
          <div class="slot-top">
            <div>
              <div class="slot-date">${escapeHtml(slot.date)}</div>
              <div class="slot-time">${escapeHtml(slot.time)}</div>
            </div>
            <span class="badge ${statusClass}">${statusText}</span>
          </div>

          <div class="slot-meta">
            <span>Duration: <strong>${slot.duration} min</strong></span>
          </div>

          ${actionsHtml}
        </article>
      `;
    })
    .join('');

  attachCardTiltEffects();
}

/**
 * Add subtle 3D tilt-on-hover effect to slot cards.
 */
function attachCardTiltEffects() {
  const cards = slotsGrid.querySelectorAll('.slot-card');
  cards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateX = (-y * 7).toFixed(2);
      const rotateY = (x * 7).toFixed(2);
      card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = 'rotateX(0deg) rotateY(0deg) translateY(0)';
    });
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Restore user session on page load via GET /auth/me if a token is stored.
 */
async function restoreSession() {
  const token = getToken();
  if (!token) {
    currentUser = null;
    updateAuthUI();
    return;
  }

  try {
    const data = await apiRequest(`${AUTH_BASE}/me`, { silent401: true });
    currentUser = data.user;
  } catch {
    clearAuthSession();
  }
  updateAuthUI();
}

/**
 * Fetch all slots from GET /slots.
 */
async function loadSlots() {
  refreshBtn.disabled = true;
  renderSkeletons();
  try {
    allSlots = await apiRequest(API_BASE);
    renderSlots();
  } catch (err) {
    slotsGrid.innerHTML = '';
    emptyState.classList.remove('hidden');
    emptyTitle.textContent = 'Could not load slots';
    emptyDesc.textContent = err.message;
    showToast(err.message, 'error');
  } finally {
    refreshBtn.disabled = false;
  }
}

/**
 * Handle Login form submission.
 */
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const emailVal = loginEmail.value.trim();
  const passVal = loginPassword.value;

  const okEmail = setFieldError(loginEmail, 'loginEmailError', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) ? '' : 'Enter a valid email.');
  const okPass = setFieldError(loginPassword, 'loginPasswordError', passVal ? '' : 'Password is required.');
  if (!okEmail || !okPass) return;

  loginSubmitBtn.disabled = true;
  loginSubmitBtn.textContent = 'Logging in...';

  try {
    const data = await apiRequest(`${AUTH_BASE}/login`, {
      method: 'POST',
      body: JSON.stringify({ email: emailVal, password: passVal }),
    });
    setToken(data.token);
    currentUser = data.user;
    loginForm.reset();
    authModal.classList.add('hidden');
    updateAuthUI();
    showToast(`Welcome back, ${data.user.name}!`);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = 'Login';
  }
});

/**
 * Handle Register form submission.
 */
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nameVal = registerName.value.trim();
  const emailVal = registerEmail.value.trim();
  const passVal = registerPassword.value;

  const okName = setFieldError(registerName, 'registerNameError', nameVal ? '' : 'Name is required.');
  const okEmail = setFieldError(registerEmail, 'registerEmailError', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal) ? '' : 'Enter a valid email.');
  const okPass = setFieldError(registerPassword, 'registerPasswordError', passVal.length >= 6 ? '' : 'Password must be at least 6 characters.');
  if (!okName || !okEmail || !okPass) return;

  registerSubmitBtn.disabled = true;
  registerSubmitBtn.textContent = 'Creating...';

  try {
    const data = await apiRequest(`${AUTH_BASE}/register`, {
      method: 'POST',
      body: JSON.stringify({ name: nameVal, email: emailVal, password: passVal }),
    });
    setToken(data.token);
    currentUser = data.user;
    registerForm.reset();
    authModal.classList.add('hidden');
    updateAuthUI();
    showToast(`Account created! Welcome, ${data.user.name}.`);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = 'Create Account';
  }
});

/**
 * Create a new slot via POST /slots (protected).
 */
createForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const isValid = validateFields({
    dateEl: createDate,
    timeEl: createTime,
    durationEl: createDuration,
    dateErrId: 'createDateError',
    timeErrId: 'createTimeError',
    durationErrId: 'createDurationError',
  });
  if (!isValid) return;

  createSubmitBtn.disabled = true;
  createSubmitBtn.textContent = 'Adding...';

  try {
    await apiRequest(API_BASE, {
      method: 'POST',
      body: JSON.stringify({
        date: createDate.value.trim(),
        time: createTime.value.trim(),
        duration: Number(createDuration.value),
      }),
    });

    createForm.reset();
    showToast('Slot created successfully');
    await loadSlots();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    createSubmitBtn.disabled = false;
    createSubmitBtn.textContent = '+ Add Slot';
  }
});

/**
 * Handle card action buttons (Toggle, Edit, Delete) via event delegation.
 */
slotsGrid.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  const slot = allSlots.find((item) => item._id === id);
  if (!slot) return;

  if (action === 'toggle') {
    btn.disabled = true;
    try {
      await apiRequest(`${API_BASE}/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isBooked: !slot.isBooked }),
      });
      showToast(`Slot marked as ${!slot.isBooked ? 'Booked' : 'Available'}`);
      await loadSlots();
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
    }
  } else if (action === 'edit') {
    editSlotId.value = slot._id;
    editDate.value = slot.date;
    editTime.value = slot.time;
    editDuration.value = slot.duration;
    editIsBooked.checked = Boolean(slot.isBooked);
    document.getElementById('editDateError').textContent = '';
    document.getElementById('editTimeError').textContent = '';
    document.getElementById('editDurationError').textContent = '';
    editModal.classList.remove('hidden');
  } else if (action === 'delete') {
    pendingDeleteId = slot._id;
    deleteSlotSummary.textContent = `${slot.date} at ${slot.time}`;
    deleteModal.classList.remove('hidden');
  }
});

/**
 * Save edited slot via PUT /slots/:id (protected).
 */
editForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const isValid = validateFields({
    dateEl: editDate,
    timeEl: editTime,
    durationEl: editDuration,
    dateErrId: 'editDateError',
    timeErrId: 'editTimeError',
    durationErrId: 'editDurationError',
  });
  if (!isValid) return;

  const id = editSlotId.value;
  editSaveBtn.disabled = true;
  editSaveBtn.textContent = 'Saving...';

  try {
    await apiRequest(`${API_BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        date: editDate.value.trim(),
        time: editTime.value.trim(),
        duration: Number(editDuration.value),
        isBooked: editIsBooked.checked,
      }),
    });

    editModal.classList.add('hidden');
    showToast('Slot updated successfully');
    await loadSlots();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    editSaveBtn.disabled = false;
    editSaveBtn.textContent = 'Save Changes';
  }
});

/**
 * Confirm and execute DELETE /slots/:id (protected).
 */
confirmDeleteBtn.addEventListener('click', async () => {
  if (!pendingDeleteId) return;

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = 'Deleting...';

  try {
    await apiRequest(`${API_BASE}/${pendingDeleteId}`, { method: 'DELETE' });
    deleteModal.classList.add('hidden');
    pendingDeleteId = null;
    showToast('Slot deleted successfully');
    await loadSlots();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = 'Delete Slot';
  }
});

// Auth UI listeners
openLoginBtn.addEventListener('click', () => openAuthModal('login'));
openRegisterBtn.addEventListener('click', () => openAuthModal('register'));
hintLoginBtn.addEventListener('click', () => openAuthModal('login'));
tabLogin.addEventListener('click', () => openAuthModal('login'));
tabRegister.addEventListener('click', () => openAuthModal('register'));

logoutBtn.addEventListener('click', () => {
  clearAuthSession();
  showToast('Logged out successfully');
});

// Modal close handlers
document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const modalId = btn.getAttribute('data-close-modal');
    document.getElementById(modalId).classList.add('hidden');
  });
});

[editModal, deleteModal, authModal].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      backdrop.classList.add('hidden');
    }
  });
});

// Filter & Sort listeners
filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    filterPills.forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    currentFilter = pill.dataset.filter;
    renderSlots();
  });
});

sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  renderSlots();
});

refreshBtn.addEventListener('click', loadSlots);

// Initial load: restore session and fetch slots
(async function init() {
  await restoreSession();
  await loadSlots();
})();
