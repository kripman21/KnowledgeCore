import { buildApp } from './app.js';
import { resolve } from 'node:path';

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '127.0.0.1';

// Ubicación fija de la base de datos en la raíz del proyecto
const DB_FILE = process.env.DATABASE_URL || resolve(__dirname, '../../../knowledgecore.db');

const app = buildApp(DB_FILE);

app.listen({ port: PORT, host: HOST }, (err, address) => {
  if (err) {
    console.error('Error arrancando servidor Fastify:', err);
    process.exit(1);
  }
  console.log(`🚀 KnowledgeCore API lista en: ${address}`);
  console.log(`📂 Base de datos conectada: ${DB_FILE}`);
  console.log(`📚 Swagger UI disponible en: ${address}/docs`);
});
