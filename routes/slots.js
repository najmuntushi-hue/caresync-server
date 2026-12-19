const router = require('express').Router();
const Slot = require('../models/Slot');
const auth = require('../middleware/auth');

router.get('/', async (req, res) => {
  res.json(await Slot.find({ doctorId: String(req.query.doctorId), booked: false }).sort({ date: 1, start: 1 }));
});

router.post('/', auth('operator'), async (req, res) => {
  if (!req.user.verified) return res.status(403).json({ message: 'Waiting for admin verification' });
  const { date, start, end, fee, mode } = req.body;
  if (!(start < end)) return res.status(400).json({ message: 'End time must be after start time' });
  const doctorId = req.user._id;
  const clash = await Slot.exists({ doctorId, date: String(date), start: { $lt: String(end) }, end: { $gt: String(start) } });
  if (clash) return res.status(409).json({ message: 'This overlaps another slot' });
  res.status(201).json(await Slot.create({ doctorId, doctorName: req.user.name, clinic: req.user.clinic, date, start, end, fee, mode }));
});

router.delete('/:id', auth('operator'), async (req, res) => {
  const slot = await Slot.findOneAndDelete({ _id: req.params.id, doctorId: req.user._id, booked: false });
  if (!slot) return res.status(404).json({ message: 'Open slot not found' });
  res.json({ message: 'Slot removed' });
});
router.patch('/:id', auth('operator'), async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.id, doctorId: req.user._id, booked: false });
  if (!slot) return res.status(404).json({ message: 'Open slot not found' });
  const date = String(req.body.date ?? slot.date);
  const start = String(req.body.start ?? slot.start);
  const end = String(req.body.end ?? slot.end);
  if (!(start < end)) return res.status(400).json({ message: 'End time must be after start time' });
  const clash = await Slot.exists({ _id: { $ne: slot._id }, doctorId: slot.doctorId, date, start: { $lt: end }, end: { $gt: start } });
  if (clash) return res.status(409).json({ message: 'This overlaps another slot' });
  Object.assign(slot, { date, start, end, fee: req.body.fee ?? slot.fee, mode: req.body.mode ?? slot.mode });
  await slot.save();
  res.json(slot);
});
module.exports = router;

