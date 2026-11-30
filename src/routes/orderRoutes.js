const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { adminAuth } = require('../middleware/adminAuth');
const { createRateLimiter } = require('../middleware/security');

const router = express.Router();
const ordersPath = path.join(__dirname, '..', 'data', 'orders.json');
const menusPath = path.join(__dirname, '..', 'data', 'menus.json');
const VALID_STATUSES = ['Menunggu', 'Diproses', 'Selesai'];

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

async function readJsonFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeJsonFile(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
}

function generateOrderId(orders) {
  const nextNumber = 1001 + orders.length;
  return 'BC-' + nextNumber;
}

router.get('/', adminAuth, async (req, res, next) => {
  try {
    const orders = await readJsonFile(ordersPath);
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
    const customerName = sanitizeText(req.body.customerName, 60);
    const location = sanitizeText(req.body.location, 150);
    const note = sanitizeText(req.body.note, 200);
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

    if (!customerName || !location || rawItems.length === 0 || rawItems.length > 20) {
      return res.status(400).json({
        message: 'Nama pemesan, nomor meja atau alamat, dan daftar pesanan wajib diisi dengan benar.'
      });
    }

    const menus = await readJsonFile(menusPath);
    const menuMap = new Map(menus.map((item) => [item.id, item]));
    const verifiedItems = [];

    for (const entry of rawItems) {
      const menu = menuMap.get(entry.id);
      const qty = Number(entry.qty);
      if (!menu || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({ message: 'Item pesanan tidak valid.' });
      }
      verifiedItems.push({
        id: menu.id,
        name: menu.name,
        price: menu.price,
        qty
      });
    }

    const total = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orders = await readJsonFile(ordersPath);
    const newOrder = {
      id: generateOrderId(orders),
      customerName,
      location,
      note,
      items: verifiedItems,
      total,
      status: 'Menunggu',
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    await writeJsonFile(ordersPath, orders);
    return res.status(201).json(newOrder);
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', adminAuth, async (req, res, next) => {
  try {
    const nextStatus = String(req.body.status || '').trim();
    if (!VALID_STATUSES.includes(nextStatus)) {
      return res.status(400).json({ message: 'Status pesanan tidak valid.' });
    }

    const orders = await readJsonFile(ordersPath);
    const target = orders.find((order) => order.id === req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    target.status = nextStatus;
    await writeJsonFile(ordersPath, orders);
    return res.json(target);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
