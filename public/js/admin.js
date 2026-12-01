const ADMIN_TOKEN_STORAGE = 'black_chicken_admin_token';

const adminState = {
  token: sessionStorage.getItem(ADMIN_TOKEN_STORAGE) || '',
  orders: [],
  menus: [],
  activeStatus: 'Semua',
  activePanel: 'orders',
  discountQuery: '',
  discountCategory: 'Semua'
};

const els = {
  authSection: document.getElementById('authSection'),
  dashboardSection: document.getElementById('dashboardSection'),
  adminLoginForm: document.getElementById('adminLoginForm'),
  adminUserInput: document.getElementById('adminUserInput'),
  adminUserError: document.getElementById('adminUserError'),
  adminPassInput: document.getElementById('adminPassInput'),
  adminPassError: document.getElementById('adminPassError'),
  togglePassBtn: document.getElementById('togglePassBtn'),
  authError: document.getElementById('authError'),
  loginSubmitBtn: document.getElementById('loginSubmitBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  refreshOrdersBtn: document.getElementById('refreshOrdersBtn'),
  adminPanelTabs: document.getElementById('adminPanelTabs'),
  ordersPanel: document.getElementById('ordersPanel'),
  discountsPanel: document.getElementById('discountsPanel'),
  discountSearch: document.getElementById('discountSearch'),
  discountCategoryWrap: document.getElementById('discountCategoryWrap'),
  discountCategoryBtn: document.getElementById('discountCategoryBtn'),
  discountCategoryLabel: document.getElementById('discountCategoryLabel'),
  discountCategoryMenu: document.getElementById('discountCategoryMenu'),
  discountSummary: document.getElementById('discountSummary'),
  discountList: document.getElementById('discountList'),
  statusFilters: document.getElementById('statusFilters'),
  adminNotice: document.getElementById('adminNotice'),
  ordersList: document.getElementById('ordersList'),
  statTotal: document.getElementById('statTotal'),
  statPending: document.getElementById('statPending'),
  statProcessing: document.getElementById('statProcessing'),
  statCompleted: document.getElementById('statCompleted'),
  toast: document.getElementById('toast')
};

let toastTimer = null;

function formatRupiah(amount) {
  return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 2400);
}

function showAuthError(message) {
  els.authError.textContent = message;
  els.authError.classList.remove('hidden');
}

function clearAuthError() {
  els.authError.textContent = '';
  els.authError.classList.add('hidden');
}

function setAdminFieldError(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) return;
  if (message) {
    inputEl.classList.add('is-invalid');
    inputEl.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  } else {
    inputEl.classList.remove('is-invalid');
    inputEl.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }
}

function validateAdminUser(isLive = false) {
  const value = els.adminUserInput.value.trim();
  if (!value) {
    setAdminFieldError(els.adminUserInput, els.adminUserError, isLive ? '' : 'Username admin wajib diisi.');
    return false;
  }
  if (/\s/.test(value)) {
    setAdminFieldError(els.adminUserInput, els.adminUserError, 'Username tidak boleh mengandung spasi.');
    return false;
  }
  setAdminFieldError(els.adminUserInput, els.adminUserError, '');
  return true;
}

function validateAdminPass(isLive = false) {
  const value = els.adminPassInput.value;
  if (!value) {
    setAdminFieldError(els.adminPassInput, els.adminPassError, isLive ? '' : 'Password admin wajib diisi.');
    return false;
  }
  setAdminFieldError(els.adminPassInput, els.adminPassError, '');
  return true;
}

function resolveAdminError(status, serverMessage) {
  if (status === 400) {
    return '400 · DATA TIDAK VALID — ' + (serverMessage || 'Periksa kembali input Anda.');
  }
  if (status === 401 || status === 403) {
    return '401 · AKSES DITOLAK — ' + (serverMessage || 'Username atau password tidak sesuai.');
  }
  if (status === 404) {
    return '404 · TIDAK DITEMUKAN — Endpoint admin belum tersedia.';
  }
  if (status === 408) {
    return '408 · WAKTU HABIS — Server tidak merespons tepat waktu.';
  }
  if (status === 429) {
    return '429 · TERLALU BANYAK PERCOBAAN — ' + (serverMessage || 'Coba lagi beberapa menit lagi.');
  }
  if (status >= 500) {
    return status + ' · GANGGUAN SERVER — ' + (serverMessage || 'Terjadi kendala pada server.');
  }
  return '503 · LAYANAN BELUM TERHUBUNG — Server belum aktif atau koneksi terputus.';
}

function revealAdminElements() {
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    const delay = Number(el.dataset.delay || 0);
    if (delay > 0) {
      el.style.transitionDelay = delay + 'ms';
      setTimeout(() => {
        el.style.transitionDelay = '';
      }, delay + 700);
    }
    requestAnimationFrame(() => {
      el.classList.add('is-visible');
    });
  });
}

function showDashboard() {
  document.body.classList.remove('is-auth-view');
  els.authSection.classList.add('hidden');
  els.dashboardSection.classList.remove('hidden');
  els.logoutBtn.classList.remove('hidden');
  revealAdminElements();
}

function syncPasswordToggleIcon(isVisible) {
  if (!els.togglePassBtn) return;
  const eyeIcon = els.togglePassBtn.querySelector('.icon-eye');
  const eyeOffIcon = els.togglePassBtn.querySelector('.icon-eye-off');
  if (eyeIcon) eyeIcon.classList.toggle('hidden', isVisible);
  if (eyeOffIcon) eyeOffIcon.classList.toggle('hidden', !isVisible);
  els.togglePassBtn.setAttribute('aria-pressed', String(isVisible));
}

function showLogin() {
  document.body.classList.add('is-auth-view');
  els.dashboardSection.classList.add('hidden');
  els.logoutBtn.classList.add('hidden');
  els.authSection.classList.remove('hidden');
  els.adminPassInput.value = '';
  els.adminPassInput.type = 'password';
  syncPasswordToggleIcon(false);
  revealAdminElements();
}

function renderStats() {
  const total = adminState.orders.length;
  const pending = adminState.orders.filter((o) => o.status === 'Menunggu').length;
  const processing = adminState.orders.filter((o) => o.status === 'Diproses').length;
  const completed = adminState.orders.filter((o) => o.status === 'Selesai').length;

  els.statTotal.textContent = String(total);
  els.statPending.textContent = String(pending);
  els.statProcessing.textContent = String(processing);
  els.statCompleted.textContent = String(completed);
}

function getStatusClass(status) {
  if (status === 'Diproses') return 'status-diproses';
  if (status === 'Selesai') return 'status-selesai';
  return 'status-menunggu';
}

function renderOrders() {
  renderStats();

  const filtered =
    adminState.activeStatus === 'Semua'
      ? adminState.orders
      : adminState.orders.filter((o) => o.status === adminState.activeStatus);

  if (filtered.length === 0) {
    els.ordersList.innerHTML = '<div class="empty-state">Belum ada pesanan pada status ini.</div>';
    return;
  }

  els.ordersList.innerHTML = filtered
    .map((order) => {
      const itemsHtml = (order.items || [])
        .map(
          (item) => `<li>
            <span>${escapeHtml(item.name)} &times; ${item.qty}</span>
            <strong>${formatRupiah(item.price * item.qty)}</strong>
          </li>`
        )
        .join('');

      const noteHtml = order.note
        ? `<p><span>Catatan:</span> ${escapeHtml(order.note)}</p>`
        : '';

      const shipLabel = order.shippingLabel || 'Standar';
      const shipFee = Number(order.shippingFee || 0);
      const subtotal = Number(order.subtotal || order.total - shipFee);
      const payment = order.paymentMethod || 'Tunai (COD)';
      const cutleryText = order.cutlery ? 'Minta alat makan' : 'Tanpa alat makan';

      const statusActionHtml =
        order.status === 'Menunggu'
          ? `<button type="button" class="btn btn-primary btn-sm" data-action="status" data-id="${escapeHtml(order.id)}" data-next="Diproses">Proses Pesanan</button>`
          : order.status === 'Diproses'
            ? `<button type="button" class="btn btn-primary btn-sm" data-action="status" data-id="${escapeHtml(order.id)}" data-next="Selesai">Tandai Selesai</button>`
            : '';

      return `<article class="order-card">
        <div class="order-top">
          <div>
            <span class="order-id">${escapeHtml(order.id)}</span>
            <span class="order-time">${formatTime(order.createdAt)}</span>
          </div>
          <span class="status-badge ${getStatusClass(order.status)}">${escapeHtml(order.status || 'Menunggu')}</span>
        </div>
        <div class="order-body">
          <div class="order-customer">
            <p><span>Penerima:</span> <strong>${escapeHtml(order.customerName)}</strong></p>
            <p><span>Alamat:</span> ${escapeHtml(order.location)}</p>
            ${noteHtml}
            <div class="order-meta-pills">
              <span class="order-pill">${escapeHtml(shipLabel)}</span>
              <span class="order-pill">${escapeHtml(payment)}</span>
              <span class="order-pill">${cutleryText}</span>
            </div>
          </div>
          <div class="order-items-box">
            <ul class="order-items-ul">${itemsHtml}</ul>
            <div class="order-cost-lines">
              <span>Subtotal ${formatRupiah(subtotal)}</span>
              <span>Ongkir ${formatRupiah(shipFee)}</span>
            </div>
          </div>
        </div>
        <div class="order-foot">
          <span class="order-total">Total: ${formatRupiah(order.total)}</span>
          <div class="order-actions">
            ${statusActionHtml}
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="${escapeHtml(order.id)}">Hapus</button>
          </div>
        </div>
      </article>`;
    })
    .join('');
}

function closeCategoryDropdown() {
  if (!els.discountCategoryWrap) return;
  els.discountCategoryWrap.classList.remove('is-open');
  els.discountCategoryBtn.setAttribute('aria-expanded', 'false');
}

function populateDiscountCategories() {
  const counts = new Map();
  let promoCount = 0;
  adminState.menus.forEach((m) => {
    if (Number(m.discount) > 0) promoCount += 1;
    if (m.category) {
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
  });

  const options = [
    { value: 'Semua', label: 'Semua Kategori', count: adminState.menus.length },
    { value: 'Promo', label: 'Sedang Promo', count: promoCount },
    ...Array.from(counts.entries()).map(([cat, count]) => ({ value: cat, label: cat, count }))
  ];

  const activeOpt = options.find((opt) => opt.value === adminState.discountCategory) || options[0];
  adminState.discountCategory = activeOpt.value;
  els.discountCategoryLabel.textContent = activeOpt.label;

  els.discountCategoryMenu.innerHTML = options
    .map(
      (opt) => `<button type="button" class="custom-select-option${opt.value === adminState.discountCategory ? ' is-active' : ''}" role="option" aria-selected="${String(opt.value === adminState.discountCategory)}" data-value="${escapeHtml(opt.value)}" data-label="${escapeHtml(opt.label)}">
        <span>${escapeHtml(opt.label)}</span>
        <span class="custom-select-count">${opt.count}</span>
      </button>`
    )
    .join('');
}

function renderDiscounts() {
  const promoCount = adminState.menus.filter((m) => Number(m.discount) > 0).length;
  const query = adminState.discountQuery.trim().toLowerCase();

  const filtered = adminState.menus.filter((menu) => {
    const matchQuery = !query || menu.name.toLowerCase().includes(query);
    if (!matchQuery) return false;
    if (adminState.discountCategory === 'Semua') return true;
    if (adminState.discountCategory === 'Promo') return Number(menu.discount) > 0;
    return menu.category === adminState.discountCategory;
  });

  els.discountSummary.textContent =
    filtered.length + ' dari ' + adminState.menus.length + ' menu · ' + promoCount + ' promo aktif';

  if (filtered.length === 0) {
    els.discountList.innerHTML = '<div class="empty-state">Tidak ada menu yang cocok dengan filter.</div>';
    return;
  }

  els.discountList.innerHTML = filtered
    .map((menu) => {
      const discount = Number(menu.discount) || 0;
      const finalPrice = Math.max(0, menu.price - discount);
      const promoBadge =
        discount > 0 ? `<span class="discount-active-tag">Promo</span>` : '';

      return `<article class="discount-card" data-menu-id="${escapeHtml(menu.id)}">
        <div class="discount-meta">
          <img src="${escapeHtml(menu.image)}" alt="${escapeHtml(menu.name)}" class="discount-thumb" />
          <div>
            <h3>${escapeHtml(menu.name)} ${promoBadge}</h3>
            <span>${escapeHtml(menu.category)} &middot; Normal ${formatRupiah(menu.price)}</span>
          </div>
        </div>
        <div class="discount-pricing">
          <span>Harga Akhir</span>
          <strong data-final-price>${formatRupiah(finalPrice)}</strong>
        </div>
        <div class="discount-input-wrap">
          <label for="disc-${escapeHtml(menu.id)}">Diskon (Rp)</label>
          <input type="number" id="disc-${escapeHtml(menu.id)}" class="discount-input" min="0" max="${menu.price - 1000}" step="1000" value="${discount}" data-price="${menu.price}" />
        </div>
        <div class="discount-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="save-discount">Simpan</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="clear-discount">Reset</button>
        </div>
      </article>`;
    })
    .join('');
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      const timeoutError = new Error('Waktu koneksi habis.');
      timeoutError.status = 408;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function loadOrders(token) {
  const response = await fetchWithTimeout('/api/orders', {
    headers: { Authorization: 'Bearer ' + token }
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    const err = new Error(errData.message || '');
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  adminState.orders = Array.isArray(data) ? data : [];
  renderOrders();
}

async function loadMenus() {
  const response = await fetchWithTimeout('/api/menus');
  if (!response.ok) return;
  const data = await response.json();
  adminState.menus = Array.isArray(data) ? data : [];
  populateDiscountCategories();
  renderDiscounts();
}

async function saveMenuDiscount(menuId, discountValue, triggerBtn) {
  triggerBtn.disabled = true;
  try {
    const response = await fetchWithTimeout('/api/menus/' + encodeURIComponent(menuId), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + adminState.token
      },
      body: JSON.stringify({ discount: discountValue })
    });

    if (response.status === 401 || response.status === 403) {
      await logoutAdmin();
      showAuthError(resolveAdminError(response.status, 'Sesi berakhir. Silakan login kembali.'));
      return;
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const err = new Error(errData.message || '');
      err.status = response.status;
      throw err;
    }

    await loadMenus();
    showToast(discountValue > 0 ? 'Diskon diperbarui' : 'Diskon dihapus');
  } catch (error) {
    showToast(resolveAdminError(error.status || 503, error.message));
  } finally {
    triggerBtn.disabled = false;
  }
}

async function handleLogin(event) {
  event.preventDefault();
  clearAuthError();

  const isUserValid = validateAdminUser(false);
  const isPassValid = validateAdminPass(false);

  if (!isUserValid) {
    els.adminUserInput.focus();
    return;
  }

  if (!isPassValid) {
    els.adminPassInput.focus();
    return;
  }

  const username = els.adminUserInput.value.trim();
  const password = els.adminPassInput.value;

  els.loginSubmitBtn.disabled = true;
  els.loginSubmitBtn.textContent = 'Memeriksa...';

  try {
    const response = await fetchWithTimeout('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const err = new Error(errData.message || '');
      err.status = response.status;
      throw err;
    }

    const session = await response.json();
    adminState.token = session.token;
    sessionStorage.setItem(ADMIN_TOKEN_STORAGE, session.token);
    await Promise.all([loadOrders(session.token), loadMenus()]);
    showDashboard();
  } catch (error) {
    showAuthError(resolveAdminError(error.status || 503, error.message));
  } finally {
    els.loginSubmitBtn.disabled = false;
    els.loginSubmitBtn.textContent = 'Buka Dashboard';
  }
}

async function updateOrderStatus(orderId, nextStatus, triggerBtn) {
  triggerBtn.disabled = true;
  try {
    const response = await fetchWithTimeout('/api/orders/' + encodeURIComponent(orderId), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + adminState.token
      },
      body: JSON.stringify({ status: nextStatus })
    });

    if (response.status === 401 || response.status === 403) {
      await logoutAdmin();
      showAuthError(resolveAdminError(response.status, 'Sesi berakhir. Silakan login kembali.'));
      return;
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const err = new Error(errData.message || '');
      err.status = response.status;
      throw err;
    }

    await loadOrders(adminState.token);
    showToast('Status pesanan diubah menjadi ' + nextStatus);
  } catch (error) {
    showToast(resolveAdminError(error.status || 503, error.message));
    triggerBtn.disabled = false;
  }
}

async function deleteOrder(orderId, triggerBtn) {
  if (triggerBtn.dataset.confirm !== 'yes') {
    triggerBtn.dataset.confirm = 'yes';
    triggerBtn.textContent = 'Yakin Hapus?';
    setTimeout(() => {
      if (triggerBtn.isConnected && triggerBtn.dataset.confirm === 'yes') {
        triggerBtn.dataset.confirm = '';
        triggerBtn.textContent = 'Hapus';
      }
    }, 3500);
    return;
  }

  triggerBtn.disabled = true;
  try {
    const response = await fetchWithTimeout('/api/orders/' + encodeURIComponent(orderId), {
      method: 'DELETE',
      headers: {
        Authorization: 'Bearer ' + adminState.token
      }
    });

    if (response.status === 401 || response.status === 403) {
      await logoutAdmin();
      showAuthError(resolveAdminError(response.status, 'Sesi berakhir. Silakan login kembali.'));
      return;
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const err = new Error(errData.message || '');
      err.status = response.status;
      throw err;
    }

    await loadOrders(adminState.token);
    showToast('Pesanan ' + orderId + ' dihapus');
  } catch (error) {
    showToast(resolveAdminError(error.status || 503, error.message));
    triggerBtn.disabled = false;
  }
}

async function logoutAdmin() {
  const token = adminState.token;
  adminState.token = '';
  adminState.orders = [];
  sessionStorage.removeItem(ADMIN_TOKEN_STORAGE);
  showLogin();

  if (token) {
    fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token }
    }).catch(() => {});
  }
}

if (els.togglePassBtn) {
  els.togglePassBtn.addEventListener('click', () => {
    const showPlain = els.adminPassInput.type === 'password';
    els.adminPassInput.type = showPlain ? 'text' : 'password';
    syncPasswordToggleIcon(showPlain);
  });
}

els.adminUserInput.addEventListener('input', () => {
  clearAuthError();
  validateAdminUser(true);
});

els.adminPassInput.addEventListener('input', () => {
  clearAuthError();
  validateAdminPass(true);
});

els.adminLoginForm.addEventListener('submit', handleLogin);
els.logoutBtn.addEventListener('click', logoutAdmin);

els.adminPanelTabs.addEventListener('click', (event) => {
  const btn = event.target.closest('.filter-btn');
  if (!btn) return;
  const panel = btn.dataset.panel;
  adminState.activePanel = panel;

  els.adminPanelTabs.querySelectorAll('.filter-btn').forEach((tab) => {
    const isActive = tab === btn;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  els.ordersPanel.classList.toggle('hidden', panel !== 'orders');
  els.discountsPanel.classList.toggle('hidden', panel !== 'discounts');
});

els.refreshOrdersBtn.addEventListener('click', async () => {
  els.refreshOrdersBtn.disabled = true;
  try {
    await Promise.all([loadOrders(adminState.token), loadMenus()]);
    showToast('Data diperbarui');
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      await logoutAdmin();
      showAuthError(resolveAdminError(error.status, error.message));
    } else {
      showToast(resolveAdminError(error.status || 503, error.message));
    }
  } finally {
    els.refreshOrdersBtn.disabled = false;
  }
});

els.statusFilters.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-btn');
  if (!button) return;

  adminState.activeStatus = button.dataset.status;
  els.statusFilters.querySelectorAll('.filter-btn').forEach((btn) => {
    const isActive = btn === button;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  renderOrders();
});

els.ordersList.addEventListener('click', (event) => {
  const statusBtn = event.target.closest('[data-action="status"]');
  if (statusBtn) {
    updateOrderStatus(statusBtn.dataset.id, statusBtn.dataset.next, statusBtn);
    return;
  }

  const deleteBtn = event.target.closest('[data-action="delete"]');
  if (deleteBtn) {
    deleteOrder(deleteBtn.dataset.id, deleteBtn);
  }
});

els.discountSearch.addEventListener('input', () => {
  adminState.discountQuery = els.discountSearch.value;
  renderDiscounts();
});

els.discountCategoryBtn.addEventListener('click', () => {
  const willOpen = !els.discountCategoryWrap.classList.contains('is-open');
  els.discountCategoryWrap.classList.toggle('is-open', willOpen);
  els.discountCategoryBtn.setAttribute('aria-expanded', String(willOpen));
});

els.discountCategoryMenu.addEventListener('click', (event) => {
  const option = event.target.closest('.custom-select-option');
  if (!option) return;
  adminState.discountCategory = option.dataset.value;
  populateDiscountCategories();
  renderDiscounts();
  closeCategoryDropdown();
});

document.addEventListener('click', (event) => {
  if (!els.discountCategoryWrap.contains(event.target)) {
    closeCategoryDropdown();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeCategoryDropdown();
  }
});

els.discountList.addEventListener('input', (event) => {
  const input = event.target.closest('.discount-input');
  if (!input) return;
  const card = input.closest('.discount-card');
  const price = Number(input.dataset.price) || 0;
  const val = Math.max(0, Math.min(Number(input.value) || 0, price));
  const finalEl = card.querySelector('[data-final-price]');
  if (finalEl) {
    finalEl.textContent = formatRupiah(price - val);
  }
});

els.discountList.addEventListener('click', (event) => {
  const saveBtn = event.target.closest('[data-action="save-discount"]');
  if (saveBtn) {
    const card = saveBtn.closest('.discount-card');
    const input = card.querySelector('.discount-input');
    saveMenuDiscount(card.dataset.menuId, Math.round(Number(input.value) || 0), saveBtn);
    return;
  }

  const clearBtn = event.target.closest('[data-action="clear-discount"]');
  if (clearBtn) {
    const card = clearBtn.closest('.discount-card');
    saveMenuDiscount(card.dataset.menuId, 0, clearBtn);
  }
});

revealAdminElements();

if (adminState.token) {
  Promise.all([loadOrders(adminState.token), loadMenus()])
    .then(() => {
      showDashboard();
    })
    .catch(() => {
      logoutAdmin();
    });
}
