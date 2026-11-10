import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { resolve } from 'node:path';
import * as schema from './schema.js';

export * from './schema.js';
export { runMigrations } from './migrate.js';
export { runSeed } from './seed.js';

export function resolveDatabasePath(dbPath?: string): string {
  const envPath = process.env.DATABASE_URL || dbPath;
  if (envPath && (envPath === ':memory:' || envPath.startsWith('file:'))) {
    return envPath;
  }
  
  if (envPath && envPath !== 'knowledgecore.db') {
    return `file:${resolve(process.cwd(), envPath)}`;
  }

  // Localizar la raíz del repositorio buscando pnpm-workspace.yaml
  let currentDir = process.cwd();
  for (let i = 0; i < 4; i++) {
    const candidateDb = resolve(currentDir, 'knowledgecore.db');
    const workspaceFile = resolve(currentDir, 'pnpm-workspace.yaml');
    if (require('node:fs').existsSync(workspaceFile)) {
      return `file:${candidateDb}`;
    }
    const parent = resolve(currentDir, '..');
    if (parent === currentDir) break;
    currentDir = parent;
  }

  return `file:${resolve(process.cwd(), 'knowledgecore.db')}`;
}

export function createDatabase(dbPath?: string) {
  const url = resolveDatabasePath(dbPath);
  const client = createClient({ url });
  
  // Activar foreign keys y WAL en SQLite
  client.execute('PRAGMA foreign_keys = ON;');
  client.execute('PRAGMA journal_mode = WAL;');

  const db = drizzle(client, { schema });
  return { db, client };
}
