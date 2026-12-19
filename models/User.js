const { Schema, model } = require('mongoose');
module.exports = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['patient', 'operator', 'admin'], default: 'patient' },
  image: String,
  bio: String,
  regNo: String,
  phone: String,
  department: String,
  location: String,
  fee: { type: Number, min: 0 },
  clinic: String,
  verified: { type: Boolean, default: false },
  suspended: { type: Boolean, default: false },
  saved: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true }));




