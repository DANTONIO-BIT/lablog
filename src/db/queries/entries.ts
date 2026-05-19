import { getDB } from '@/db/client';
import type { Entry, EntryDraft, Norm } from '@/types';

interface EntryRow {
  id: number; project_id: number; project_name: string; norm: string; norms: unknown;
  entry_num: string; date: string; author: string; author_title: string;
  title: string; objective: string; materials: unknown; equipment: unknown;
  env: unknown; procedure: string; observations: string; deviations: string;
  conclusions: string; refs: string; batch: string; product_code: string;
  operator: string; verifier: string; mfg_step: string; doc_num: string;
  process_ref: string; revision: string; nc_ref: string; checklist: unknown;
  images: unknown; signed: boolean; signed_at: string | null;
  hash: string; created_at: string;
}

const toEntry = (r: EntryRow): Entry => ({
  id: r.id, projectId: r.project_id, projectName: r.project_name,
  norms: Array.isArray(r.norms) ? (r.norms as Norm[]) : [r.norm as Norm],
  entryNum: r.entry_num, date: r.date, author: r.author, authorTitle: r.author_title,
  title: r.title, objective: r.objective,
  materials: (r.materials as Entry['materials']) ?? [],
  equipment: (r.equipment as Entry['equipment']) ?? [],
  env: (r.env as Entry['env']) ?? { temp: '', hum: '', pressure: '' },
  procedure: r.procedure, observations: r.observations, deviations: r.deviations,
  conclusions: r.conclusions, references: r.refs, batch: r.batch,
  productCode: r.product_code, operator: r.operator, verifier: r.verifier,
  mfgStep: r.mfg_step, docNum: r.doc_num, processRef: r.process_ref,
  revision: r.revision, ncRef: r.nc_ref,
  checklist: (r.checklist as Entry['checklist']) ?? {},
  images: (r.images as string[]) ?? [],
  signed: r.signed, signedAt: r.signed_at, hash: r.hash, createdAt: r.created_at,
});

export const listEntries = async (projectId: number): Promise<Entry[]> => {
  const db = await getDB();
  const r = await db.query<EntryRow>(
    'SELECT * FROM entries WHERE project_id = $1 ORDER BY date DESC', [projectId]
  );
  return r.rows.map(toEntry);
};

export const getEntry = async (id: number): Promise<Entry | null> => {
  const db = await getDB();
  const r = await db.query<EntryRow>('SELECT * FROM entries WHERE id = $1', [id]);
  return r.rows[0] ? toEntry(r.rows[0]) : null;
};

export const createEntry = async (d: EntryDraft): Promise<number> => {
  const db = await getDB();
  const r = await db.query<{ id: number }>(
    `INSERT INTO entries (
      project_id, project_name, norm, norms, entry_num, date, author, author_title,
      title, objective, materials, equipment, env, procedure, observations,
      deviations, conclusions, refs, batch, product_code, operator, verifier,
      mfg_step, doc_num, process_ref, revision, nc_ref,
      checklist, images, signed, signed_at, hash
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,
      $18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32
    ) RETURNING id`,
    [
      d.projectId, d.projectName, d.norms[0] ?? 'GLP', JSON.stringify(d.norms),
      d.entryNum, d.date, d.author, d.authorTitle,
      d.title, d.objective, JSON.stringify(d.materials), JSON.stringify(d.equipment),
      JSON.stringify(d.env), d.procedure, d.observations, d.deviations, d.conclusions,
      d.references, d.batch, d.productCode, d.operator, d.verifier, d.mfgStep,
      d.docNum, d.processRef, d.revision, d.ncRef, JSON.stringify(d.checklist),
      JSON.stringify(d.images), d.signed, d.signedAt, d.hash,
    ]
  );
  return r.rows[0].id;
};

export const searchEntries = async (q: string): Promise<Entry[]> => {
  const db = await getDB();
  const like = `%${q.toLowerCase()}%`;
  const r = await db.query<EntryRow>(
    `SELECT * FROM entries WHERE
      LOWER(title) LIKE $1 OR LOWER(observations) LIKE $1 OR
      LOWER(procedure) LIKE $1 OR LOWER(entry_num) LIKE $1
     ORDER BY date DESC LIMIT 50`,
    [like]
  );
  return r.rows.map(toEntry);
};

export const exportAll = async () => {
  const db = await getDB();
  const projects = await db.query('SELECT * FROM projects ORDER BY id');
  const entries = await db.query('SELECT * FROM entries ORDER BY id');
  const settings = await db.query('SELECT * FROM settings');
  return { projects: projects.rows, entries: entries.rows, settings: settings.rows, exported: new Date().toISOString() };
};

export const importAll = async (data: { projects: unknown[]; entries: unknown[]; settings?: unknown[] }) => {
  const db = await getDB();
  if (data.projects?.length) {
    for (const p of data.projects as Record<string, unknown>[]) {
      const pNorms = Array.isArray(p.norms) ? p.norms : [p.norm ?? 'GLP'];
      await db.query(
        `INSERT INTO projects (id, name, norm, norms, description, created_at)
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO UPDATE
         SET name=EXCLUDED.name, norm=EXCLUDED.norm, norms=EXCLUDED.norms, description=EXCLUDED.description`,
        [p.id, p.name, pNorms[0], JSON.stringify(pNorms), p.description ?? '', p.created_at ?? p.createdAt ?? new Date().toISOString()]
      );
    }
  }
  if (data.entries?.length) {
    for (const e of data.entries as Record<string, unknown>[]) {
      const entry = e as unknown as EntryRow;
      await db.query(
        `INSERT INTO entries (id, project_id, project_name, norm, entry_num, date,
          author, author_title, title, objective, materials, equipment, env,
          procedure, observations, deviations, conclusions, refs,
          batch, product_code, operator, verifier, mfg_step, doc_num,
          process_ref, revision, nc_ref, checklist, images, signed, signed_at, hash, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,
                 $19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33)
         ON CONFLICT (id) DO NOTHING`,
        [
          entry.id, entry.project_id ?? (e as Record<string,unknown>).projectId,
          entry.project_name ?? (e as Record<string,unknown>).projectName,
          entry.norm, entry.entry_num ?? (e as Record<string,unknown>).entryNum,
          entry.date, entry.author, entry.author_title ?? (e as Record<string,unknown>).authorTitle ?? '',
          entry.title, entry.objective,
          typeof entry.materials === 'string' ? entry.materials : JSON.stringify(entry.materials ?? []),
          typeof entry.equipment === 'string' ? entry.equipment : JSON.stringify(entry.equipment ?? []),
          typeof entry.env === 'string' ? entry.env : JSON.stringify(entry.env ?? {}),
          entry.procedure, entry.observations, entry.deviations, entry.conclusions,
          entry.refs ?? (e as Record<string,unknown>).references ?? '',
          entry.batch, entry.product_code ?? (e as Record<string,unknown>).productCode ?? '',
          entry.operator, entry.verifier,
          entry.mfg_step ?? (e as Record<string,unknown>).mfgStep ?? '',
          entry.doc_num ?? (e as Record<string,unknown>).docNum ?? '',
          entry.process_ref ?? (e as Record<string,unknown>).processRef ?? '',
          entry.revision ?? '', entry.nc_ref ?? (e as Record<string,unknown>).ncRef ?? '',
          typeof entry.checklist === 'string' ? entry.checklist : JSON.stringify(entry.checklist ?? {}),
          typeof entry.images === 'string' ? entry.images : JSON.stringify(entry.images ?? []),
          entry.signed ?? false, entry.signed_at ?? (e as Record<string,unknown>).signedAt ?? null,
          entry.hash ?? '', entry.created_at ?? (e as Record<string,unknown>).createdAt ?? new Date().toISOString(),
        ]
      );
    }
  }
};

export const clearAll = async () => {
  const db = await getDB();
  await db.exec('DELETE FROM entries; DELETE FROM projects;');
};
