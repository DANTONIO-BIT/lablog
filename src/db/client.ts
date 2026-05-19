import { PGlite } from '@electric-sql/pglite';

let _db: PGlite | null = null;

export const getDB = async (): Promise<PGlite> => {
  if (_db) return _db;
  // idb:// persists to IndexedDB — data stays on device, no server
  _db = new PGlite('idb://lablog-v2');
  await _db.waitReady;
  await runMigrations(_db);
  return _db;
};

const runMigrations = async (db: PGlite) => {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value JSONB NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id          SERIAL PRIMARY KEY,
      name        TEXT NOT NULL,
      norm        TEXT NOT NULL CHECK (norm IN ('GLP','GMP','ISO')),
      norms       JSONB DEFAULT '["GLP"]',
      description TEXT DEFAULT '',
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS entries (
      id           SERIAL PRIMARY KEY,
      project_id   INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      project_name TEXT NOT NULL,
      norm         TEXT NOT NULL,
      norms        JSONB DEFAULT '["GLP"]',
      entry_num    TEXT NOT NULL,
      date         TIMESTAMPTZ NOT NULL,
      author       TEXT NOT NULL,
      author_title TEXT DEFAULT '',
      title        TEXT DEFAULT '',
      objective    TEXT DEFAULT '',
      materials    JSONB DEFAULT '[]',
      equipment    JSONB DEFAULT '[]',
      env          JSONB DEFAULT '{}',
      procedure    TEXT DEFAULT '',
      observations TEXT DEFAULT '',
      deviations   TEXT DEFAULT '',
      conclusions  TEXT DEFAULT '',
      refs         TEXT DEFAULT '',
      batch        TEXT DEFAULT '',
      product_code TEXT DEFAULT '',
      operator     TEXT DEFAULT '',
      verifier     TEXT DEFAULT '',
      mfg_step     TEXT DEFAULT '',
      doc_num      TEXT DEFAULT '',
      process_ref  TEXT DEFAULT '',
      revision     TEXT DEFAULT '',
      nc_ref       TEXT DEFAULT '',
      checklist    JSONB DEFAULT '{}',
      images       JSONB DEFAULT '[]',
      signed       BOOLEAN DEFAULT FALSE,
      signed_at    TIMESTAMPTZ,
      hash         TEXT DEFAULT '',
      created_at   TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // Add norms column to existing tables (no-op if already present)
  await db.exec(`
    DO $$ BEGIN
      ALTER TABLE projects ADD COLUMN norms JSONB DEFAULT '["GLP"]';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
    DO $$ BEGIN
      ALTER TABLE entries ADD COLUMN norms JSONB DEFAULT '["GLP"]';
    EXCEPTION WHEN duplicate_column THEN NULL;
    END $$;
  `);
};
