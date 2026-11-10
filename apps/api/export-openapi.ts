import { buildApp } from './src/app.js';
import { writeFileSync } from 'node:fs';

async function main() {
  const app = buildApp(':memory:');
  await app.ready();

  const swaggerObject = app.swagger();
  writeFileSync('../../docs/api/openapi.json', JSON.stringify(swaggerObject, null, 2), 'utf8');
  console.log('✅ openapi.json exportado correctamente en docs/api/openapi.json');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
