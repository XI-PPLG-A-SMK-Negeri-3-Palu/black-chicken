const express = require('express');
const path = require('path');
const { adminAuth } = require('../middleware/adminAuth');
const { readJsonArray, updateJsonArray } = require('../utils/jsonStore');

const router = express.Router();
const menusPath = path.join(__dirname, '..', 'data', 'menus.json');

router.get('/', async (req, res, next) => {
  try {
    const menus = await readJsonArray(menusPath);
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
