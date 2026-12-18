const { Schema, model } = require('mongoose');
module.exports = model('Ticket', new Schema({
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, maxlength: 150 },
  subject: { type: String, required: true, maxlength: 150 },
  message: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ['Open', 'Closed'], default: 'Open' },
}, { timestamps: true }));
