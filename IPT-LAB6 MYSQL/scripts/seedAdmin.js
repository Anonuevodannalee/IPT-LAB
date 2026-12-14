require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../db');

async function seedAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL || 'admin@lab.com';
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const hashed = await bcrypt.hash(password, 10);

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      console.log('Admin account already exists:', email);
      process.exit(0);
    }

    await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['System Admin', email, hashed, 'admin']
    );

    console.log('✅ Admin account seeded successfully!');
    console.log(`Email: ${email} | Password: ${password}`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding admin:', err.message);
    process.exit(1);
  }
}

seedAdmin();
