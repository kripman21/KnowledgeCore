import { createClient } from '@libsql/client';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

export async function runMigrations(dbPath: string = 'knowledgecore.db') {
  const url = dbPath.startsWith('file:') || dbPath === ':memory:' ? dbPath : `file:${dbPath}`;
  const client = createClient({ url });

  await client.execute('PRAGMA foreign_keys = ON;');

  // Crear tabla de control de migraciones
  await client.execute(`
    CREATE TABLE IF NOT EXISTS __drizzle_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hash TEXT NOT NULL,
      created_at NUMERIC
    );
  `);

  // Localizar la carpeta drizzle buscando en múltiples ubicaciones relativas posibles
  const candidatePaths = [
    join(process.cwd(), 'drizzle'),
    join(process.cwd(), 'packages', 'db', 'drizzle'),
    join(process.cwd(), '..', 'db', 'drizzle'),
    join(process.cwd(), '..', '..', 'packages', 'db', 'drizzle'),
  ];

  let drizzleDir = candidatePaths.find(p => existsSync(p));
  if (!drizzleDir) {
    throw new Error(`No se encontró la carpeta drizzle en ninguna de las rutas: ${candidatePaths.join(', ')}`);
  }

  const sqlFiles = readdirSync(drizzleDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of sqlFiles) {
    const applied = await client.execute({
      sql: 'SELECT 1 FROM __drizzle_migrations WHERE hash = ?',
      args: [file],
    });

    if (applied.rows.length > 0) {
      continue;
    }

    const sqlContent = readFileSync(join(drizzleDir, file), 'utf8');
    const statements = sqlContent
      .split('--> statement-breakpoint')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      let safeStatement = statement
        .replace(/^CREATE TABLE `/i, 'CREATE TABLE IF NOT EXISTS `')
        .replace(/^CREATE INDEX `/i, 'CREATE INDEX IF NOT EXISTS `');
      await client.execute(safeStatement);
    }

    await client.execute({
      sql: 'INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)',
      args: [file, Date.now()],
    });
  }

  return client;
}

if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  runMigrations().then(() => {
    console.log('✅ Base de datos al día (migraciones aplicadas o verificadas).');
    process.exit(0);
  }).catch((err) => {
    console.error('❌ Error ejecutando migraciones:', err);
    process.exit(1);
  });
}
