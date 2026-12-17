const { Schema, model } = require('mongoose');
const time = { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ };
const schema = new Schema({
  doctorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  doctorName: String,
  clinic: String,
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  start: time,
  end: time,
  fee: { type: Number, required: true, min: 0 },
  mode: { type: String, enum: ['In-Person', 'Online'], required: true },
  booked: { type: Boolean, default: false },
});
schema.index({ doctorId: 1, date: 1, start: 1 }, { unique: true });
module.exports = model('Slot', schema);
