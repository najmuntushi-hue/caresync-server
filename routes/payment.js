const router = require('express').Router();
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

const BASE = 'https://sandbox.sslcommerz.com';
const toClient = (p) => `${process.env.CLIENT_URL}/payment/${p}`;

router.post('/init', auth('patient'), async (req, res) => {
  const { SSLCOMMERZ_STORE_ID: id, SSLCOMMERZ_STORE_PASS: pass, SERVER_URL } = process.env;
  if (process.env.PAYMENT_MODE !== 'demo' && (!id || !pass || !SERVER_URL)) return res.status(503).json({ message: 'Payment is not configured' });
  const a = await Appointment.findOne({ _id: req.body.appointmentId, patientId: req.user._id, status: 'Pending', paymentStatus: 'Unpaid' });
  if (!a) return res.status(404).json({ message: 'Pending unpaid appointment not found' });
  a.transactionId = `CS${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await a.save();
  if (process.env.PAYMENT_MODE === 'demo') return res.json({ url: `${process.env.CLIENT_URL}/payment/demo?tran=${a.transactionId}` });
  const body = new URLSearchParams({
    store_id: id, store_passwd: pass, total_amount: String(a.fee), currency: 'BDT', tran_id: a.transactionId,
    success_url: `${SERVER_URL}/api/payment/success`, fail_url: `${SERVER_URL}/api/payment/fail`, cancel_url: `${SERVER_URL}/api/payment/cancel`,
    cus_name: req.user.name, cus_email: req.user.email, cus_add1: 'Sylhet', cus_city: 'Sylhet', cus_country: 'Bangladesh', cus_phone: '01700000000',
    shipping_method: 'NO', product_name: 'Doctor consultation', product_category: 'Healthcare', product_profile: 'general',
  });
  const r = await fetch(`${BASE}/gwprocess/v4/api.php`, { method: 'POST', body });
  const data = await r.json();
  if (!data.GatewayPageURL) return res.status(502).json({ message: 'Payment gateway error' });
  res.json({ url: data.GatewayPageURL });
});

router.post('/success', async (req, res) => {
  try {
    const query = new URLSearchParams({ val_id: String(req.body.val_id), store_id: process.env.SSLCOMMERZ_STORE_ID, store_passwd: process.env.SSLCOMMERZ_STORE_PASS, format: 'json' });
    const v = await (await fetch(`${BASE}/validator/api/validationserverAPI.php?${query}`)).json();
    const a = await Appointment.findOne({ transactionId: String(req.body.tran_id) });
    if (a && a.status === 'Pending' && ['VALID', 'VALIDATED'].includes(v.status) && v.tran_id === a.transactionId && Number(v.amount) === a.fee) {
      a.paymentStatus = 'Paid';
      a.status = 'Confirmed';
      await a.save();
      return res.redirect(303, toClient('success'));
    }
  } catch (e) { console.error('Payment validation failed:', e.message); }
  res.redirect(303, toClient('fail'));
});

router.post('/fail', (req, res) => res.redirect(303, toClient('fail')));
router.post('/cancel', (req, res) => res.redirect(303, toClient('cancel')));
router.post('/demo/complete', auth('patient'), async (req, res) => {
  if (process.env.PAYMENT_MODE !== 'demo') return res.status(404).json({ message: 'Not found' });
  const a = await Appointment.findOne({ transactionId: String(req.body.tran), patientId: req.user._id, status: 'Pending', paymentStatus: 'Unpaid' });
  if (!a) return res.status(404).json({ message: 'Pending payment not found' });
  const outcome = ['success', 'cancel'].includes(req.body.outcome) ? req.body.outcome : 'fail';
  if (outcome === 'success') {
    a.paymentStatus = 'Paid';
    a.status = 'Confirmed';
    await a.save();
  }
  res.json({ outcome });
});
module.exports = router;

