const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_PATH = path.join(__dirname, '..', '..', 'data', 'lingoai.db');

let dbInstance = null;

function initDatabase(dbPath = process.env.LINGOAI_DB_PATH || DEFAULT_DB_PATH) {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  // Ensure default local user profile exists
  const existingUser = db.prepare('SELECT id FROM users ORDER BY id ASC LIMIT 1').get();
  if (!existingUser) {
    db.prepare(`
      INSERT INTO users (name, native_language, interface_language, target_language, proficiency_level, learning_goals, daily_goal_minutes, daily_xp_target, onboarding_completed)
      VALUES ('Learner', 'en', 'en', 'es', 'A0', '["daily_conversation"]', 10, 30, 0)
    `).run();
  }

  dbInstance = db;
  return db;
}

function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDatabase,
  getDb,
  closeDatabase
};
