// Database layer — Node's built-in SQLite (node:sqlite). No native deps to build.
// The database file lives in ./data/omnia.db and is created on first boot.

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'omnia.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    unlocked INTEGER NOT NULL DEFAULT 0,        -- 0 = builds free, cannot deploy; 1 = lifetime deploying access paid/unlocked
    gemini_api_key TEXT,                        -- the user's OWN Google Gemini key, from their Settings page
    gemini_model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    title TEXT NOT NULL DEFAULT 'Untitled app',
    prompt TEXT NOT NULL DEFAULT '',            -- the original plain-words description
    html TEXT NOT NULL DEFAULT '',              -- one complete self-contained HTML document
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    role TEXT NOT NULL,                         -- user | builder
    text TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
