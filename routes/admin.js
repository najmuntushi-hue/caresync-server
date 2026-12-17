const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

router.use(auth('admin'));
router.get('/doctors', async (req, res) => res.json(await User.find({ role: 'operator' })));
router.patch('/doctors/:id/verify', async (req, res) => {
  const doctor = await User.findOneAndUpdate({ _id: req.params.id, role: 'operator' }, { verified: req.body.verified === true }, { new: true });
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
  res.json(doctor);
});
module.exports = router;
