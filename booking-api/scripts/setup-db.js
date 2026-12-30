// Creates the tables and demo data in DATABASE_URL.   --reset also deletes all bookings.
import { pool } from '../src/db/index.js';
import { setupDatabase } from '../src/db/setup.js';

const reset = process.argv.includes('--reset');
const done = await setupDatabase({ reset });
console.log(`Database ready: ${done.users} users, ${done.resources} resources${reset ? ', bookings cleared' : ''}.`);
await pool.end();
