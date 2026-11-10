import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { runMigrations, createDatabase } from '@knowledgecore/db';
import { buildApp } from '../src/app.js';
import { unlinkSync, existsSync } from 'node:fs';

const E2E_DB = 'test-e2e-suite.db';

describe('Suite de Integración End-to-End [F5-QA Total Pipeline]', () => {
  let app: ReturnType<typeof buildApp>;
  let db: any;
  let client: any;

  beforeAll(async () => {
    if (existsSync(E2E_DB)) {
      try { unlinkSync(E2E_DB); } catch {}
    }
    await runMigrations(E2E_DB);
    const dbInstance = createDatabase(E2E_DB);
    db = dbInstance.db;
    client = dbInstance.client;

    app = buildApp(E2E_DB);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    if (client) {
      client.close();
    }
    if (existsSync(E2E_DB)) {
      try { unlinkSync(E2E_DB); } catch {}
    }
  });

  it('E2E-01: Ciclo completo de fuentes polímatas (Carrera + Cursos)', async () => {
    // 1. Crear Carrera
    const degRes = await app.inject({
      method: 'POST',
      url: '/api/v1/sources',
      payload: {
        name: 'Ingeniería en Inteligencia Artificial',
        type: 'degree',
        providerOrPlatform: 'Facultad de Ingeniería',
        totalCredits: 140,
        completedCredits: 20,
        currentPeriod: 'Semestre II',
      },
    });
    expect(degRes.statusCode).toBe(201);
    const degree = degRes.json();
    expect(degree.totalCredits).toBe(140);

    // 2. Crear Curso Autónomo
    const crsRes = await app.inject({
      method: 'POST',
      url: '/api/v1/sources',
      payload: {
        name: 'Deep Learning Specialization',
        type: 'course',
        providerOrPlatform: 'Coursera / DeepLearning.AI',
        estimatedHours: 80,
      },
    });
    expect(crsRes.statusCode).toBe(201);
    const course = crsRes.json();
    expect(course.totalCredits).toBeNull();
    expect(course.estimatedHours).toBe(80);

    // 3. Listar fuentes
    const listRes = await app.inject({ method: 'GET', url: '/api/v1/sources' });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().length).toBe(2);
  });

  it('E2E-02: Ciclo Académico, Evaluación Ponderada y Cierre Automático de Materia', async () => {
    // Obtener la carrera creada en E2E-01
    const sources = (await app.inject({ method: 'GET', url: '/api/v1/sources?type=degree' })).json();
    const degreeId = sources[0].id;

    // 1. Crear Materia
    const subRes = await app.inject({
      method: 'POST',
      url: '/api/v1/subjects',
      payload: {
        sourceId: degreeId,
        name: 'Redes Neuronales y Backpropagation',
        code: 'IA-301',
        credits: 5,
        period: 'Semestre II',
        minPassingGrade: 60.0,
      },
    });
    expect(subRes.statusCode).toBe(201);
    const subject = subRes.json();

    // 2. Programar Entregable 1 (40% de ponderación)
    const del1Res = await app.inject({
      method: 'POST',
      url: '/api/v1/deliverables',
      payload: {
        subjectId: subject.id,
        title: 'Proyecto 1: Perceptrón Multicapa desde Cero en NumPy',
        type: 'project',
        weightPercentage: 40.0,
        dueDate: '2026-11-20 23:59',
      },
    });
    expect(del1Res.statusCode).toBe(201);
    const del1 = del1Res.json();

    // 3. Programar Entregable 2 (60% de ponderación)
    const del2Res = await app.inject({
      method: 'POST',
      url: '/api/v1/deliverables',
      payload: {
        subjectId: subject.id,
        title: 'Examen Final: Convoluciones y Transformers',
        type: 'exam_final',
        weightPercentage: 60.0,
        dueDate: '2026-12-15 10:00',
      },
    });
    expect(del2Res.statusCode).toBe(201);
    const del2 = del2Res.json();

    // 4. Intentar crear Entregable que supere el 100% (debe fallar con 409 Conflict)
    const delOverflowRes = await app.inject({
      method: 'POST',
      url: '/api/v1/deliverables',
      payload: {
        subjectId: subject.id,
        title: 'Entregable Excedido',
        type: 'assignment',
        weightPercentage: 10.0,
        dueDate: '2026-12-20',
      },
    });
    expect(delOverflowRes.statusCode).toBe(409);
    expect(delOverflowRes.json().code).toBe('DELIVERABLE_WEIGHT_EXCEEDED');

    // 5. Calificar Entregable 1: Nota 100 / 100 -> Aporta 40 puntos
    const grade1Res = await app.inject({
      method: 'POST',
      url: `/api/v1/deliverables/${del1.id}/grade`,
      payload: { obtainedGrade: 100.0, feedback: 'Matemática impecable.' },
    });
    expect(grade1Res.statusCode).toBe(200);
    expect(grade1Res.json().subjectCurrentGrade).toBe(40.0);
    expect(grade1Res.json().subjectStatus).toBe('active');

    // 6. Calificar Entregable 2: Nota 80 / 100 -> Aporta 48 puntos (Total: 88.0 pts >= 60.0)
    const grade2Res = await app.inject({
      method: 'POST',
      url: `/api/v1/deliverables/${del2.id}/grade`,
      payload: { obtainedGrade: 80.0 },
    });
    expect(grade2Res.statusCode).toBe(200);
    expect(grade2Res.json().subjectCurrentGrade).toBe(88.0);
    expect(grade2Res.json().subjectStatus).toBe('completed'); // Cierre automático verificado
  });

  it('E2E-03: Toma de notas Zen y Flashcards de estudio', async () => {
    const subjects = (await app.inject({ method: 'GET', url: '/api/v1/subjects' })).json();
    const subjectId = subjects[0].id;

    // 1. Crear Clase
    const clsRes = await app.inject({
      method: 'POST',
      url: '/api/v1/classes',
      payload: {
        subjectId,
        title: 'Descenso del Gradiente Estocástico',
        date: '2026-11-09',
      },
    });
    expect(clsRes.statusCode).toBe(201);
    const cls = clsRes.json();

    // 2. Guardar notas Markdown
    const notesRes = await app.inject({
      method: 'PUT',
      url: `/api/v1/classes/${cls.id}/notes`,
      payload: {
        notesMarkdown: '# Apuntes Zen\n- El learning rate determina la convergencia.\n- SGD con momentum evita mínimos locales.',
      },
    });
    expect(notesRes.statusCode).toBe(200);
    expect(notesRes.json().notesMarkdown).toContain('SGD con momentum');

    // 3. Crear Flashcard
    const fcRes = await app.inject({
      method: 'POST',
      url: '/api/v1/flashcards',
      payload: {
        classId: cls.id,
        question: '¿Qué previene el momentum en SGD?',
        answer: 'Previene oscilaciones y acelera el avance a través de mesetas y mínimos locales.',
      },
    });
    expect(fcRes.statusCode).toBe(201);
    const fc = fcRes.json();

    // 4. Subir nivel de maestría
    const masteryRes = await app.inject({
      method: 'PUT',
      url: `/api/v1/flashcards/${fc.id}/mastery`,
      payload: { masteryLevel: 2 },
    });
    expect(masteryRes.statusCode).toBe(200);
    expect(masteryRes.json().masteryLevel).toBe(2);
  });

  it('E2E-04: Borrado en Cascada e Integridad Absoluta', async () => {
    const sources = (await app.inject({ method: 'GET', url: '/api/v1/sources?type=degree' })).json();
    const degreeId = sources[0].id;

    // Eliminar la carrera raíz
    const delRes = await app.inject({ method: 'DELETE', url: `/api/v1/sources/${degreeId}` });
    expect(delRes.statusCode).toBe(204);

    // Confirmar en API que sus materias y clases fueron eliminadas en cascada
    const remainingSubs = (await app.inject({ method: 'GET', url: `/api/v1/subjects?sourceId=${degreeId}` })).json();
    expect(remainingSubs.length).toBe(0);
  });
});
