import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'myLocation.sqlite';

const SQL_CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    created_at TEXT NOT NULL
  )
`;

let _db = null;

export default function openDB() {
  if (!_db) {
    _db = SQLite.openDatabaseSync(DATABASE_NAME);

    // Cria a tabela na primeira abertura
    _db.withTransactionSync(() => {
      _db.execSync(SQL_CREATE_TABLE);
    });
  }

  return _db;
}