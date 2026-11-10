import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { runMigrations, runSeed } from '@knowledgecore/db';
import { buildApp } from '../src/app.js';
import { unlinkSync, existsSync } from 'node:fs';

const TEST_API_DB = 'test-api-crud.db';

describe('KnowledgeCore Agent-Ready RESTful API [F3-API Full CRUD]', () => {
  let app: ReturnType<typeof buildApp>;

  beforeAll(async () => {
    if (existsSync(TEST_API_DB)) {
      try { unlinkSync(TEST_API_DB); } catch {}
    }
    await runMigrations(TEST_API_DB);
    await runSeed(TEST_API_DB);
    app = buildApp(TEST_API_DB);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    if (existsSync(TEST_API_DB)) {
      try { unlinkSync(TEST_API_DB); } catch {}
    }
  });

  describe('CRUD Completo: Sources (Fuentes de Aprendizaje)', () => {
    let createdId: string;

    it('POST /sources -> Crea fuente', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/sources',
        payload: {
          name: 'Curso Docker & Kubernetes',
          type: 'course',
          providerOrPlatform: 'Udemy',
          estimatedHours: 20,
        },
      });
      expect(res.statusCode).toBe(201);
      const json = res.json();
      createdId = json.id;
      expect(createdId).toBeDefined();
    });

    it('GET /sources/:id -> Lee fuente', async () => {
      const res = await app.inject({ method: 'GET', url: `/api/v1/sources/${createdId}` });
      expect(res.statusCode).toBe(200);
      expect(res.json().name).toBe('Curso Docker & Kubernetes');
    });

    it('PUT /sources/:id -> Actualiza fuente', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/api/v1/sources/${createdId}`,
        payload: { name: 'Curso Docker & Kubernetes - PRO' },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().name).toBe('Curso Docker & Kubernetes - PRO');
    });

    it('DELETE /sources/:id -> Elimina fuente (204)', async () => {
      const res = await app.inject({ method: 'DELETE', url: `/api/v1/sources/${createdId}` });
      expect(res.statusCode).toBe(204);

      // Confirmar que ya no existe (404)
      const check = await app.inject({ method: 'GET', url: `/api/v1/sources/${createdId}` });
      expect(check.statusCode).toBe(404);
    });
  });

  describe('CRUD Completo: Subjects (Materias / Módulos)', () => {
    let createdSubId: string;

    it('POST /subjects -> Crea materia', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v1/subjects',
        payload: {
          sourceId: 'deg-software-eng',
          name: 'Inteligencia Artificial y Machine Learning',
          code: 'INF-405',
          credits: 4,
          period: 'Semestre IV',
        },
      });
      expect(res.statusCode).toBe(201);
      createdSubId = res.json().id;
    });

    it('GET /subjects?sourceId=... -> Lista materias por fuente', async () => {
      const res = await app.inject({ method: 'GET', url: '/api/v1/subjects?sourceId=deg-software-eng' });
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.json())).toBe(true);
      expect(res.json().length).toBeGreaterThanOrEqual(1);
    });

    it('PUT /subjects/:id -> Actualiza materia', async () => {
      const res = await app.inject({
        method: 'PUT',
        url: `/api/v1/subjects/${createdSubId}`,
        payload: { instructor: 'Dr. Yann LeCun' },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().instructor).toBe('Dr. Yann LeCun');
    });

    it('DELETE /subjects/:id -> Elimina materia', async () => {
      const res = await app.inject({ method: 'DELETE', url: `/api/v1/subjects/${createdSubId}` });
      expect(res.statusCode).toBe(204);
    });
  });

  describe('CRUD Completo: Deliverables, Classes & Flashcards', () => {
    it('Flujo completo CRUD de Entregables', async () => {
      // 1. Crear
      const postRes = await app.inject({
        method: 'POST',
        url: '/api/v1/deliverables',
        payload: {
          subjectId: 'sub-prog-avanzada',
          title: 'Laboratorio de Microservicios',
          type: 'project',
          weightPercentage: 10.0,
          dueDate: '2026-11-28 23:59',
        },
      });
      expect(postRes.statusCode).toBe(201);
      const delId = postRes.json().id;

      // 2. Modificar
      const putRes = await app.inject({
        method: 'PUT',
        url: `/api/v1/deliverables/${delId}`,
        payload: { title: 'Laboratorio de Microservicios con Fastify' },
      });
      expect(putRes.statusCode).toBe(200);
      expect(putRes.json().title).toBe('Laboratorio de Microservicios con Fastify');

      // 3. Eliminar
      const delRes = await app.inject({ method: 'DELETE', url: `/api/v1/deliverables/${delId}` });
      expect(delRes.statusCode).toBe(204);
    });

    it('Flujo completo CRUD de Flashcards', async () => {
      // 1. Crear
      const postRes = await app.inject({
        method: 'POST',
        url: '/api/v1/flashcards',
        payload: {
          classId: 'cls-clean-code-01',
          question: '¿Qué es REST?',
          answer: 'Representational State Transfer, estilo de arquitectura para sistemas hipermedia.',
        },
      });
      expect(postRes.statusCode).toBe(201);
      const cardId = postRes.json().id;

      // 2. Modificar
      const putRes = await app.inject({
        method: 'PUT',
        url: `/api/v1/flashcards/${cardId}`,
        payload: { masteryLevel: 2 },
      });
      expect(putRes.statusCode).toBe(200);
      expect(putRes.json().masteryLevel).toBe(2);

      // 3. Eliminar
      const delRes = await app.inject({ method: 'DELETE', url: `/api/v1/flashcards/${cardId}` });
      expect(delRes.statusCode).toBe(204);
    });
  });
});
