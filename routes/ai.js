const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');

router.post('/chat', auth(), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ message: 'AI assistant is not configured' });
  const history = (Array.isArray(req.body.messages) ? req.body.messages : []).slice(-10).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: String(m.text || '').slice(0, 1000) }],
  }));
  while (history.length && history[0].role !== 'user') history.shift();
  if (!history.length || history[history.length - 1].role !== 'user')
    return res.status(400).json({ message: 'Please send a message' });

  const doctors = await User.find({ role: 'operator', verified: true }).select('name department location fee').limit(20);
  const list = doctors.map((d) => `${d.name} (${d.department}, ${d.location}, BDT ${d.fee})`).join('; ') || 'none yet';
  const system = `You are the CareSync health assistant. Give brief, calm first-step triage guidance in plain language.
Recommend one or two departments from: Cardiology, Neurology, Pediatrics, Dermatology, Orthopedics, General Medicine.
Suggest relevant doctors only from this list of CareSync specialists: ${list}.
Do not diagnose and do not prescribe medicines. For emergencies such as chest pain, trouble breathing, stroke signs or heavy bleeding, tell the person to go to the nearest hospital immediately.
End every answer with: This is not a substitute for professional medical advice.`;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: history }),
  });
  const data = await r.json();
  if (!r.ok) {
    console.error('Gemini error:', data.error?.message);
    return res.status(502).json({ message: 'AI service error' });
  }
  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('');
  if (!reply) return res.status(502).json({ message: 'AI gave no answer' });
  res.json({ reply });
});
module.exports = router;

