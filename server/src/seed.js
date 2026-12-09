require('dotenv').config();

const connectDB = require('./config/db');
const Organization = require('./models/Organization');
const mongoose = require('mongoose');

// Simple idempotent seed script for local testing (1 demo org + 1 admin)
async function seed() {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI in .env');
    process.exit(1);
  }

  await connectDB();

  const demoEmail = 'demo@eventplatform.local';
  const existingOrg = await Organization.findOne({ email: demoEmail });
  if (!existingOrg) {
    await Organization.create({
      name: 'Demo Tech Club',
      email: demoEmail,
      phone: '9876543210',
      password: 'Password123',
      description: 'Demo organization for local development and testing.',
      role: 'org',
    });
    console.log('Created demo organization:', demoEmail);
  } else {
    console.log('Demo organization already exists:', demoEmail);
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@eventplatform.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin12345';
  const existingAdmin = await Organization.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await Organization.create({
      name: 'Platform Admin',
      email: adminEmail,
      phone: '9999999999',
      password: adminPassword,
      description: 'Platform administrator account.',
      role: 'admin',
    });
    console.log('Created admin account:', adminEmail);
  } else {
    console.log('Admin account already exists:', adminEmail);
  }

  await mongoose.disconnect();
  console.log('Seed finished.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
