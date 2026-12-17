require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await User.updateOne(
    { email: process.env.ADMIN_EMAIL },
    { name: 'CareSync Admin', role: 'admin', password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) },
    { upsert: true });
  console.log('Admin ready');
  await mongoose.disconnect();
})();
