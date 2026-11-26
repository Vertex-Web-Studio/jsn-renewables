const path = require('path');
const EmbeddedPostgres = require('embedded-postgres').default;

async function start() {
  const pg = new EmbeddedPostgres({
    databaseDir: path.resolve(__dirname, '../.pgdata'),
    user: 'postgres',
    password: 'postgres',
    port: 5432,
    persistent: true
  });

  try {
    await pg.initialise();
  } catch (_) {
    // Already initialised
  }

  await pg.start();

  try {
    await pg.createDatabase('jsn_renewable_db');
    console.log('Created database jsn_renewable_db');
  } catch (_) {
    // Already exists
  }

  console.log('Local PostgreSQL running on postgresql://postgres:postgres@127.0.0.1:5432/jsn_renewable_db');

  process.on('SIGINT', async () => {
    await pg.stop();
    process.exit(0);
  });
}

start().catch((err) => {
  console.error('Local PG error:', err);
  process.exit(1);
});
