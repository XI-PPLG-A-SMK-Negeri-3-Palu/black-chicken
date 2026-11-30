const USE_PREVIEW_FALLBACK = true;

const DEFAULT_MENUS = [
  {
    id: 'bc-01',
    name: 'Black Pepper Crispy Chicken',
    category: 'Makanan',
    price: 32000,
    description: 'Ayam goreng renyah berbalut saus lada hitam khas dapur kami, disajikan dengan nasi hangat.',
    image: 'images/black-pepper.jpg'
  },
  {
    id: 'bc-02',
    name: 'Charcoal Smoked Chicken',
    category: 'Makanan',
    price: 38000,
    description: 'Ayam panggang asap bumbu rempah gelap dengan tekstur lembut dan aroma panggangan khas.',
    image: 'images/smoked-chicken.jpg'
  },
  {
    id: 'bc-03',
    name: 'Spicy Honey Glaze Wings',
    category: 'Makanan',
    price: 29000,
    description: 'Enam potong sayap ayam renyah berlapis saus madu pedas manis dan taburan wijen panggang.',
    image: 'images/honey-wings.jpg'
  },
  {
    id: 'bc-04',
    name: 'Crispy Chicken Rice Bowl',
    category: 'Makanan',
    price: 27000,
    description: 'Potongan ayam krispi di atas nasi pulen dengan telur setengah matang dan daun bawang segar.',
    image: 'images/rice-bowl.jpg'
  },
  {
    id: 'bc-05',
    name: 'Iced Lemon Black Tea',
    category: 'Minuman',
    price: 12000,
    description: 'Teh hitam seduh dingin dengan perasan jeruk lemon segar untuk menyeimbangkan rasa gurih.',
    image: 'images/lemon-tea.jpg'
  },
  {
    id: 'bc-06',
    name: 'Cold Brew Coffee Milk',
    category: 'Minuman',
    price: 18000,
    description: 'Kopi seduh dingin dipadukan susu segar dan sentuhan gula aren alami.',
    image: 'images/cold-brew.jpg'
  }
];

const CART_STORAGE_KEY = 'black_chicken_cart';

const state = {
  menus: [],
  activeCategory: 'Semua',
  cart: loadCart(),
  isOfflinePreview: false
};

const elements = {
  menuGrid: document.getElementById('menuGrid'),
  menuNotice: document.getElementById('menuNotice'),
  categoryFilters: document.getElementById('categoryFilters'),
  cartCount: document.getElementById('cartCount'),
  cartSubtitle: document.getElementById('cartSubtitle'),
  cartItems: document.getElementById('cartItems'),
  cartTotal: document.getElementById('cartTotal'),
  cartDrawer: document.getElementById('cartDrawer'),
  cartBackdrop: document.getElementById('cartBackdrop'),
  openCartBtn: document.getElementById('openCartBtn'),
  closeCartBtn: document.getElementById('closeCartBtn'),
  checkoutForm: document.getElementById('checkoutForm'),
  customerName: document.getElementById('customerName'),
  customerLocation: document.getElementById('customerLocation'),
  customerNote: document.getElementById('customerNote'),
  checkoutError: document.getElementById('checkoutError'),
  submitOrderBtn: document.getElementById('submitOrderBtn'),
  receiptModal: document.getElementById('receiptModal'),
  receiptOrderId: document.getElementById('receiptOrderId'),
  receiptDetails: document.getElementById('receiptDetails'),
  closeReceiptBtn: document.getElementById('closeReceiptBtn'),
  mobileCartBar: document.getElementById('mobileCartBar'),
  mobileCartCount: document.getElementById('mobileCartCount'),
  mobileCartTotal: document.getElementById('mobileCartTotal'),
  toast: document.getElementById('toast')
};

let toastTimer = null;

const revealObserver =
  typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const delay = Number(entry.target.dataset.delay || 0);
            if (delay > 0) {
              entry.target.style.transitionDelay = delay + 'ms';
              setTimeout(() => {
                entry.target.style.transitionDelay = '';
              }, delay + 700);
            }
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
      )
    : null;

function observeRevealElements(root = document) {
  const targets = root.querySelectorAll('[data-reveal]:not(.is-visible)');
  if (!revealObserver) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  targets.forEach((el) => revealObserver.observe(el));
}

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

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
  } catch {
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    elements.toast.classList.add('hidden');
  }, 2400);
}

function getCartQty(menuId) {
  const found = state.cart.find((item) => item.id === menuId);
  return found ? found.qty : 0;
}

function getCartTotals() {
  return state.cart.reduce(
    (acc, item) => {
      acc.count += item.qty;
      acc.total += item.price * item.qty;
      return acc;
    },
    { count: 0, total: 0 }
  );
}

function addToCart(menuId) {
  const menu = state.menus.find((item) => item.id === menuId);
  if (!menu) return;

  const existing = state.cart.find((item) => item.id === menuId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      id: menu.id,
      name: menu.name,
      price: menu.price,
      qty: 1
    });
  }

  saveCart();
  renderMenus();
  renderCart();
  showToast(menu.name + ' ditambahkan');
}

function updateCartQty(menuId, delta) {
  const index = state.cart.findIndex((item) => item.id === menuId);
  if (index === -1) return;

  state.cart[index].qty += delta;
  if (state.cart[index].qty <= 0) {
    state.cart.splice(index, 1);
  }

  saveCart();
  renderMenus();
  renderCart();
}

function removeFromCart(menuId) {
  state.cart = state.cart.filter((item) => item.id !== menuId);
  saveCart();
  renderMenus();
  renderCart();
}

function renderMenus() {
  const filtered =
    state.activeCategory === 'Semua'
      ? state.menus
      : state.menus.filter((item) => item.category === state.activeCategory);

  if (filtered.length === 0) {
    elements.menuGrid.innerHTML = '<div class="empty-state">Belum ada menu pada kategori ini.</div>';
    return;
  }

  elements.menuGrid.innerHTML = filtered
    .map((item, index) => {
      const qty = getCartQty(item.id);
      const actionHtml =
        qty > 0
          ? `<div class="qty-control" data-id="${escapeHtml(item.id)}">
               <button type="button" class="qty-btn" data-action="dec" aria-label="Kurangi jumlah">-</button>
               <span class="qty-value">${qty}</span>
               <button type="button" class="qty-btn" data-action="inc" aria-label="Tambah jumlah">+</button>
             </div>`
          : `<button type="button" class="add-btn" data-action="add" data-id="${escapeHtml(item.id)}">+ Tambah</button>`;

      return `<article class="menu-card" data-reveal data-delay="${(index % 3) * 70}">
        <div class="menu-thumb">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />
          <span class="menu-tag">${escapeHtml(item.category)}</span>
        </div>
        <div class="menu-body">
          <h3>${escapeHtml(item.name)}</h3>
          <p>${escapeHtml(item.description)}</p>
          <div class="menu-foot">
            <span class="menu-price">${formatRupiah(item.price)}</span>
            ${actionHtml}
          </div>
        </div>
      </article>`;
    })
    .join('');

  observeRevealElements(elements.menuGrid);
}

function renderCart() {
  const { count, total } = getCartTotals();
  elements.cartCount.textContent = String(count);
  elements.cartTotal.textContent = formatRupiah(total);
  elements.cartSubtitle.textContent =
    count > 0 ? count + ' item siap dipesan' : 'Belum ada menu dipilih';

  if (elements.mobileCartBar) {
    const hasItems = count > 0;
    elements.mobileCartBar.classList.toggle('hidden', !hasItems);
    document.body.classList.toggle('has-mobile-cart', hasItems);
    elements.mobileCartCount.textContent = count + ' item';
    elements.mobileCartTotal.textContent = formatRupiah(total);
  }

  if (state.cart.length === 0) {
    elements.cartItems.innerHTML =
      '<div class="cart-empty">Keranjang masih kosong. Pilih menu terlebih dahulu.</div>';
    return;
  }

  elements.cartItems.innerHTML = state.cart
    .map(
      (item) => `<div class="cart-item" data-id="${escapeHtml(item.id)}">
        <div class="cart-item-info">
          <h4>${escapeHtml(item.name)}</h4>
          <p>${formatRupiah(item.price)} &times; ${item.qty}</p>
        </div>
        <div class="cart-item-actions">
          <div class="qty-control" data-id="${escapeHtml(item.id)}">
            <button type="button" class="qty-btn" data-action="dec" aria-label="Kurangi">-</button>
            <span class="qty-value">${item.qty}</span>
            <button type="button" class="qty-btn" data-action="inc" aria-label="Tambah">+</button>
          </div>
          <button type="button" class="remove-btn" data-action="remove">Hapus</button>
        </div>
      </div>`
    )
    .join('');
}

function openCart() {
  elements.cartDrawer.classList.add('open');
  elements.cartDrawer.setAttribute('aria-hidden', 'false');
  elements.cartBackdrop.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  elements.cartDrawer.classList.remove('open');
  elements.cartDrawer.setAttribute('aria-hidden', 'true');
  elements.cartBackdrop.classList.add('hidden');
  document.body.style.overflow = '';
}

function showError(message) {
  elements.checkoutError.textContent = message;
  elements.checkoutError.classList.remove('hidden');
}

function clearError() {
  elements.checkoutError.textContent = '';
  elements.checkoutError.classList.add('hidden');
}

function openReceipt(order) {
  elements.receiptOrderId.textContent = 'ID Pesanan: ' + order.id;

  const itemsHtml = order.items
    .map(
      (item) => `<div class="receipt-line">
        <span>${escapeHtml(item.name)} &times; ${item.qty}</span>
        <strong>${formatRupiah(item.price * item.qty)}</strong>
      </div>`
    )
    .join('');

  const noteHtml = order.note
    ? `<div class="receipt-line"><span>Catatan</span><span>${escapeHtml(order.note)}</span></div>`
    : '';

  elements.receiptDetails.innerHTML = `
    <div class="receipt-line"><span>Pemesan</span><strong>${escapeHtml(order.customerName)}</strong></div>
    <div class="receipt-line"><span>Meja / Alamat</span><span>${escapeHtml(order.location)}</span></div>
    ${noteHtml}
    <div class="receipt-divider"></div>
    ${itemsHtml}
    <div class="receipt-divider"></div>
    <div class="receipt-line"><span>Total</span><strong>${formatRupiah(order.total)}</strong></div>
  `;

  elements.receiptModal.classList.remove('hidden');
}

function closeReceipt() {
  elements.receiptModal.classList.add('hidden');
}

function resolveApiError(status) {
  if (status === 400) {
    return {
      code: '400 · PERMINTAAN TIDAK VALID',
      title: 'Data tidak dapat diproses',
      message: 'Periksa kembali data yang dimasukkan lalu coba lagi.'
    };
  }
  if (status === 404) {
    return {
      code: '404 · TIDAK DITEMUKAN',
      title: 'Layanan tidak ditemukan',
      message: 'Endpoint yang diminta belum tersedia di server.'
    };
  }
  if (status === 408) {
    return {
      code: '408 · WAKTU HABIS',
      title: 'Koneksi terlalu lama',
      message: 'Server tidak merespons tepat waktu. Silakan coba lagi.'
    };
  }
  if (status >= 500) {
    return {
      code: status + ' · GANGGUAN SERVER',
      title: 'Terjadi kendala pada server',
      message: 'Layanan sedang mengalami gangguan. Coba beberapa saat lagi.'
    };
  }
  return {
    code: '503 · LAYANAN BELUM TERHUBUNG',
    title: 'Layanan sedang tidak tersedia',
    message: 'Koneksi ke server terputus atau belum aktif. Silakan coba beberapa saat lagi.'
  };
}

function renderServiceError(errorInfo) {
  elements.menuNotice.classList.add('hidden');
  elements.menuGrid.innerHTML = `<div class="service-error">
    <p class="service-error-code">${escapeHtml(errorInfo.code)}</p>
    <h3>${escapeHtml(errorInfo.title)}</h3>
    <p>${escapeHtml(errorInfo.message)}</p>
    <button type="button" class="btn btn-outline" id="retryMenuBtn">Coba Lagi</button>
  </div>`;

  const retryBtn = document.getElementById('retryMenuBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      fetchMenus();
    });
  }
}

async function fetchMenus() {
  try {
    const response = await fetch('/api/menus');
    if (!response.ok) {
      const error = new Error('HTTP_ERROR');
      error.status = response.status;
      throw error;
    }
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      state.menus = data;
      state.isOfflinePreview = false;
      elements.menuNotice.classList.add('hidden');
      renderMenus();
      renderCart();
      return;
    }
    const emptyError = new Error('EMPTY_MENU');
    emptyError.status = 404;
    throw emptyError;
  } catch (error) {
    if (USE_PREVIEW_FALLBACK) {
      state.menus = DEFAULT_MENUS;
      state.isOfflinePreview = true;
      elements.menuNotice.classList.add('hidden');
      renderMenus();
      renderCart();
    } else {
      state.menus = [];
      state.isOfflinePreview = true;
      renderServiceError(resolveApiError(error.status || 503));
      renderCart();
    }
  }
}

async function handleCheckoutSubmit(event) {
  event.preventDefault();
  clearError();

  if (state.cart.length === 0) {
    showError('Keranjang masih kosong. Tambahkan minimal satu menu.');
    return;
  }

  const customerName = elements.customerName.value.trim();
  const location = elements.customerLocation.value.trim();
  const note = elements.customerNote.value.trim();

  if (!customerName) {
    showError('Nama pemesan wajib diisi.');
    elements.customerName.focus();
    return;
  }

  if (!location) {
    showError('Nomor meja atau alamat wajib diisi.');
    elements.customerLocation.focus();
    return;
  }

  const { total } = getCartTotals();
  const payload = {
    customerName,
    location,
    note,
    items: state.cart.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: item.qty
    })),
    total
  };

  elements.submitOrderBtn.disabled = true;
  elements.submitOrderBtn.textContent = 'Mengirim...';

  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const err = new Error(errData.message || '');
      err.status = response.status;
      throw err;
    }

    const savedOrder = await response.json();
    state.cart = [];
    saveCart();
    elements.checkoutForm.reset();
    renderMenus();
    renderCart();
    closeCart();
    openReceipt({
      id: savedOrder.id || 'BC-' + Date.now().toString().slice(-5),
      customerName: savedOrder.customerName || payload.customerName,
      location: savedOrder.location || payload.location,
      note: savedOrder.note || payload.note,
      items: savedOrder.items || payload.items,
      total: savedOrder.total || payload.total
    });
  } catch (error) {
    const info = resolveApiError(error.status || 503);
    showError(info.code + ' — ' + (error.message || info.message));
  } finally {
    elements.submitOrderBtn.disabled = false;
    elements.submitOrderBtn.textContent = 'Kirim Pesanan';
  }
}

function setCategory(category) {
  state.activeCategory = category;
  elements.categoryFilters.querySelectorAll('.filter-btn').forEach((btn) => {
    const isActive = btn.dataset.category === category;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  renderMenus();
}

elements.categoryFilters.addEventListener('click', (event) => {
  const button = event.target.closest('.filter-btn');
  if (!button) return;
  setCategory(button.dataset.category);
});

document.addEventListener('click', (event) => {
  const navCat = event.target.closest('[data-nav-category]');
  if (!navCat) return;
  setCategory(navCat.dataset.navCategory);
});

elements.menuGrid.addEventListener('click', (event) => {
  const addBtn = event.target.closest('[data-action="add"]');
  if (addBtn) {
    addToCart(addBtn.dataset.id);
    return;
  }

  const qtyBtn = event.target.closest('.qty-btn');
  if (qtyBtn) {
    const control = qtyBtn.closest('.qty-control');
    const delta = qtyBtn.dataset.action === 'inc' ? 1 : -1;
    updateCartQty(control.dataset.id, delta);
  }
});

elements.cartItems.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('[data-action="remove"]');
  if (removeBtn) {
    const row = removeBtn.closest('.cart-item');
    removeFromCart(row.dataset.id);
    return;
  }

  const qtyBtn = event.target.closest('.qty-btn');
  if (qtyBtn) {
    const control = qtyBtn.closest('.qty-control');
    const delta = qtyBtn.dataset.action === 'inc' ? 1 : -1;
    updateCartQty(control.dataset.id, delta);
  }
});

elements.openCartBtn.addEventListener('click', openCart);
if (elements.mobileCartBar) {
  elements.mobileCartBar.addEventListener('click', openCart);
}
elements.closeCartBtn.addEventListener('click', closeCart);
elements.cartBackdrop.addEventListener('click', closeCart);
elements.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
elements.closeReceiptBtn.addEventListener('click', closeReceipt);
elements.receiptModal.addEventListener('click', (event) => {
  if (event.target === elements.receiptModal) closeReceipt();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeCart();
    closeReceipt();
  }
});

observeRevealElements();
fetchMenus();
