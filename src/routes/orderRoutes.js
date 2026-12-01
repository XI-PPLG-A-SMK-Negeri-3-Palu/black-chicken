const express = require('express');
const path = require('path');
const { adminAuth } = require('../middleware/adminAuth');
const { createRateLimiter } = require('../middleware/security');
const { readJsonArray, updateJsonArray } = require('../utils/jsonStore');

const router = express.Router();
const ordersPath = path.join(__dirname, '..', 'data', 'orders.json');
const menusPath = path.join(__dirname, '..', 'data', 'menus.json');
const VALID_STATUSES = ['Menunggu', 'Diproses', 'Selesai'];
const VALID_PAYMENTS = ['Tunai (COD)', 'QRIS', 'Transfer Bank (VA)', 'E-Wallet'];
const SHIPPING_RATES = {
  tercepat: { label: 'Tercepat (15–20 mnt)', fee: 34000 },
  standar: { label: 'Standar (30–45 mnt)', fee: 25000 },
  hemat: { label: 'Hemat (50–60 mnt)', fee: 12000 }
};

const orderCreateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Terlalu banyak pesanan dari perangkat ini. Silakan coba lagi beberapa menit lagi.'
});

function sanitizeText(value, maxLength) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function generateOrderId(orders) {
  let maxNum = 1000;
  for (const order of orders) {
    const match = String(order.id || '').match(/^BC-(\d+)$/);
    if (match) {
      const parsed = Number(match[1]);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return 'BC-' + (maxNum + 1);
}

router.get('/', adminAuth, async (req, res, next) => {
  try {
    const orders = await readJsonArray(ordersPath);
    const sorted = [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return res.json(sorted);
  } catch (error) {
    return next(error);
  }
});

router.post('/', orderCreateLimiter, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const customerName = sanitizeText(body.customerName, 60);
    const location = sanitizeText(body.location, 150);
    const note = sanitizeText(body.note, 200);
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const shippingKey = String(body.shippingOption || 'standar').trim().toLowerCase();
    const shipping = SHIPPING_RATES[shippingKey] || SHIPPING_RATES.standar;
    const rawPayment = String(body.paymentMethod || 'Tunai (COD)').trim();
    const paymentMethod = VALID_PAYMENTS.includes(rawPayment) ? rawPayment : 'Tunai (COD)';
    const cutlery = Boolean(body.cutlery);

    if (!customerName || !location || rawItems.length === 0 || rawItems.length > 20) {
      return res.status(400).json({
        message: 'Nama penerima, alamat pengantaran, dan daftar pesanan wajib diisi dengan benar.'
      });
    }

    if (!/^[A-Za-z\u00C0-\u024F\s]{2,60}$/.test(customerName) || customerName.replace(/\s+/g, '').length < 2) {
      return res.status(400).json({
        message: 'Nama penerima hanya boleh berisi huruf minimal 2 karakter.'
      });
    }

    if (
      location.length < 8 ||
      !/[A-Za-z\u00C0-\u024F]/.test(location) ||
      !/^[A-Za-z0-9\u00C0-\u024F\s.,\/#-]+$/.test(location)
    ) {
      return res.status(400).json({
        message: 'Alamat pengantaran tidak valid atau terlalu singkat.'
      });
    }

    const menus = await readJsonArray(menusPath);
    const menuMap = new Map(menus.map((item) => [item.id, item]));
    const aggregatedMap = new Map();
    let totalQty = 0;

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') {
        return res.status(400).json({ message: 'Item pesanan tidak valid.' });
      }
      const menu = menuMap.get(entry.id);
      const qty = Number(entry.qty);
      if (!menu || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({ message: 'Item pesanan tidak valid.' });
      }
      const prev = aggregatedMap.get(menu.id);
      const nextQty = (prev ? prev.qty : 0) + qty;
      totalQty += qty;
      if (nextQty > 50 || totalQty > 100) {
        return res.status(400).json({ message: 'Jumlah item melebihi batas maksimal per pesanan.' });
      }
      const discount = Number(menu.discount) > 0 ? Math.min(Number(menu.discount), menu.price) : 0;
      const finalPrice = menu.price - discount;
      aggregatedMap.set(menu.id, {
        id: menu.id,
        name: menu.name,
        price: finalPrice,
        qty: nextQty
      });
    }

    const verifiedItems = Array.from(aggregatedMap.values());
    const subtotal = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const total = subtotal + shipping.fee;

    const newOrder = await updateJsonArray(ordersPath, (orders) => {
      const created = {
        id: generateOrderId(orders),
        customerName,
        location,
        note,
        shippingOption: shippingKey in SHIPPING_RATES ? shippingKey : 'standar',
        shippingLabel: shipping.label,
        shippingFee: shipping.fee,
        paymentMethod,
        cutlery,
        items: verifiedItems,
        subtotal,
        total,
        status: 'Menunggu',
        createdAt: new Date().toISOString()
      };
      orders.push(created);
      return { save: true, data: orders, output: created };
    });

    return res.status(201).json(newOrder);
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', adminAuth, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nextStatus = String(body.status || '').trim();
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ message: 'Status pesanan tidak valid.' });
    }

    const outcome = await updateJsonArray(ordersPath, (orders) => {
      const target = orders.find((order) => order.id === req.params.id);
      if (!target) {
        return { save: false, output: { status: 404, body: { message: 'Pesanan tidak ditemukan.' } } };
      }
      target.status = nextStatus;
      return { save: true, data: orders, output: { status: 200, body: target } };
    });

    return res.status(outcome.status).json(outcome.body);
  } catch (error) {
    return next(error);
  }
});

router.delete('/:id', adminAuth, async (req, res, next) => {
  try {
    const outcome = await updateJsonArray(ordersPath, (orders) => {
      const index = orders.findIndex((order) => order.id === req.params.id);
      if (index === -1) {
        return { save: false, output: { status: 404, body: { message: 'Pesanan tidak ditemukan.' } } };
      }
      const [removed] = orders.splice(index, 1);
      return { save: true, data: orders, output: { status: 200, body: { ok: true, id: removed.id } } };
    });

    return res.status(outcome.status).json(outcome.body);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
