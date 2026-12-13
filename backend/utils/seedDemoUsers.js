/**
 * Controlled Demonstration Account Provisioning Script
 * Owners:
 * - ROLE 1 — NIVAS (252U1R7089): Startup / DB connection integration
 * - ROLE 2 — BHARGAV (252U1R7087): Controlled lab_staff and admin user creation
 *
 * Usage:
 *   npm run seed
 *
 * Because public registration (/api/auth/register) is strictly restricted to the
 * 'patient' role, this administrative script creates demonstration lab_staff and
 * admin accounts directly in MongoDB Atlas for testing and academic viva demos.
 */

require('dotenv').config();

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

const DEMO_ACCOUNTS = [
  {
    name: 'LG5 Demo Lab Staff',
    email: process.env.DEMO_STAFF_EMAIL || 'labstaff@lg5lab.local',
    password: process.env.DEMO_STAFF_PASSWORD || 'LabStaff@123',
    role: 'lab_staff'
  },
  {
    name: 'LG5 Demo Admin',
    email: process.env.DEMO_ADMIN_EMAIL || 'admin@lg5lab.local',
    password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@123',
    role: 'admin'
  }
];

async function seedDemoUsers() {
  await connectDB();

  for (const account of DEMO_ACCOUNTS) {
    const existing = await User.findOne({ email: account.email.toLowerCase() });
    if (existing) {
      console.log(`Account already exists (${existing.role}): ${existing.email}`);
    } else {
      const created = await User.create(account);
      console.log(`Created ${created.role} account: ${created.email}`);
    }
  }

  await disconnectDB();
}

if (require.main === module) {
  seedDemoUsers()
    .then(() => {
      console.log('Demonstration user provisioning completed.');
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Failed to provision demonstration users:', err.message);
      await disconnectDB();
      process.exit(1);
    });
}

module.exports = {
  DEMO_ACCOUNTS,
  seedDemoUsers
};
