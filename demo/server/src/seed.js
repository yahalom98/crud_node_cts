require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  const email = 'admin@demo.com';
  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    existing.password = await bcrypt.hash('admin123', 10);
    existing.name = 'Demo Admin';
    await existing.save();
    console.log('Updated admin user:', email, '/ password: admin123');
  } else {
    await User.create({
      name: 'Demo Admin',
      email,
      password: await bcrypt.hash('admin123', 10),
      role: 'admin',
    });
    console.log('Created admin user:', email, '/ password: admin123');
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
