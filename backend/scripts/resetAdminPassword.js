const dotenv = require('dotenv');
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');

dotenv.config();

async function main() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/hrsystem';
  const desired = process.argv[2];
  const generated = crypto.randomBytes(12).toString('base64url');
  const newPassword = desired || generated;

  await mongoose.connect(mongoUri);

  const AUTH_EMAIL = 'admin@hrsystem.com';

  let admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    admin = await User.findOne({ email: AUTH_EMAIL });
  }

  if (!admin) {
    admin = new User({
      name: 'Admin',
      email: AUTH_EMAIL,
      role: 'admin',
      password: newPassword,
    });
    await admin.save();
    console.log('Admin user created.');
  } else {
    admin.password = newPassword; // pre-save hook will hash
    await admin.save();
    console.log('Admin password updated.');
  }

  console.log(`Admin email: ${AUTH_EMAIL}`);
  console.log(`Temporary password: ${newPassword}`);
  console.log('Please log in and change it immediately.');

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Reset failed:', err);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});