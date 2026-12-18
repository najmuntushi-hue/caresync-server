const router = require('express').Router();
const Ticket = require('../models/Ticket');

router.post('/', async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!/^\S+@\S+\.\S+$/.test(String(email))) return res.status(400).json({ message: 'Please enter a valid email' });
  await Ticket.create({ name, email, subject, message });
  res.status(201).json({ message: 'Your message has been received' });
});
module.exports = router;
