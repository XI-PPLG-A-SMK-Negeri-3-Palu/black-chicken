const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const router = express.Router();
const menusPath = path.join(__dirname, '..', 'data', 'menus.json');

router.get('/', async (req, res, next) => {
  try {
    const raw = await fs.readFile(menusPath, 'utf-8');
    const menus = JSON.parse(raw);
    return res.json(Array.isArray(menus) ? menus : []);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
