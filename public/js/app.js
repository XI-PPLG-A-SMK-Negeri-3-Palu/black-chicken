const CART_STORAGE_KEY = 'black_chicken_cart';

const SHIPPING_OPTIONS = {
  tercepat: { label: 'Tercepat', eta: '15–20 mnt', fee: 34000 },
  standar: { label: 'Standar', eta: '30–45 mnt', fee: 25000 },
  hemat: { label: 'Hemat', eta: '50–60 mnt', fee: 12000 }
};

const state = {
  menus: [],
  cart: loadCart(),
  activeSectionId: '',
  shippingOption: 'standar',
  paymentMethod: 'Tunai (COD)'
};

const elements = {
  siteHeader: document.getElementById('siteHeader'),
  heroStage: document.getElementById('heroStage'),
  menuSections: document.getElementById('menuSections'),
  menuNotice: document.getElementById('menuNotice'),
  categoryFilters: document.getElementById('categoryFilters'),
  catPrevBtn: document.getElementById('catPrevBtn'),
  catNextBtn: document.getElementById('catNextBtn'),
  cartCount: document.getElementById('cartCount'),
  cartSubtitle: document.getElementById('cartSubtitle'),
  cartItems: document.getElementById('cartItems'),
  cartSubtotal: document.getElementById('cartSubtotal'),
  cartShippingLabel: document.getElementById('cartShippingLabel'),
  cartShippingFee: document.getElementById('cartShippingFee'),
  cartTotal: document.getElementById('cartTotal'),
  cartDrawer: document.getElementById('cartDrawer'),
  cartBackdrop: document.getElementById('cartBackdrop'),
  openCartBtn: document.getElementById('openCartBtn'),
  closeCartBtn: document.getElementById('closeCartBtn'),
  checkoutForm: document.getElementById('checkoutForm'),
  customerName: document.getElementById('customerName'),
  customerNameError: document.getElementById('customerNameError'),
  customerLocation: document.getElementById('customerLocation'),
  customerLocationError: document.getElementById('customerLocationError'),
  customerNote: document.getElementById('customerNote'),
  shippingOptions: document.getElementById('shippingOptions'),
  cutleryToggle: document.getElementById('cutleryToggle'),
  paymentOptions: document.getElementById('paymentOptions'),
  paymentSimNote: document.getElementById('paymentSimNote'),
  checkoutError: document.getElementById('checkoutError'),
  submitOrderBtn: document.getElementById('submitOrderBtn'),
  receiptModal: document.getElementById('receiptModal'),
  receiptOrderId: document.getElementById('receiptOrderId'),
  receiptDetails: document.getElementById('receiptDetails'),
  closeReceiptBtn: document.getElementById('closeReceiptBtn'),
  floatingCartBar: document.getElementById('floatingCartBar'),
  floatingCartBtn: document.getElementById('floatingCartBtn'),
  floatingCartCount: document.getElementById('floatingCartCount'),
  floatingCartTotal: document.getElementById('floatingCartTotal'),
  toast: document.getElementById('toast')
};

let toastTimer = null;
let sectionSpyObserver = null;
let isProgrammaticScroll = false;
let scrollLockTimer = null;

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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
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

function slugify(text) {
  return 'sec-' + String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getEffectivePrice(menu) {
  const discount = Number(menu.discount) > 0 ? Math.min(Number(menu.discount), menu.price) : 0;
  return menu.price - discount;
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
  const base = state.cart.reduce(
    (acc, item) => {
      acc.count += item.qty;
      acc.subtotal += item.price * item.qty;
      return acc;
    },
    { count: 0, subtotal: 0 }
  );
  const ship = SHIPPING_OPTIONS[state.shippingOption] || SHIPPING_OPTIONS.standar;
  const shippingFee = base.count > 0 ? ship.fee : 0;
  return {
    count: base.count,
    subtotal: base.subtotal,
    shippingFee,
    shippingLabel: ship.label,
    shippingEta: ship.eta,
    total: base.subtotal + shippingFee
  };
}

function syncCartPricesWithMenus() {
  if (state.menus.length === 0 || state.cart.length === 0) return;
  const menuMap = new Map(state.menus.map((item) => [item.id, item]));
  state.cart = state.cart
    .filter((entry) => menuMap.has(entry.id))
    .map((entry) => {
      const menu = menuMap.get(entry.id);
      return {
        id: menu.id,
        name: menu.name,
        price: getEffectivePrice(menu),
        image: menu.image,
        qty: entry.qty
      };
    });
  saveCart();
}

function addToCart(menuId) {
  const menu = state.menus.find((item) => item.id === menuId);
  if (!menu) return;

  const finalPrice = getEffectivePrice(menu);
  const existing = state.cart.find((item) => item.id === menuId);
  if (existing) {
    existing.qty += 1;
    existing.price = finalPrice;
    existing.image = menu.image;
  } else {
    state.cart.push({
      id: menu.id,
      name: menu.name,
      price: finalPrice,
      image: menu.image,
      qty: 1
    });
  }

  saveCart();
  updateCardControls(menuId);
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
  updateCardControls(menuId);
  renderCart();
}

function removeFromCart(menuId) {
  state.cart = state.cart.filter((item) => item.id !== menuId);
  saveCart();
  updateCardControls(menuId);
  renderCart();
}

function buildActionHtml(menuId) {
  const qty = getCartQty(menuId);
  if (qty > 0) {
    return `<div class="qty-control" data-id="${escapeHtml(menuId)}">
      <button type="button" class="qty-btn" data-action="dec" aria-label="Kurangi jumlah">-</button>
      <span class="qty-value">${qty}</span>
      <button type="button" class="qty-btn" data-action="inc" aria-label="Tambah jumlah">+</button>
    </div>`;
  }
  return `<button type="button" class="add-btn" data-action="add" data-id="${escapeHtml(menuId)}">+ Tambah</button>`;
}

function updateCardControls(menuId) {
  elements.menuSections
    .querySelectorAll('[data-card-action="' + menuId + '"]')
    .forEach((slot) => {
      slot.innerHTML = buildActionHtml(menuId);
    });
}

function buildMenuGroups() {
  const groups = [];
  const promoItems = state.menus.filter((item) => Number(item.discount) > 0);
  if (promoItems.length > 0) {
    groups.push({
      id: 'sec-menu-promo',
      title: 'Menu Promo',
      items: promoItems
    });
  }

  const categoryMap = new Map();
  state.menus.forEach((item) => {
    const cat = item.category || 'Lainnya';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, []);
    }
    categoryMap.get(cat).push(item);
  });

  for (const [title, items] of categoryMap.entries()) {
    groups.push({
      id: slugify(title),
      title,
      items
    });
  }

  return groups;
}

function updateCategoryInkBar(activeEl) {
  const inkBar = elements.categoryFilters.querySelector('.cat-ink-bar');
  if (!inkBar || !activeEl) return;
  inkBar.style.width = activeEl.offsetWidth + 'px';
  inkBar.style.transform = 'translateX(' + activeEl.offsetLeft + 'px)';
}

function setActiveTab(sectionId, force = false) {
  if (!sectionId || (!force && state.activeSectionId === sectionId)) return;
  state.activeSectionId = sectionId;
  let activeEl = null;
  elements.categoryFilters.querySelectorAll('.cat-tab').forEach((tab) => {
    const isMatch = tab.dataset.target === sectionId;
    tab.classList.toggle('active', isMatch);
    if (isMatch) activeEl = tab;
  });
  if (activeEl) {
    updateCategoryInkBar(activeEl);
    activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }
}

function setupSectionSpy() {
  if (sectionSpyObserver) {
    sectionSpyObserver.disconnect();
  }
  if (typeof IntersectionObserver === 'undefined') return;

  sectionSpyObserver = new IntersectionObserver(
    (entries) => {
      if (isProgrammaticScroll) return;
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0) {
        setActiveTab(visible[0].target.id);
      }
    },
    { rootMargin: '-150px 0px -60% 0px', threshold: 0 }
  );

  elements.menuSections.querySelectorAll('.menu-group').forEach((sec) => {
    sectionSpyObserver.observe(sec);
  });
}

function renderCardHtml(item, index) {
  const discount = Number(item.discount) > 0 ? Math.min(Number(item.discount), item.price) : 0;
  const finalPrice = item.price - discount;
  const priceHtml =
    discount > 0
      ? `<div class="menu-price-wrap">
           <div class="menu-discount-row">
             <span class="menu-discount-badge">Hemat ${formatRupiah(discount)}</span>
             <span class="menu-price-old">${formatRupiah(item.price)}</span>
           </div>
           <span class="menu-price">${formatRupiah(finalPrice)}</span>
         </div>`
      : `<div class="menu-price-wrap">
           <span class="menu-price">${formatRupiah(item.price)}</span>
         </div>`;

  return `<article class="menu-card" data-reveal data-delay="${(index % 4) * 50}">
    <div class="menu-thumb">
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />
    </div>
    <div class="menu-body">
      <h3>${escapeHtml(item.name)}</h3>
      <p>${escapeHtml(item.description)}</p>
      <div class="menu-foot">
        ${priceHtml}
        <div data-card-action="${escapeHtml(item.id)}">${buildActionHtml(item.id)}</div>
      </div>
    </div>
  </article>`;
}

function renderMenuCatalog() {
  const groups = buildMenuGroups();
  if (groups.length === 0) {
    elements.categoryFilters.innerHTML = '';
    elements.menuSections.innerHTML = '<div class="empty-state">Belum ada menu tersedia.</div>';
    return;
  }

  elements.categoryFilters.innerHTML =
    groups
      .map(
        (group, idx) =>
          `<a href="#${escapeHtml(group.id)}" class="cat-tab${idx === 0 ? ' active' : ''}" data-target="${escapeHtml(group.id)}">${escapeHtml(group.title)}</a>`
      )
      .join('') + '<span class="cat-ink-bar" aria-hidden="true"></span>';

  state.activeSectionId = groups[0].id;
  requestAnimationFrame(() => {
    const firstTab = elements.categoryFilters.querySelector('.cat-tab.active');
    updateCategoryInkBar(firstTab);
  });

  elements.menuSections.innerHTML = groups
    .map(
      (group) => `<section class="menu-group" id="${escapeHtml(group.id)}">
        <h2 class="menu-group-title">${escapeHtml(group.title)}</h2>
        <div class="menu-grid">
          ${group.items.map((item, idx) => renderCardHtml(item, idx)).join('')}
        </div>
      </section>`
    )
    .join('');

  observeRevealElements(elements.menuSections);
  setupSectionSpy();
}

function syncFloatingCartBar() {
  if (!elements.floatingCartBar) return;
  const { count, subtotal } = getCartTotals();
  const isDrawerOpen = elements.cartDrawer.classList.contains('open');
  const isHeroFullscreen = window.innerWidth > 960 && (window.scrollY || 0) <= 24;
  const shouldShow = count > 0 && !isDrawerOpen && !isHeroFullscreen;
  elements.floatingCartBar.classList.toggle('is-visible', shouldShow);
  elements.floatingCartBar.setAttribute('aria-hidden', String(!shouldShow));
  document.body.classList.toggle('has-floating-cart', shouldShow);
  elements.floatingCartCount.textContent = count + ' item';
  elements.floatingCartTotal.textContent = formatRupiah(subtotal);
}

function renderCart() {
  const { count, subtotal, shippingFee, shippingLabel, total } = getCartTotals();
  elements.cartCount.textContent = String(count);
  elements.cartSubtotal.textContent = formatRupiah(subtotal);
  elements.cartShippingLabel.textContent = 'Ongkos Kirim (' + shippingLabel + ')';
  elements.cartShippingFee.textContent = formatRupiah(shippingFee);
  elements.cartTotal.textContent = formatRupiah(total);
  elements.cartSubtitle.textContent =
    count > 0 ? count + ' item siap diantar' : 'Belum ada menu dipilih';

  syncFloatingCartBar();

  if (state.cart.length === 0) {
    elements.cartItems.innerHTML =
      '<div class="cart-empty">Keranjang masih kosong. Pilih menu terlebih dahulu.</div>';
    return;
  }

  elements.cartItems.innerHTML = state.cart
    .map(
      (item) => `<div class="cart-item" data-id="${escapeHtml(item.id)}">
        <div class="cart-item-main">
          <img src="${escapeHtml(item.image || 'images/hero.webp')}" alt="${escapeHtml(item.name)}" class="cart-item-thumb" />
          <div class="cart-item-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p>${formatRupiah(item.price)} &times; ${item.qty}</p>
          </div>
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
  syncFloatingCartBar();
}

function closeCart() {
  elements.cartDrawer.classList.remove('open');
  elements.cartDrawer.setAttribute('aria-hidden', 'true');
  elements.cartBackdrop.classList.add('hidden');
  document.body.style.overflow = '';
  syncFloatingCartBar();
}

function showError(message) {
  elements.checkoutError.textContent = message;
  elements.checkoutError.classList.remove('hidden');
}

function clearError() {
  elements.checkoutError.textContent = '';
  elements.checkoutError.classList.add('hidden');
}

function setFieldError(inputEl, errorEl, message) {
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

function validateCustomerName(isLive = false) {
  const raw = elements.customerName.value;
  const trimmed = raw.trim();

  if (!trimmed) {
    const msg = isLive ? '' : 'Nama penerima wajib diisi.';
    setFieldError(elements.customerName, elements.customerNameError, msg);
    return false;
  }

  if (!/^[A-Za-z\u00C0-\u024F\s]+$/.test(raw)) {
    setFieldError(
      elements.customerName,
      elements.customerNameError,
      'Nama hanya boleh berisi huruf tanpa angka atau simbol.'
    );
    return false;
  }

  if (trimmed.replace(/\s+/g, '').length < 2) {
    const msg = isLive ? 'Nama minimal terdiri dari 2 huruf.' : 'Nama minimal terdiri dari 2 huruf.';
    setFieldError(elements.customerName, elements.customerNameError, msg);
    return false;
  }

  setFieldError(elements.customerName, elements.customerNameError, '');
  return true;
}

function validateCustomerLocation(isLive = false) {
  const raw = elements.customerLocation.value;
  const trimmed = raw.trim();

  if (!trimmed) {
    const msg = isLive ? '' : 'Alamat pengantaran wajib diisi.';
    setFieldError(elements.customerLocation, elements.customerLocationError, msg);
    return false;
  }

  if (!/^[A-Za-z0-9\u00C0-\u024F\s.,\/#-]+$/.test(raw)) {
    setFieldError(
      elements.customerLocation,
      elements.customerLocationError,
      'Alamat hanya boleh berisi huruf, angka, dan tanda baca standar (., / # -).'
    );
    return false;
  }

  if (!/[A-Za-z\u00C0-\u024F]/.test(trimmed)) {
    setFieldError(
      elements.customerLocation,
      elements.customerLocationError,
      'Alamat harus mencantumkan nama jalan atau lokasi yang jelas.'
    );
    return false;
  }

  if (trimmed.length < 8) {
    setFieldError(
      elements.customerLocation,
      elements.customerLocationError,
      'Alamat terlalu singkat, tulis minimal 8 karakter.'
    );
    return false;
  }

  setFieldError(elements.customerLocation, elements.customerLocationError, '');
  return true;
}

function setCartEmptyError(isInvalid) {
  const emptyBox = elements.cartItems.querySelector('.cart-empty');
  if (!emptyBox) return;
  emptyBox.classList.toggle('is-invalid', Boolean(isInvalid));
}

function clearAllFieldErrors() {
  setCartEmptyError(false);
  setFieldError(elements.customerName, elements.customerNameError, '');
  setFieldError(elements.customerLocation, elements.customerLocationError, '');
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

  const shipLabel = order.shippingLabel || 'Standar';
  const shipFee = Number(order.shippingFee || 0);
  const subtotal = Number(order.subtotal || order.total - shipFee);
  const cutleryLabel = order.cutlery ? 'Disertakan' : 'Tidak perlu';

  elements.receiptDetails.innerHTML = `
    <div class="receipt-line"><span>Penerima</span><strong>${escapeHtml(order.customerName)}</strong></div>
    <div class="receipt-line"><span>Alamat</span><span>${escapeHtml(order.location)}</span></div>
    <div class="receipt-line"><span>Pengiriman</span><span>${escapeHtml(shipLabel)}</span></div>
    <div class="receipt-line"><span>Pembayaran</span><span>${escapeHtml(order.paymentMethod || 'Tunai (COD)')}</span></div>
    <div class="receipt-line"><span>Alat Makan</span><span>${cutleryLabel}</span></div>
    ${noteHtml}
    <div class="receipt-divider"></div>
    ${itemsHtml}
    <div class="receipt-divider"></div>
    <div class="receipt-line"><span>Subtotal</span><span>${formatRupiah(subtotal)}</span></div>
    <div class="receipt-line"><span>Ongkos Kirim</span><span>${formatRupiah(shipFee)}</span></div>
    <div class="receipt-line receipt-line-total"><span>Total Pembayaran</span><strong>${formatRupiah(order.total)}</strong></div>
  `;

  elements.receiptModal.classList.add('is-open');
  elements.receiptModal.setAttribute('aria-hidden', 'false');
}

function closeReceipt() {
  elements.receiptModal.classList.remove('is-open');
  elements.receiptModal.setAttribute('aria-hidden', 'true');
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
  if (status === 413) {
    return {
      code: '413 · DATA TERLALU BESAR',
      title: 'Payload melebihi batas',
      message: 'Ringkas catatan atau jumlah item lalu coba kembali.'
    };
  }
  if (status === 429) {
    return {
      code: '429 · TERLALU BANYAK PERMINTAAN',
      title: 'Mohon tunggu sebentar',
      message: 'Permintaan terlalu sering. Silakan coba lagi beberapa menit lagi.'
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
  elements.categoryFilters.innerHTML = '';
  elements.menuSections.innerHTML = `<div class="service-error">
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

async function fetchMenus() {
  try {
    const response = await fetchWithTimeout('/api/menus');
    if (!response.ok) {
      const error = new Error('HTTP_ERROR');
      error.status = response.status;
      throw error;
    }
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      state.menus = data;
      syncCartPricesWithMenus();
      elements.menuNotice.classList.add('hidden');
      renderMenuCatalog();
      renderCart();
      return;
    }
    const emptyError = new Error('EMPTY_MENU');
    emptyError.status = 404;
    throw emptyError;
  } catch (error) {
    state.menus = [];
    renderServiceError(resolveApiError(error.status || 503));
    renderCart();
  }
}

async function handleCheckoutSubmit(event) {
  event.preventDefault();
  clearError();

  if (state.cart.length === 0) {
    setCartEmptyError(true);
    elements.cartItems.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  setCartEmptyError(false);

  const isNameValid = validateCustomerName(false);
  const isLocationValid = validateCustomerLocation(false);

  if (!isNameValid) {
    elements.customerName.focus();
    elements.customerName.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  if (!isLocationValid) {
    elements.customerLocation.focus();
    elements.customerLocation.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const customerName = elements.customerName.value.trim();
  const location = elements.customerLocation.value.trim();
  const note = elements.customerNote.value.trim();

  const { subtotal, shippingFee, shippingLabel, total } = getCartTotals();
  const cutlery = Boolean(elements.cutleryToggle && elements.cutleryToggle.checked);
  const payload = {
    customerName,
    location,
    note,
    shippingOption: state.shippingOption,
    paymentMethod: state.paymentMethod,
    cutlery,
    items: state.cart.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      qty: item.qty
    })),
    subtotal,
    shippingFee,
    total
  };

  elements.submitOrderBtn.disabled = true;
  elements.submitOrderBtn.textContent = 'Mengirim...';

  try {
    const response = await fetchWithTimeout('/api/orders', {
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
    const orderedIds = state.cart.map((item) => item.id);
    state.cart = [];
    state.shippingOption = 'standar';
    state.paymentMethod = 'Tunai (COD)';
    saveCart();
    elements.checkoutForm.reset();
    clearAllFieldErrors();
    syncOptionCardStates();
    orderedIds.forEach((id) => updateCardControls(id));
    renderCart();
    closeCart();
    openReceipt({
      id: savedOrder.id || 'BC-' + Date.now().toString().slice(-5),
      customerName: savedOrder.customerName || payload.customerName,
      location: savedOrder.location || payload.location,
      note: savedOrder.note || payload.note,
      shippingLabel: savedOrder.shippingLabel || shippingLabel,
      shippingFee: savedOrder.shippingFee ?? shippingFee,
      paymentMethod: savedOrder.paymentMethod || payload.paymentMethod,
      cutlery: savedOrder.cutlery ?? cutlery,
      subtotal: savedOrder.subtotal ?? subtotal,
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

function releaseScrollLock() {
  isProgrammaticScroll = false;
  clearTimeout(scrollLockTimer);
}

function scrollToSection(sectionId) {
  const target = document.getElementById(sectionId);
  if (!target) return;
  isProgrammaticScroll = true;
  clearTimeout(scrollLockTimer);
  setActiveTab(sectionId);
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  scrollLockTimer = setTimeout(releaseScrollLock, 900);
}

window.addEventListener('scrollend', releaseScrollLock);

window.addEventListener(
  'scroll',
  () => {
    if (!isProgrammaticScroll) return;
    clearTimeout(scrollLockTimer);
    scrollLockTimer = setTimeout(releaseScrollLock, 180);
  },
  { passive: true }
);

elements.categoryFilters.addEventListener('click', (event) => {
  const tab = event.target.closest('.cat-tab');
  if (!tab) return;
  event.preventDefault();
  scrollToSection(tab.dataset.target);
});

if (elements.catPrevBtn) {
  elements.catPrevBtn.addEventListener('click', () => {
    elements.categoryFilters.scrollBy({ left: -240, behavior: 'smooth' });
  });
}

if (elements.catNextBtn) {
  elements.catNextBtn.addEventListener('click', () => {
    elements.categoryFilters.scrollBy({ left: 240, behavior: 'smooth' });
  });
}

document.addEventListener('click', (event) => {
  const openCartLink = event.target.closest('[data-open-cart]');
  if (openCartLink) {
    event.preventDefault();
    openCart();
    return;
  }

  const navCat = event.target.closest('[data-nav-category]');
  if (!navCat) return;
  const catName = navCat.dataset.navCategory;
  if (catName === 'Semua') return;
  const mapTarget = {
    Makanan: 'sec-crispy-chicken',
    Minuman: 'sec-tea-series'
  };
  const targetId = mapTarget[catName] || slugify(catName);
  const el = document.getElementById(targetId);
  if (el) {
    event.preventDefault();
    scrollToSection(targetId);
  }
});

elements.menuSections.addEventListener('click', (event) => {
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

function syncOptionCardStates() {
  if (elements.shippingOptions) {
    elements.shippingOptions.querySelectorAll('.option-card').forEach((card) => {
      const input = card.querySelector('input');
      card.classList.toggle('is-selected', Boolean(input && input.checked));
    });
  }
  if (elements.paymentOptions) {
    elements.paymentOptions.querySelectorAll('.payment-card').forEach((card) => {
      const input = card.querySelector('input');
      card.classList.toggle('is-selected', Boolean(input && input.checked));
    });
  }
  if (elements.paymentSimNote) {
    elements.paymentSimNote.classList.toggle('hidden', state.paymentMethod === 'Tunai (COD)');
  }
}

if (elements.shippingOptions) {
  elements.shippingOptions.addEventListener('change', (event) => {
    const input = event.target.closest('input[name="shippingOption"]');
    if (!input || !SHIPPING_OPTIONS[input.value]) return;
    state.shippingOption = input.value;
    syncOptionCardStates();
    renderCart();
  });
}

if (elements.paymentOptions) {
  elements.paymentOptions.addEventListener('change', (event) => {
    const input = event.target.closest('input[name="paymentMethod"]');
    if (!input) return;
    state.paymentMethod = input.value;
    syncOptionCardStates();
  });
}

elements.customerName.addEventListener('input', () => {
  validateCustomerName(true);
});

elements.customerLocation.addEventListener('input', () => {
  validateCustomerLocation(true);
});

elements.openCartBtn.addEventListener('click', openCart);
if (elements.floatingCartBtn) {
  elements.floatingCartBtn.addEventListener('click', openCart);
}
elements.closeCartBtn.addEventListener('click', closeCart);
elements.cartBackdrop.addEventListener('click', closeCart);
elements.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
elements.closeReceiptBtn.addEventListener('click', closeReceipt);
elements.receiptModal.addEventListener('click', (event) => {
  if (event.target === elements.receiptModal) closeReceipt();
});

let navCloseTimer = null;
let openNavItem = null;
const navItems = document.querySelectorAll('.site-nav .nav-item.has-mega');

function closeAllNavMenus(instant = false) {
  navItems.forEach((item) => {
    if (instant) {
      item.classList.add('is-switching');
      item.classList.remove('is-open');
      requestAnimationFrame(() => item.classList.remove('is-switching'));
    } else {
      item.classList.remove('is-open');
    }
  });
  openNavItem = null;
}

navItems.forEach((item) => {
  item.addEventListener('mouseenter', () => {
    clearTimeout(navCloseTimer);
    if (openNavItem && openNavItem !== item) {
      openNavItem.classList.add('is-switching');
      openNavItem.classList.remove('is-open');
      const prev = openNavItem;
      requestAnimationFrame(() => prev.classList.remove('is-switching'));
    }
    item.classList.add('is-open');
    openNavItem = item;
  });

  item.addEventListener('mouseleave', () => {
    clearTimeout(navCloseTimer);
    navCloseTimer = setTimeout(() => {
      closeAllNavMenus(false);
    }, 110);
  });

  item.addEventListener('click', (event) => {
    if (event.target.closest('.mega-panel a')) {
      closeAllNavMenus(true);
    }
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeAllNavMenus(true);
    closeCart();
    closeReceipt();
  }
});

let heroRafId = null;

function updateHeroAndNavbar() {
  heroRafId = null;
  const scrollY = window.scrollY || 0;

  if (elements.siteHeader) {
    elements.siteHeader.classList.toggle('is-scrolled', scrollY > 64);
  }

  if (elements.heroStage) {
    const shouldInset = window.innerWidth > 960 && scrollY > 24;
    elements.heroStage.classList.toggle('is-inset', shouldInset);
  }

  syncFloatingCartBar();
}

function scheduleHeroUpdate() {
  if (heroRafId !== null) return;
  heroRafId = requestAnimationFrame(updateHeroAndNavbar);
}

window.addEventListener('scroll', scheduleHeroUpdate, { passive: true });
window.addEventListener('resize', () => {
  scheduleHeroUpdate();
  const activeTab = elements.categoryFilters.querySelector('.cat-tab.active');
  updateCategoryInkBar(activeTab);
});

updateHeroAndNavbar();
observeRevealElements();
fetchMenus();
