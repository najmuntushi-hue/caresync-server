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
  const { name, email, password, role, image, department, location, fee, clinic, regNo, regNo } = req.body;
  if (!/^(?=.*[a-z])(?=.*[A-Z]).{6,}$/.test(password || ''))
    return res.status(400).json({ message: 'Password needs 6+ characters with upper and lowercase letters' });
  const user = await User.create({
    name, email, image, department, location, fee, clinic, regNo,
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
  for (const k of ['name', 'bio', 'phone', 'image', 'regNo']) {
    if (typeof req.body[k] === 'string') update[k] = req.body[k].trim().slice(0, 500);
  }
  if (update.name === '') delete update.name;
  res.json(await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true }));
});
router.post('/google', async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ message: 'Google login is not configured' });
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(req.body.credential))}`);
  const g = await r.json();
  if (!r.ok || g.aud !== process.env.GOOGLE_CLIENT_ID || g.email_verified !== 'true')
    return res.status(401).json({ message: 'Google login failed' });
  let user = await User.findOne({ email: g.email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name: g.name || g.email, email: g.email, image: g.picture, role: 'patient',
      password: await bcrypt.hash(require('crypto').randomBytes(16).toString('hex'), 10),
    });
  }
  if (user.suspended) return res.status(403).json({ message: 'Account suspended' });
  res.json(session(user));
});
router.get('/saved', auth('patient'), async (req, res) => {
  res.json(await User.find({ _id: { $in: req.user.saved || [] }, role: 'operator', verified: true }).select('-email -saved'));
});

router.patch('/saved/:doctorId', auth('patient'), async (req, res) => {
  const ok = await User.exists({ _id: req.params.doctorId, role: 'operator', verified: true });
  if (!ok) return res.status(404).json({ message: 'Doctor not found' });
  const saved = req.body.saved === true;
  await User.updateOne({ _id: req.user._id }, saved ? { $addToSet: { saved: req.params.doctorId } } : { $pull: { saved: req.params.doctorId } });
  res.json({ saved });
});
module.exports = router;






