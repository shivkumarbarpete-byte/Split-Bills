// Seed script: inserts/updates 8 demo users with password "password123" (idempotent upsert by email).
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

const DEMO_USERS = [
  { name: 'Amit', email: 'amit@example.com' },
  { name: 'Riya', email: 'riya@example.com' },
  { name: 'Rahul', email: 'rahul@example.com' },
  { name: 'Neha', email: 'neha@example.com' },
  { name: 'Karan', email: 'karan@example.com' },
  { name: 'Pooja', email: 'pooja@example.com' },
  { name: 'Sneha', email: 'sneha@example.com' },
  { name: 'Vikram', email: 'vikram@example.com' },
];

(async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing in backend/.env');
    }
    await mongoose.connect(process.env.MONGO_URI);
    const password = await bcrypt.hash('password123', 10);

    // Upsert by email so re-running seed never creates duplicates and keeps existing user IDs/groups intact
    for (const u of DEMO_USERS) {
      await User.findOneAndUpdate(
        { email: u.email },
        { name: u.name, email: u.email, password },
        { upsert: true, returnDocument: 'after' }
      );
    }

    const names = DEMO_USERS.map((u) => u.name).join(', ');
    console.log(`Seeded ${DEMO_USERS.length} users (${names} | password: password123)`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
