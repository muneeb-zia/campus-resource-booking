// A real PostgreSQL server for development, no Docker needed. Keep it running; Ctrl+C stops it.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const dir = fileURLToPath(new URL('../.pgdata', import.meta.url));
const firstRun = !fs.existsSync(`${dir}/PG_VERSION`);
const pg = new EmbeddedPostgres({
  databaseDir: dir, user: 'cui', password: 'cui', port: 5433, persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

if (firstRun) await pg.initialise();
await pg.start();
if (firstRun) await pg.createDatabase('cui_booking_final');
console.log('PostgreSQL ready on postgres://cui:cui@localhost:5433/cui_booking_final');

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await pg.stop(); process.exit(0); });
