// A stand-in for the online database, kept in memory. For development and tests only.
import { readFileSync } from 'node:fs';

export async function localDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  const wrap = (sql, values = []) => ({
    bind: (...next) => wrap(sql, next),
    run: async () => db.prepare(sql).run(...values),
    all: async () => ({ results: db.prepare(sql).all(...values) }),
  });
  return { prepare: (sql) => wrap(sql), batch: (list) => Promise.all(list.map((one) => one.all())) };
}
