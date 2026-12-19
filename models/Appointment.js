const { Schema, model } = require('mongoose');
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
module.exports = model('Appointment', new Schema({
  patientId: ref('User'),
  doctorId: ref('User'),
  slotId: ref('Slot'),
  fee: Number,
  status: { type: String, enum: ['Pending', 'Confirmed', 'In-Progress', 'Completed', 'Cancelled'], default: 'Pending' },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' },
  transactionId: String,
  rating: { type: Number, min: 1, max: 5 },
  symptoms: String,
  prescription: String,
  notes: String,
}, { timestamps: true }));

