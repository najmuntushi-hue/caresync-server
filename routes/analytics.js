const router = require('express').Router();
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

router.get('/operator', auth('operator'), async (req, res) => {
  const monthly = await Appointment.aggregate([
    { $match: { doctorId: req.user._id, status: { $ne: 'Cancelled' } } },
    { $group: {
      _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
      appointments: { $sum: 1 },
      revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$fee', 0] } },
      averageRating: { $avg: '$rating' },
    } },
    { $project: { _id: 0, month: '$_id', appointments: 1, revenue: 1, averageRating: 1 } },
    { $sort: { month: 1 } },
  ]);
  const sum = (k) => monthly.reduce((t, m) => t + m[k], 0);
  res.json({ totalRevenue: sum('revenue'), totalAppointments: sum('appointments'), monthly });
});
module.exports = router;
