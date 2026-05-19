import { getDB } from '@/db/client';
import type { Project, Norm } from '@/types';

interface ProjectRow {
  id: number; name: string; norm: string; norms: unknown;
  description: string; created_at: string;
}

const toProject = (r: ProjectRow): Project => ({
  id: r.id, name: r.name,
  norms: Array.isArray(r.norms) ? (r.norms as Norm[]) : [r.norm as Norm],
  description: r.description, createdAt: r.created_at,
});

export const listProjects = async (): Promise<Project[]> => {
  const db = await getDB();
  const r = await db.query<ProjectRow>('SELECT * FROM projects ORDER BY created_at DESC');
  return r.rows.map(toProject);
};

export const getProject = async (id: number): Promise<Project | null> => {
  const db = await getDB();
  const r = await db.query<ProjectRow>('SELECT * FROM projects WHERE id = $1', [id]);
  return r.rows[0] ? toProject(r.rows[0]) : null;
};

export const createProject = async (name: string, norms: Norm[], description = ''): Promise<number> => {
  const db = await getDB();
  const r = await db.query<{ id: number }>(
    'INSERT INTO projects (name, norm, norms, description) VALUES ($1, $2, $3, $4) RETURNING id',
    [name, norms[0] ?? 'GLP', JSON.stringify(norms), description]
  );
  return r.rows[0].id;
};

export const deleteProject = async (id: number): Promise<void> => {
  const db = await getDB();
  await db.query('DELETE FROM projects WHERE id = $1', [id]);
};

export const countEntries = async (projectId: number): Promise<number> => {
  const db = await getDB();
  const r = await db.query<{ count: string }>('SELECT COUNT(*) as count FROM entries WHERE project_id = $1', [projectId]);
  return parseInt(r.rows[0]?.count ?? '0', 10);
};
