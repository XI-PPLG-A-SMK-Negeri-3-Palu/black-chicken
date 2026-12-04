const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { adminAuth } = require('../middleware/adminAuth');
const { readJsonArray, updateJsonArray } = require('../utils/jsonStore');

const router = express.Router();
const menusPath = path.join(__dirname, '..', 'data', 'menus.json');

let cachedSeed = null;

async function getMenuSeed() {
  if (!cachedSeed) {
    const raw = await fs.readFile(menusPath, 'utf-8');
    const parsed = JSON.parse(raw);
    cachedSeed = Array.isArray(parsed) ? parsed : [];
  }
  return cachedSeed;
}

function needsCatalogSync(stored, seed) {
  if (stored.length !== seed.length) return true;
  for (let i = 0; i < seed.length; i += 1) {
    const a = stored[i];
    const b = seed[i];
    if (
      !a ||
      a.id !== b.id ||
      a.name !== b.name ||
      a.category !== b.category ||
      a.price !== b.price ||
      a.description !== b.description ||
      a.image !== b.image
    ) {
      return true;
    }
  }
  return false;
}

router.get('/', async (req, res, next) => {
  try {
    const menus = await readJsonArray(menusPath);
    const seed = await getMenuSeed();

    if (needsCatalogSync(menus, seed)) {
      const synced = await updateJsonArray(menusPath, (current) => {
        const discountMap = new Map(current.map((item) => [item.id, item.discount]));
        const merged = seed.map((item) => {
          const prevDiscount = discountMap.get(item.id);
          const discount =
            typeof prevDiscount === 'number' &&
            Number.isInteger(prevDiscount) &&
            prevDiscount >= 0 &&
            prevDiscount < item.price
              ? prevDiscount
              : item.discount;
          return { ...item, discount };
        });
        return { save: true, data: merged, output: merged };
      });
      return res.json(synced);
    }

    return res.json(menus);
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', adminAuth, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const discount = Number(body.discount);

    const outcome = await updateJsonArray(menusPath, (menus) => {
      const target = menus.find((item) => item.id === req.params.id);
      if (!target) {
        return { save: false, output: { status: 404, body: { message: 'Menu tidak ditemukan.' } } };
      }
      if (!Number.isFinite(discount) || !Number.isInteger(discount) || discount < 0 || discount >= target.price) {
        return {
          save: false,
          output: {
            status: 400,
            body: { message: 'Nominal diskon harus berupa angka bulat antara 0 sampai di bawah harga menu.' }
          }
        };
      }
      target.discount = discount;
      return { save: true, data: menus, output: { status: 200, body: target } };
    });

    return res.status(outcome.status).json(outcome.body);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
