import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createDatabase, runMigrations } from '@knowledgecore/db';
import { KnowledgeSourceService } from '../src/sources/source.service.js';
import { AcademicService } from '../src/academic/academic.service.js';
import { StudyService } from '../src/study/study.service.js';
import { DashboardService } from '../src/dashboard/dashboard.service.js';
import {
  ValidationError,
  DeliverableWeightExceededError,
  InvalidStateTransitionError
} from '../src/errors.js';
import { unlinkSync, existsSync } from 'node:fs';

const TEST_DB = 'test-core-business.db';

describe('KnowledgeCore Business Logic Layer [F2-BL]', () => {
  let db: any;
  let client: any;
  let sourceService: KnowledgeSourceService;
  let academicService: AcademicService;
  let studyService: StudyService;
  let dashboardService: DashboardService;

  beforeAll(async () => {
    if (existsSync(TEST_DB)) {
      try { unlinkSync(TEST_DB); } catch {}
    }
    await runMigrations(TEST_DB);
    const dbInstance = createDatabase(TEST_DB);
    db = dbInstance.db;
    client = dbInstance.client;

    sourceService = new KnowledgeSourceService(db);
    academicService = new AcademicService(db);
    studyService = new StudyService(db);
    dashboardService = new DashboardService(db);
  });

  afterAll(() => {
    if (client) {
      client.close();
    }
    if (existsSync(TEST_DB)) {
      try { unlinkSync(TEST_DB); } catch {}
    }
  });

  describe('Módulo 1: Fuentes de Aprendizaje Autónomas (MOD-01)', () => {
    it('debe crear una carrera universitaria con créditos UC requeridos', async () => {
      const degree = await sourceService.create({
        name: 'Ingeniería de Software',
        type: 'degree',
        providerOrPlatform: 'Universidad Nacional',
        totalCredits: 120,
        completedCredits: 30,
      });

      expect(degree.id).toBeDefined();
      expect(degree.type).toBe('degree');
      expect(degree.totalCredits).toBe(120);
      expect(degree.completedCredits).toBe(30);
    });

    it('debe rechazar una carrera universitaria sin créditos UC', async () => {
      await expect(sourceService.create({
        name: 'Carrera Inválida',
        type: 'degree',
        totalCredits: null,
      })).rejects.toThrow(ValidationError);
    });

    it('debe crear un curso de plataforma externa SIN créditos UC', async () => {
      const course = await sourceService.create({
        name: 'Fullstack React & Node',
        type: 'course',
        providerOrPlatform: 'Coursera',
        estimatedHours: 60,
      });

      expect(course.type).toBe('course');
      expect(course.totalCredits).toBeNull();
      expect(course.estimatedHours).toBe(60);
    });

    it('debe rechazar la asignación de créditos UC a un curso o taller', async () => {
      await expect(sourceService.create({
        name: 'Curso Inválido',
        type: 'course',
        totalCredits: 10,
      })).rejects.toThrow(ValidationError);
    });

    it('debe validar la máquina de estados de una fuente', async () => {
      const src = await sourceService.create({
        name: 'Taller de Rust',
        type: 'workshop',
        status: 'planned',
      });

      const active = await sourceService.updateStatus(src.id, 'active');
      expect(active.status).toBe('active');

      await expect(sourceService.updateStatus(src.id, 'planned')).rejects.toThrow(InvalidStateTransitionError);
    });
  });

  describe('Módulo 2 & 3: Materias, Entregables y Recálculo Ponderado (MOD-02 / MOD-03)', () => {
    it('debe rechazar entregables cuya suma de ponderación supere el 100%', async () => {
      const degree = await sourceService.create({
        name: 'Licenciatura de Prueba',
        type: 'degree',
        totalCredits: 100,
      });

      const subject = await academicService.createSubject({
        sourceId: degree.id,
        name: 'Algoritmos I',
        credits: 4,
      });

      // Entregable de 60%
      await academicService.createDeliverable({
        subjectId: subject.id,
        title: 'Parcial 1',
        type: 'exam_midterm',
        weightPercentage: 60.0,
        dueDate: '2026-11-20',
      });

      // Entregable de 50% (suma: 110%) -> debe fallar
      await expect(academicService.createDeliverable({
        subjectId: subject.id,
        title: 'Parcial 2',
        type: 'exam_final',
        weightPercentage: 50.0,
        dueDate: '2026-12-01',
      })).rejects.toThrow(DeliverableWeightExceededError);
    });

    it('debe recalcular la nota acumulada de la materia al calificar entregables', async () => {
      const degree = await sourceService.create({
        name: 'Licenciatura de Prueba 2',
        type: 'degree',
        totalCredits: 100,
      });

      const subject = await academicService.createSubject({
        sourceId: degree.id,
        name: 'Sistemas Operativos',
        credits: 4,
        minPassingGrade: 50.0,
      });

      // Entregable 1: 40% peso. Nota: 100 / 100 -> Aporta 40 pts
      const del1 = await academicService.createDeliverable({
        subjectId: subject.id,
        title: 'Laboratorio Kernel',
        type: 'project',
        weightPercentage: 40.0,
        maxGrade: 100.0,
        dueDate: '2026-11-15',
      });

      // Entregable 2: 60% peso. Nota: 80 / 100 -> Aporta 48 pts
      const del2 = await academicService.createDeliverable({
        subjectId: subject.id,
        title: 'Examen Final',
        type: 'exam_final',
        weightPercentage: 60.0,
        maxGrade: 100.0,
        dueDate: '2026-12-10',
      });

      // Calificar 1
      const res1 = await academicService.gradeDeliverable({
        deliverableId: del1.id,
        obtainedGrade: 100.0,
      });
      expect(res1.subjectCurrentGrade).toBe(40.0);
      expect(res1.subjectStatus).toBe('active');

      // Calificar 2
      const res2 = await academicService.gradeDeliverable({
        deliverableId: del2.id,
        obtainedGrade: 80.0,
      });
      expect(res2.subjectCurrentGrade).toBe(88.0);
      expect(res2.subjectStatus).toBe('completed');
    });
  });

  describe('Módulo 4: Clases, Editor Zen y Flashcards (MOD-04)', () => {
    it('debe registrar clases correlativas y actualizar apuntes en Markdown', async () => {
      const degree = await sourceService.create({
        name: 'Licenciatura Clases',
        type: 'degree',
        totalCredits: 100,
      });
      const sub = await academicService.createSubject({
        sourceId: degree.id,
        name: 'Compiladores',
        credits: 3,
      });

      const cls1 = await studyService.createClass({
        subjectId: sub.id,
        title: 'Análisis Léxico',
        date: '2026-11-09',
        notesMarkdown: '# Tokens y Lexemas',
      });
      expect(cls1.sessionNumber).toBe(1);

      const cls2 = await studyService.createClass({
        subjectId: sub.id,
        title: 'Árboles AST',
        date: '2026-11-11',
      });
      expect(cls2.sessionNumber).toBe(2);

      const updated = await studyService.updateNotes(cls1.id, '# Tokens Actualizados\nNuevas notas zen.');
      expect(updated.notesMarkdown).toContain('Nuevas notas zen.');
    });

    it('debe gestionar ciclo de vida de flashcards y nivel de dominio', async () => {
      const degree = await sourceService.create({ name: 'Lic Flash', type: 'degree', totalCredits: 50 });
      const sub = await academicService.createSubject({ sourceId: degree.id, name: 'Redes', credits: 3 });
      const cls = await studyService.createClass({ subjectId: sub.id, title: 'Capa OSI', date: '2026-11-09' });

      const card = await studyService.createFlashcard({
        classId: cls.id,
        question: '¿Cuántas capas tiene el modelo OSI?',
        answer: '7 capas.',
      });
      expect(card.masteryLevel).toBe(0);

      const mastered = await studyService.updateMasteryLevel(card.id, 2);
      expect(mastered.masteryLevel).toBe(2);
      expect(mastered.lastReviewedAt).toBeDefined();
    });
  });

  describe('Módulo 5: Dashboard Overview & KPIs (MOD-05)', () => {
    it('debe agregar estadísticas globales de la carrera y materias', async () => {
      const degree = await sourceService.create({
        name: 'Licenciatura en Sistemas Global',
        type: 'degree',
        totalCredits: 120,
        completedCredits: 60,
        currentPeriod: 'Semestre IV',
      });

      const overview = await dashboardService.getGlobalOverview();
      expect(overview.activeDegree).not.toBeNull();
      expect(overview.stats.activeSourcesCount).toBeGreaterThanOrEqual(1);
    });
  });
});
