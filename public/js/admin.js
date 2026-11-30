const ADMIN_KEY_STORAGE = 'black_chicken_admin_key';

const adminState = {
  adminKey: sessionStorage.getItem(ADMIN_KEY_STORAGE) || '',
  orders: [],
  activeStatus: 'Semua'
};

const els = {
  authSection: document.getElementById('authSection'),
  dashboardSection: document.getElementById('dashboardSection'),
  adminLoginForm: document.getElementById('adminLoginForm'),
  adminPinInput: document.getElementById('adminPinInput'),
  authError: document.getElementById('authError'),
  loginSubmitBtn: document.getElementById('loginSubmitBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  refreshOrdersBtn: document.getElementById('refreshOrdersBtn'),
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

function resolveAdminError(status) {
  if (status === 401 || status === 403) {
    return '401 · AKSES DITOLAK — PIN admin tidak sesuai.';
  }
  if (status === 404) {
    return '404 · TIDAK DITEMUKAN — Endpoint admin belum tersedia.';
  }
  if (status === 408) {
    return '408 · WAKTU HABIS — Server tidak merespons tepat waktu.';
  }
  if (status >= 500) {
    return status + ' · GANGGUAN SERVER — Terjadi kendala pada server.';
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
  els.authSection.classList.add('hidden');
  els.dashboardSection.classList.remove('hidden');
  els.logoutBtn.classList.remove('hidden');
  revealAdminElements();
}

function showLogin() {
  els.dashboardSection.classList.add('hidden');
  els.logoutBtn.classList.add('hidden');
  els.authSection.classList.remove('hidden');
  els.adminPinInput.value = '';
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

      const actionsHtml =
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
            <p><span>Pemesan:</span> <strong>${escapeHtml(order.customerName)}</strong></p>
            <p><span>Meja / Alamat:</span> ${escapeHtml(order.location)}</p>
            ${noteHtml}
          </div>
          <ul class="order-items-ul">${itemsHtml}</ul>
        </div>
        <div class="order-foot">
          <span class="order-total">Total: ${formatRupiah(order.total)}</span>
          <div class="order-actions">${actionsHtml}</div>
        </div>
      </article>`;
    })
    .join('');
}

async function loadOrders(pinKey) {
  const response = await fetch('/api/orders', {
    headers: { 'x-admin-key': pinKey }
  });

  if (!response.ok) {
    const err = new Error('HTTP_ERROR');
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  adminState.orders = Array.isArray(data) ? data : [];
  renderOrders();
}

async function handleLogin(event) {
  event.preventDefault();
  clearAuthError();

  const pin = els.adminPinInput.value.trim();
  if (!pin) {
    showAuthError('PIN admin wajib diisi.');
    return;
  }

  els.loginSubmitBtn.disabled = true;
  els.loginSubmitBtn.textContent = 'Memeriksa...';

  try {
    await loadOrders(pin);
    adminState.adminKey = pin;
    sessionStorage.setItem(ADMIN_KEY_STORAGE, pin);
    showDashboard();
  } catch (error) {
    showAuthError(resolveAdminError(error.status || 503));
  } finally {
    els.loginSubmitBtn.disabled = false;
    els.loginSubmitBtn.textContent = 'Buka Dashboard';
  }
}

async function updateOrderStatus(orderId, nextStatus, triggerBtn) {
  triggerBtn.disabled = true;
  try {
    const response = await fetch('/api/orders/' + encodeURIComponent(orderId), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': adminState.adminKey
      },
      body: JSON.stringify({ status: nextStatus })
    });

    if (response.status === 401 || response.status === 403) {
      logoutAdmin();
      showAuthError(resolveAdminError(response.status));
      return;
    }

    if (!response.ok) {
      const err = new Error('HTTP_ERROR');
      err.status = response.status;
      throw err;
    }

    await loadOrders(adminState.adminKey);
    showToast('Status pesanan diubah menjadi ' + nextStatus);
  } catch (error) {
    showToast(resolveAdminError(error.status || 503));
    triggerBtn.disabled = false;
  }
}

function logoutAdmin() {
  adminState.adminKey = '';
  adminState.orders = [];
  sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  showLogin();
}

els.adminLoginForm.addEventListener('submit', handleLogin);
els.logoutBtn.addEventListener('click', logoutAdmin);

els.refreshOrdersBtn.addEventListener('click', async () => {
  els.refreshOrdersBtn.disabled = true;
  try {
    await loadOrders(adminState.adminKey);
    showToast('Daftar pesanan diperbarui');
  } catch {
    showToast('Gagal memuat ulang pesanan');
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
  const btn = event.target.closest('[data-action="status"]');
  if (!btn) return;
  updateOrderStatus(btn.dataset.id, btn.dataset.next, btn);
});

revealAdminElements();

if (adminState.adminKey) {
  loadOrders(adminState.adminKey)
    .then(() => {
      showDashboard();
    })
    .catch(() => {
      logoutAdmin();
    });
}
