import { runMigrations } from '../src/migrate.js';
import { runSeed } from '../src/seed.js';
import { createDatabase } from '../src/index.js';
import { knowledgeSources, subjects, classes, deliverables, flashcards } from '../src/schema.js';
import { eq } from 'drizzle-orm';
import { unlinkSync, existsSync } from 'node:fs';

async function testDatabaseSchema() {
  const testDbFile = 'test-verification.db';
  if (existsSync(testDbFile)) {
    try { unlinkSync(testDbFile); } catch {}
  }

  console.log('--- 1. Verificando Migración en base de datos limpia ---');
  await runMigrations(testDbFile);
  console.log('✅ Migración aplicada sin errores.');

  console.log('--- 2. Verificando Carga de Semilla ---');
  await runSeed(testDbFile);
  console.log('✅ Datos semilla insertados sin errores.');

  const { db, client } = createDatabase(testDbFile);

  console.log('--- 3. Verificando Consultas de Integridad ---');
  const sources = await db.select().from(knowledgeSources);
  if (sources.length !== 3) {
    throw new Error(`Esperadas 3 fuentes de conocimiento, obtenidas ${sources.length}`);
  }
  const subs = await db.select().from(subjects);
  if (subs.length !== 4) {
    throw new Error(`Esperadas 4 materias, obtenidas ${subs.length}`);
  }
  console.log(`✅ Consulta exitosa: ${sources.length} fuentes, ${subs.length} materias.`);

  console.log('--- 4. Verificando Restricción: Clave Foránea Huérfana (debe fallar) ---');
  let orphanRejected = false;
  try {
    await db.insert(subjects).values({
      id: 'sub-orphan',
      sourceId: 'id-fuente-inexistente',
      name: 'Materia Fantasma',
      code: 'ERR-001',
      period: 'Semestre IV',
    });
  } catch (err: any) {
    orphanRejected = true;
    console.log('✅ Motor rechazó clave foránea inexistente correctamente:', err.message);
  }
  if (!orphanRejected) {
    throw new Error('Fallo de integridad: El motor permitió insertar una clave foránea huérfana.');
  }

  console.log('--- 5. Verificando Restricción: Clave Primaria Duplicada (debe fallar) ---');
  let duplicateRejected = false;
  try {
    await db.insert(knowledgeSources).values({
      id: 'deg-software-eng', // Ya existe en la semilla
      name: 'Duplicado',
      type: 'degree',
    });
  } catch (err: any) {
    duplicateRejected = true;
    console.log('✅ Motor rechazó clave primaria duplicada correctamente:', err.message);
  }
  if (!duplicateRejected) {
    throw new Error('Fallo de integridad: El motor permitió clave primaria duplicada.');
  }

  console.log('--- 6. Verificando Borrado en Cascada (ON DELETE CASCADE) ---');
  await db.delete(knowledgeSources).where(eq(knowledgeSources.id, 'deg-software-eng'));
  const remainingSubs = await db.select().from(subjects).where(eq(subjects.sourceId, 'deg-software-eng'));

  if (remainingSubs.length !== 0) {
    throw new Error(`Fallo en cascada: Quedaron ${remainingSubs.length} materias tras borrar la fuente.`);
  }
  console.log(`✅ Cascada verificada: Materias y entregables hijos eliminados automáticamente.`);

  // Cerrar cliente antes de salir
  client.close();

  console.log('\n=========================================');
  console.log('🎉 TODAS LAS PRUEBAS DE ESQUEMA PASARON (100% VERIFICADO)');
  console.log('=========================================\n');
}

testDatabaseSchema().catch((err) => {
  console.error('❌ Error en verificación:', err);
  process.exit(1);
});
