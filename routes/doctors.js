const router = require('express').Router();
const User = require('../models/User');

router.get('/', async (req, res) => {
  const { department, location, search, minFee, maxFee, sort } = req.query;
  const text = (v) => new RegExp(String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const filter = { role: 'operator', verified: true };
  if (department) filter.department = String(department);
  if (location) filter.location = text(location);
  if (search) filter.name = text(search);
  if (minFee || maxFee) {
    filter.fee = {};
    if (minFee) filter.fee.$gte = Number(minFee);
    if (maxFee) filter.fee.$lte = Number(maxFee);
  }
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 9, 1), 50);
  const order = { fee_asc: { fee: 1 }, fee_desc: { fee: -1 } }[sort] || { createdAt: -1 };
  const [doctors, total] = await Promise.all([
    User.find(filter).select('-email').sort(order).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ doctors, total, page, pages: Math.ceil(total / limit) });
});
module.exports = router;
