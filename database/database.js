const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const databaseDir = __dirname;
const databasePath = path.join(databaseDir, 'hr_portal.db');
let db;

function initializeDatabase() {
  fs.mkdirSync(databaseDir, { recursive: true });
  db = new Database(databasePath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  const schema = fs.readFileSync(path.join(databaseDir, 'schema.sql'), 'utf8');
  db.exec(schema);

  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@example.com');
  if (!admin) {
    const password = bcrypt.hashSync('admin123', 12);
    db.prepare(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)'
    ).run('Administrator', 'admin@example.com', password, 'admin');
  }

  return db;
}

function getDatabase() {
  if (!db) return initializeDatabase();
  return db;
}

module.exports = { initializeDatabase, getDatabase, databasePath };
