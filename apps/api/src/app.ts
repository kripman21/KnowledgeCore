import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { createDatabase } from '@knowledgecore/db';
import {
  KnowledgeSourceService,
  AcademicService,
  StudyService,
  DashboardService,
  ValidationError,
  NotFoundError,
  InvalidStateTransitionError,
  DeliverableWeightExceededError,
} from '@knowledgecore/core';

export function buildApp(dbPath: string = 'knowledgecore.db') {
  const app = Fastify({ logger: false });

  // 1. CORS
  app.register(cors, { origin: true });

  // 2. Swagger / OpenAPI Documentation
  app.register(swagger, {
    openapi: {
      info: {
        title: 'KnowledgeCore Agent-Ready RESTful API',
        description: 'Complete CRUD RESTful API with structured OpenAPI contract designed for AI Agent integration and Academic Management.',
        version: '1.0.0',
      },
      servers: [{ url: 'http://localhost:3001' }],
    },
  });

  app.register(swaggerUi, {
    routePrefix: '/docs',
  });

  // 3. Inyección de Servicios POO
  const { db } = createDatabase(dbPath);
  const sourceService = new KnowledgeSourceService(db);
  const academicService = new AcademicService(db);
  const studyService = new StudyService(db);
  const dashboardService = new DashboardService(db);

  // 4. Manejador Global de Errores (RFC 9457 Problem Details)
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ValidationError) {
      return reply.status(400).send({
        type: 'https://knowledgecore.local/errors/validation-error',
        title: 'Bad Request',
        status: 400,
        detail: error.message,
        code: error.code,
      });
    }

    if (error instanceof NotFoundError) {
      return reply.status(404).send({
        type: 'https://knowledgecore.local/errors/not-found',
        title: 'Not Found',
        status: 404,
        detail: error.message,
        code: error.code,
      });
    }

    if (error instanceof InvalidStateTransitionError || error instanceof DeliverableWeightExceededError) {
      return reply.status(409).send({
        type: 'https://knowledgecore.local/errors/conflict',
        title: 'Conflict',
        status: 409,
        detail: error.message,
        code: error.code,
      });
    }

    const errMessage = error instanceof Error ? error.message : 'Ha ocurrido un error inesperado.';
    reply.status(500).send({
      type: 'https://knowledgecore.local/errors/internal-server-error',
      title: 'Internal Server Error',
      status: 500,
      detail: errMessage,
    });
  });

  // 5. Rutas RESTful CRUD /api/v1
  app.register(async (api) => {
    
    // ==========================================
    // RECURSO 1: SOURCES (Fuentes de Conocimiento)
    // ==========================================
    api.get('/sources', async (req) => {
      const { type } = req.query as { type?: any };
      const list = await sourceService.list(type);
      return list.map(item => item.toSnapshot());
    });

    api.get('/sources/:id', async (req) => {
      const { id } = req.params as { id: string };
      const source = await sourceService.getById(id);
      return source.toSnapshot();
    });

    api.post('/sources', async (req, reply) => {
      const created = await sourceService.create(req.body as any);
      reply.status(201).send(created.toSnapshot());
    });

    api.put('/sources/:id', async (req) => {
      const { id } = req.params as { id: string };
      const updated = await sourceService.update(id, req.body as any);
      return updated.toSnapshot();
    });

    api.delete('/sources/:id', async (req, reply) => {
      const { id } = req.params as { id: string };
      await sourceService.delete(id);
      reply.status(204).send();
    });

    api.post('/sources/:id/transition', async (req) => {
      const { id } = req.params as { id: string };
      const { status } = req.body as { status: any };
      const updated = await sourceService.updateStatus(id, status);
      return updated.toSnapshot();
    });

    // ==========================================
    // RECURSO 2: SUBJECTS (Materias y Módulos)
    // ==========================================
    api.get('/subjects', async (req) => {
      const { sourceId } = req.query as { sourceId?: string };
      return academicService.listSubjects(sourceId);
    });

    api.get('/subjects/:id', async (req) => {
      const { id } = req.params as { id: string };
      return academicService.getSubjectById(id);
    });

    api.post('/subjects', async (req, reply) => {
      const created = await academicService.createSubject(req.body as any);
      reply.status(201).send(created);
    });

    api.put('/subjects/:id', async (req) => {
      const { id } = req.params as { id: string };
      return academicService.updateSubject(id, req.body as any);
    });

    api.delete('/subjects/:id', async (req, reply) => {
      const { id } = req.params as { id: string };
      await academicService.deleteSubject(id);
      reply.status(204).send();
    });

    // ==========================================
    // RECURSO 3: DELIVERABLES (Entregables / Evaluaciones)
    // ==========================================
    api.get('/deliverables', async (req) => {
      const { subjectId } = req.query as { subjectId?: string };
      return academicService.listDeliverables(subjectId);
    });

    api.get('/deliverables/:id', async (req) => {
      const { id } = req.params as { id: string };
      return academicService.getDeliverableById(id);
    });

    api.post('/deliverables', async (req, reply) => {
      const created = await academicService.createDeliverable(req.body as any);
      reply.status(201).send(created);
    });

    api.put('/deliverables/:id', async (req) => {
      const { id } = req.params as { id: string };
      return academicService.updateDeliverable(id, req.body as any);
    });

    api.delete('/deliverables/:id', async (req, reply) => {
      const { id } = req.params as { id: string };
      await academicService.deleteDeliverable(id);
      reply.status(204).send();
    });

    api.post('/deliverables/:id/grade', async (req) => {
      const { id } = req.params as { id: string };
      const { obtainedGrade, feedback } = req.body as { obtainedGrade: number; feedback?: string };
      return academicService.gradeDeliverable({
        deliverableId: id,
        obtainedGrade,
        feedback,
      });
    });

    // ==========================================
    // RECURSO 4: CLASSES (Clases y Apuntes Zen)
    // ==========================================
    api.get('/classes', async (req) => {
      const { subjectId } = req.query as { subjectId?: string };
      return studyService.listClasses(subjectId);
    });

    api.get('/classes/:id', async (req) => {
      const { id } = req.params as { id: string };
      return studyService.getClassById(id);
    });

    api.post('/classes', async (req, reply) => {
      const created = await studyService.createClass(req.body as any);
      reply.status(201).send(created);
    });

    api.put('/classes/:id', async (req) => {
      const { id } = req.params as { id: string };
      return studyService.updateClass(id, req.body as any);
    });

    api.delete('/classes/:id', async (req, reply) => {
      const { id } = req.params as { id: string };
      await studyService.deleteClass(id);
      reply.status(204).send();
    });

    api.put('/classes/:id/notes', async (req) => {
      const { id } = req.params as { id: string };
      const { notesMarkdown } = req.body as { notesMarkdown: string };
      return studyService.updateNotes(id, notesMarkdown);
    });

    // ==========================================
    // RECURSO 5: FLASHCARDS (Tarjetas de Estudio)
    // ==========================================
    api.get('/flashcards', async (req) => {
      const { classId } = req.query as { classId?: string };
      return studyService.listFlashcards(classId);
    });

    api.get('/flashcards/:id', async (req) => {
      const { id } = req.params as { id: string };
      return studyService.getFlashcardById(id);
    });

    api.post('/flashcards', async (req, reply) => {
      const created = await studyService.createFlashcard(req.body as any);
      reply.status(201).send(created);
    });

    api.put('/flashcards/:id', async (req) => {
      const { id } = req.params as { id: string };
      return studyService.updateFlashcard(id, req.body as any);
    });

    api.delete('/flashcards/:id', async (req, reply) => {
      const { id } = req.params as { id: string };
      await studyService.deleteFlashcard(id);
      reply.status(204).send();
    });

    api.put('/flashcards/:id/mastery', async (req) => {
      const { id } = req.params as { id: string };
      const { masteryLevel } = req.body as { masteryLevel: number };
      return studyService.updateMasteryLevel(id, masteryLevel);
    });

    // ==========================================
    // RECURSO 6: DASHBOARD OVERVIEW & KPIS
    // ==========================================
    api.get('/dashboard/overview', async () => {
      return dashboardService.getGlobalOverview();
    });

  }, { prefix: '/api/v1' });

  return app;
}
