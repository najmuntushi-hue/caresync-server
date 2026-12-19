const router = require('express').Router();
const Slot = require('../models/Slot');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

router.get('/', auth('patient', 'operator'), async (req, res) => {
  const key = req.user.role === 'patient' ? 'patientId' : 'doctorId';
  res.json(await Appointment.find({ [key]: req.user._id }).populate('slotId').populate('patientId doctorId', 'name image regNo clinic department').sort('-createdAt'));
});

router.post('/', auth('patient'), async (req, res) => {
  // atomic update: only one request can take the slot
  const slot = await Slot.findOneAndUpdate({ _id: req.body.slotId, booked: false }, { booked: true });
  if (!slot) return res.status(409).json({ message: 'This slot is already booked' });
  try {
    res.status(201).json(await Appointment.create({ patientId: req.user._id, doctorId: slot.doctorId, slotId: slot._id, fee: slot.fee, symptoms: String(req.body.symptoms || '').slice(0, 500) }));
  } catch (e) {
    await Slot.findByIdAndUpdate(slot._id, { booked: false });
    throw e;
  }
});

router.patch('/:id/cancel', auth('patient'), async (req, res) => {
  const a = await Appointment.findOneAndUpdate({ _id: req.params.id, patientId: req.user._id, status: 'Pending' }, { status: 'Cancelled' }, { new: true });
  if (!a) return res.status(404).json({ message: 'Pending appointment not found' });
  await Slot.findByIdAndUpdate(a.slotId, { booked: false });
  res.json(a);
});

router.patch('/:id/status', auth('operator'), async (req, res) => {
  const from = { 'In-Progress': ['Pending', 'Confirmed'], Completed: ['In-Progress'] }[req.body.status];
  if (!from) return res.status(400).json({ message: 'Invalid status' });
  const a = await Appointment.findOneAndUpdate({ _id: req.params.id, doctorId: req.user._id, status: { $in: from } }, { status: req.body.status }, { new: true });
  if (!a) return res.status(409).json({ message: 'Status change not allowed' });
  res.json(a);
});

router.patch('/:id/rating', auth('patient'), async (req, res) => {
  const a = await Appointment.findOneAndUpdate({ _id: req.params.id, patientId: req.user._id, status: 'Completed' }, { rating: req.body.rating }, { new: true, runValidators: true });
  if (!a) return res.status(404).json({ message: 'Completed appointment not found' });
  res.json(a);
});
router.patch('/:id/prescription', auth('operator'), async (req, res) => {
  const a = await Appointment.findOneAndUpdate(
    { _id: req.params.id, doctorId: req.user._id, status: { $ne: 'Cancelled' } },
    { prescription: String(req.body.prescription || '').slice(0, 2000), notes: String(req.body.notes || '').slice(0, 2000) },
    { new: true });
  if (!a) return res.status(404).json({ message: 'Appointment not found' });
  res.json(a);
});
module.exports = router;


