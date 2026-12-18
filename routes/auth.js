const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const session = (u) => ({
  token: jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  user: { id: u._id, name: u.name, email: u.email, role: u.role, image: u.image },
});

router.post('/register', async (req, res) => {
  const { name, email, password, role, image, department, location, fee, clinic } = req.body;
  if (!/^(?=.*[a-z])(?=.*[A-Z]).{6,}$/.test(password || ''))
    return res.status(400).json({ message: 'Password needs 6+ characters with upper and lowercase letters' });
  const user = await User.create({
    name, email, image, department, location, fee, clinic,
    password: await bcrypt.hash(password, 10),
    role: role === 'operator' ? 'operator' : 'patient',
  });
  res.status(201).json(session(user));
});

router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  if (user.suspended) return res.status(403).json({ message: 'Account suspended' });
  res.json(session(user));
});

router.get('/me', auth(), (req, res) => res.json(req.user));
router.patch('/me', auth(), async (req, res) => {
  const update = {};
  for (const k of ['name', 'bio', 'phone', 'image']) {
    if (typeof req.body[k] === 'string') update[k] = req.body[k].trim().slice(0, 500);
  }
  if (update.name === '') delete update.name;
  res.json(await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true }));
});
module.exports = router;



