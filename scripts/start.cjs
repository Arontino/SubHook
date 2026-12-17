const { existsSync } = require('node:fs');
const { execFileSync } = require('node:child_process');

function npm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' });
}

if (!existsSync('node_modules/.package-lock.json')) {
  npm('ci', '--no-audit', '--no-fund');
}
npm('run', 'build');
npm('run', 'db:init');
if (existsSync('backend/.env')) process.loadEnvFile('backend/.env');
require('../backend/dist/main.js');
