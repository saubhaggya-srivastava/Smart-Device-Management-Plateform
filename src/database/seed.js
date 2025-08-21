const pool = require('./config');
const bcrypt = require('bcryptjs');

const seedData = async () => {
  try {
    // Create sample user
    const hashedPassword = await bcrypt.hash('SecurePass123', 10);
    const userResult = await pool.query(`
      INSERT INTO users (name, email, password, role) 
      VALUES ($1, $2, $3, $4) 
      ON CONFLICT (email) DO NOTHING 
      RETURNING id
    `, ['John Doe', 'john@example.com', hashedPassword, 'user']);

    if (userResult.rows.length > 0) {
      const userId = userResult.rows[0].id;
      
      // Create sample devices
      await pool.query(`
        INSERT INTO devices (name, type, status, owner_id) 
        VALUES 
          ($1, $2, $3, $4),
          ($5, $6, $7, $4)
        ON CONFLICT DO NOTHING
      `, ['Living Room Light', 'light', 'active', userId, 'Smart Meter', 'meter', 'active']);

      console.log('Sample data seeded successfully');
    } else {
      console.log('Sample user already exists, skipping seed');
    }
  } catch (error) {
    console.error('Error seeding data:', error);
    throw error;
  }
};

const runSeed = async () => {
  try {
    await seedData();
    console.log('Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  runSeed();
}

module.exports = { seedData };

