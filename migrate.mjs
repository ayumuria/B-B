import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbPath = process.env.DB_PATH || "./data/bbgames.sqlite";
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.exec("CREATE TABLE IF NOT EXISTS _bb_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");

const dir = path.resolve("drizzle");
const files = fs.readdirSync(dir).filter(name => /^000[0-9]_.*\\.sql$/.test(name)).sort();
for (const name of files) {
  if (db.prepare("SELECT 1 FROM _bb_migrations WHERE name = ?").get(name)) continue;
  const sql = fs.readFileSync(path.join(dir, name), "utf8");
  const statements = sql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);
  const apply = db.transaction(() => {
    for (const statement of statements) db.exec(statement);
    db.prepare("INSERT INTO _bb_migrations(name) VALUES (?)").run(name);
  });
  apply();
  console.log("Applied", name);
}
db.close();
