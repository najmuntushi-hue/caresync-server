require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Slot = require('./models/Slot');

const doctors = [
  ['Dr. Farhana Karim', 'dr.farhana@caresync.com', 'Cardiology', 'Dhaka', 'Heart Care Centre', 1200],
  ['Dr. Mahbub Alam', 'dr.mahbub@caresync.com', 'Cardiology', 'Chattogram', 'Coastal Heart Clinic', 1000],
  ['Dr. Sabrina Islam', 'dr.sabrina@caresync.com', 'Neurology', 'Dhaka', 'NeuroLife Clinic', 1300],
  ['Dr. Imran Hossain', 'dr.imran@caresync.com', 'Neurology', 'Rajshahi', 'Brain and Spine Care', 900],
  ['Dr. Tasnim Akter', 'dr.tasnim@caresync.com', 'Pediatrics', 'Sylhet', 'Happy Kids Clinic', 700],
  ['Dr. Rafiq Ahmed', 'dr.rafiq@caresync.com', 'Pediatrics', 'Khulna', 'Little Stars Child Care', 600],
  ['Dr. Nabila Rahman', 'dr.nabila@caresync.com', 'Dermatology', 'Dhaka', 'Glow Skin Clinic', 900],
  ['Dr. Shahriar Kabir', 'dr.shahriar@caresync.com', 'Dermatology', 'Sylhet', 'ClearSkin Centre', 800],
  ['Dr. Kamal Uddin', 'dr.kamal@caresync.com', 'Orthopedics', 'Rajshahi', 'Bone and Joint Care', 1100],
  ['Dr. Jesmin Sultana', 'dr.jesmin@caresync.com', 'Orthopedics', 'Dhaka', 'Ortho Plus Clinic', 1000],
  ['Dr. Anwar Hossain', 'dr.anwar@caresync.com', 'General Medicine', 'Sirajganj', 'Town Health Clinic', 500],
  ['Dr. Mitu Begum', 'dr.mitu@caresync.com', 'General Medicine', 'Chattogram', 'Family Care Clinic', 500],
];
const times = [['10:00', '10:30'], ['11:00', '11:30'], ['17:00', '17:30']];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const password = await bcrypt.hash('Doctor@1234', 10);
  let slotCount = 0;
  for (const [i, [name, email, department, location, clinic, fee]] of doctors.entries()) {
    await User.updateOne({ email }, {
      $setOnInsert: { name, email, password, role: 'operator', department, location, clinic, fee, verified: true, regNo: `DEMO-${String(i + 1).padStart(4, '0')}` },
    }, { upsert: true });
    const doctor = await User.findOne({ email });
    for (let d = 1; d <= 7; d++) {
      const date = new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
      for (const [j, [start, end]] of times.entries()) {
        const r = await Slot.updateOne({ doctorId: doctor._id, date, start }, {
          $setOnInsert: { doctorName: name, clinic, end, fee, mode: (d + j) % 2 ? 'Online' : 'In-Person', booked: false },
        }, { upsert: true });
        if (r.upsertedCount) slotCount++;
      }
    }
  }
  console.log(`Doctors ready: ${doctors.length}, new slots: ${slotCount}`);
  await mongoose.disconnect();
})();
