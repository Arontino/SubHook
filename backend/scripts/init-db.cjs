const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { Client } = require('pg');
const { readDatabaseConfig } = require('../config/database.config.cjs');

async function initialize() {
  const { uri, host, port, username, password, database } = readDatabaseConfig();
  const options = uri ? { connectionString: uri } : { host, port, user: username, password, database };
  let client = new Client(options);
  try {
    await client.connect();
  } catch (error) {
    await client.end();
    if (error.code !== '3D000' || database !== 'subhook') throw error;
    const admin = new Client({ ...options, database: 'postgres' });
    try {
      await admin.connect();
      await admin.query('CREATE DATABASE subhook');
    } finally {
      await admin.end();
    }
    client = new Client(options);
    await client.connect();
  }

  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(7284136)');
    const result = await client.query("SELECT to_regclass('public.users') AS existing");
    if (!result.rows[0].existing) {
      await client.query(readFileSync(resolve(__dirname, '../../database/schema.sql'), 'utf8'));
    }
    await client.query('SELECT session_version, reset_digest, reset_expires_at FROM users LIMIT 0');
    await client.query('SELECT logo_file, website FROM services LIMIT 0');
    await client.query('SELECT id FROM support_requests LIMIT 0');
    await client.query('COMMIT');
    console.log('База данных готова');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

initialize().catch(error => {
  console.error('Ошибка подготовки базы данных', error.message);
  process.exitCode = 1;
});
