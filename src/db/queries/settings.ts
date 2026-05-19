import { getDB } from '@/db/client';
import type { UserProfile } from '@/types';

export const getUser = async (): Promise<UserProfile | null> => {
  const db = await getDB();
  const r = await db.query<{ value: UserProfile }>('SELECT value FROM settings WHERE key = $1', ['user']);
  return r.rows[0]?.value ?? null;
};

export const saveUser = async (user: UserProfile): Promise<void> => {
  const db = await getDB();
  await db.query(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    ['user', JSON.stringify(user)]
  );
};

export const getSetting = async <T = unknown>(key: string): Promise<T | null> => {
  const db = await getDB();
  const r = await db.query<{ value: T }>('SELECT value FROM settings WHERE key = $1', [key]);
  return r.rows[0]?.value ?? null;
};

export const saveSetting = async (key: string, value: unknown): Promise<void> => {
  const db = await getDB();
  await db.query(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, JSON.stringify(value)]
  );
};
