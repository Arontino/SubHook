const connectionKeys = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];

function readDatabaseConfig(env = process.env) {
  const dialect = env.DB_DIALECT || 'postgres';
  if (dialect !== 'postgres') {
    throw new Error('Укажите DB_DIALECT=postgres в backend/.env');
  }

  if (env.DATABASE_URL && !connectionKeys.some(key => env[key] !== undefined)) {
    return { dialect, uri: env.DATABASE_URL };
  }

  const { DB_HOST: host, DB_USER: username, DB_PASSWORD: password, DB_NAME: database } = env;
  if (!host || !username || !database) {
    throw new Error('Укажите DB_HOST, DB_USER и DB_NAME в backend/.env');
  }

  const port = Number(env.DB_PORT ?? 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Укажите DB_PORT от 1 до 65535 в backend/.env');
  }

  return { dialect, host, port, username, password, database };
}

module.exports = { readDatabaseConfig };
