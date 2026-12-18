const router = require('express').Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

router.use(auth('admin'));
router.get('/doctors', async (req, res) => res.json(await User.find({ role: 'operator' })));
router.patch('/doctors/:id/verify', async (req, res) => {
  const doctor = await User.findOneAndUpdate({ _id: req.params.id, role: 'operator' }, { verified: req.body.verified === true }, { new: true });
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
  res.json(doctor);
});
router.get('/overview', async (req, res) => {
  const [users, active, revenue, specialties] = await Promise.all([
    User.countDocuments(),
    Appointment.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'In-Progress'] } }),
    Appointment.aggregate([{ $match: { paymentStatus: 'Paid' } }, { $group: { _id: null, total: { $sum: '$fee' } } }]),
    Appointment.aggregate([
      { $lookup: { from: 'users', localField: 'doctorId', foreignField: '_id', as: 'doctor' } },
      { $unwind: '$doctor' },
      { $group: { _id: '$doctor.department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);
  res.json({ totalUsers: users, activeAppointments: active, totalRevenue: revenue[0]?.total || 0, topSpecialties: specialties });
});

router.get('/transactions', async (req, res) => {
  res.json(await Appointment.find({ transactionId: { $exists: true } }).populate('patientId doctorId', 'name').sort('-updatedAt').limit(100));
});

router.patch('/doctors/:id/suspend', async (req, res) => {
  const doctor = await User.findOneAndUpdate({ _id: req.params.id, role: 'operator' }, { suspended: req.body.suspended === true }, { new: true });
  if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
  res.json(doctor);
});
module.exports = router;

