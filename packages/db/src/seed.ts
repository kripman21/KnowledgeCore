import { createDatabase } from './index.js';
import { knowledgeSources, subjects, classes, flashcards, deliverables } from './schema.js';

export async function runSeed(dbPath: string = 'knowledgecore.db') {
  const { db } = createDatabase(dbPath);

  // 1. Limpiar tablas
  await db.delete(flashcards);
  await db.delete(deliverables);
  await db.delete(classes);
  await db.delete(subjects);
  await db.delete(knowledgeSources);

  // 2. Insertar Fuentes de Conocimiento AUTÓNOMAS (Carrera, Cursos online y Talleres independientes)
  const degId = 'deg-software-eng';
  const crsId = 'crs-cloud-architecture';
  const wksId = 'wks-ai-agents';

  await db.insert(knowledgeSources).values([
    // A. Carrera Universitaria (CON créditos UC y semestres)
    {
      id: degId,
      name: 'Licenciatura en Desarrollo de Software',
      type: 'degree',
      providerOrPlatform: 'Universidad / Facultad de Sistemas',
      code: 'LIC-DS-2026',
      status: 'active',
      currentPeriod: 'Q4-2026 // SEMESTRE IV',
      totalCredits: 120, // Solo para carreras
      completedCredits: 64, // Solo para carreras
      estimatedHours: null,
      completedHours: null,
    },
    // B. Curso Independiente en Plataforma Externa (SIN créditos UC, con horas y plataforma)
    {
      id: crsId,
      name: 'Arquitectura Cloud & DevOps con AWS',
      type: 'course',
      providerOrPlatform: 'Coursera / AWS Training',
      code: 'CRS-AWS-01',
      status: 'active',
      currentPeriod: null,
      totalCredits: null, // NO aplica créditos UC
      completedCredits: null,
      estimatedHours: 40,
      completedHours: 25,
      certificateUrl: 'https://coursera.org/verify/example-cert-id',
    },
    // C. Taller / Masterclass Independiente (SIN créditos UC, intensivo de corta duración)
    {
      id: wksId,
      name: 'Taller Intensivo de Creación de Agentes de IA & MCP',
      type: 'workshop',
      providerOrPlatform: 'Laboratorio ITM',
      code: 'WKS-AI-2026',
      status: 'active',
      currentPeriod: null,
      totalCredits: null, // NO aplica créditos UC
      completedCredits: null,
      estimatedHours: 12,
      completedHours: 6,
    }
  ]);

  // 3. Materias / Módulos de cada fuente
  const subProg = 'sub-prog-avanzada';
  const subBD = 'sub-bases-datos-2';
  const modAws = 'mod-aws-iac';
  const modAi = 'mod-ai-tooling';

  await db.insert(subjects).values([
    // Materia de Carrera: tiene UC (créditos) y ciclo semestral
    {
      id: subProg,
      sourceId: degId,
      name: 'Programación Avanzada y Patrones',
      code: 'INF-401',
      instructor: 'Dr. Roberto Mendoza',
      credits: 4,
      period: 'Semestre IV',
      status: 'active',
      colorToken: 'primary',
      currentGrade: 88.5,
      minPassingGrade: 50.0,
    },
    {
      id: subBD,
      sourceId: degId,
      name: 'Bases de Datos Relacionales y NoSQL',
      code: 'INF-402',
      instructor: 'Ing. Elena Rostova',
      credits: 4,
      period: 'Semestre IV',
      status: 'active',
      colorToken: 'secondary',
      currentGrade: 92.0,
      minPassingGrade: 50.0,
    },
    // Módulo de Curso en Coursera: SIN créditos UC (null), autónomo
    {
      id: modAws,
      sourceId: crsId,
      name: 'Módulo 2: Infraestructura como Código (Terraform)',
      code: null,
      instructor: 'Stephane Maarek',
      credits: null, // Sin UC
      period: 'Semana 2',
      status: 'active',
      colorToken: 'tertiary',
      currentGrade: 95.0,
      minPassingGrade: 70.0,
    },
    // Módulo de Taller: SIN créditos UC
    {
      id: modAi,
      sourceId: wksId,
      name: 'Laboratorio Práctico: Implementación de Protocolo MCP',
      code: null,
      instructor: 'Chris Chipman & AMI',
      credits: null,
      period: 'Sesión Única',
      status: 'active',
      colorToken: 'primary',
      currentGrade: 100.0,
      minPassingGrade: 50.0,
    }
  ]);

  // 4. Clases y Apuntes Zen
  const class1 = 'cls-clean-code-01';
  await db.insert(classes).values([
    {
      id: class1,
      subjectId: subProg,
      sessionNumber: 1,
      title: 'Arquitectura Limpia & Principios SOLID',
      date: '2026-11-03',
      summary: 'Revisión exhaustiva de Single Responsibility y Dependency Inversion en TypeScript.',
      notesMarkdown: '# Principios SOLID en TypeScript\n\nEl principio de inversión de dependencias desacopla el núcleo de dominio.',
    },
    {
      id: 'cls-aws-terra-01',
      subjectId: modAws,
      sessionNumber: 1,
      title: 'Creación de VPC y Subredes con Terraform',
      date: '2026-11-07',
      summary: 'Despliegue automatizado de VPC multi-AZ con state remoto en S3.',
      notesMarkdown: '# Terraform VPC State\n\nConfiguración de backend S3 con DynamoDB para lock distribuido.',
    }
  ]);

  // 5. Flashcards
  await db.insert(flashcards).values([
    {
      id: 'fc-solid-dip',
      classId: class1,
      question: '¿Qué establece el Principio de Inversión de Dependencias (DIP)?',
      answer: 'Los módulos de alto nivel no deben depender de los de bajo nivel; ambos deben depender de abstracciones.',
      masteryLevel: 2,
      lastReviewedAt: '2026-11-08',
    }
  ]);

  // 6. Entregables / Proyectos
  await db.insert(deliverables).values([
    {
      id: 'del-patrones-tp1',
      subjectId: subProg,
      title: 'Práctica 1: Implementación de Patrón Factory y Strategy',
      type: 'assignment',
      weightPercentage: 20.0,
      dueDate: '2026-11-15 23:59',
      status: 'in_progress',
      maxGrade: 100.0,
      obtainedGrade: null,
      submissionNotes: 'Repositorio GitHub con suite de tests Vitest.',
    },
    {
      id: 'del-aws-lab-vpc',
      subjectId: modAws,
      title: 'Hands-on Lab: Despliegue de Arquitectura Cloud Resiliente',
      type: 'project',
      weightPercentage: 40.0,
      dueDate: '2026-11-20 23:59',
      status: 'pending',
      maxGrade: 100.0,
      obtainedGrade: null,
    }
  ]);
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  runSeed().then(() => {
    console.log('✅ Datos semilla con fuentes independientes insertados correctamente.');
    process.exit(0);
  }).catch((err) => {
    console.error('❌ Error insertando datos semilla:', err);
    process.exit(1);
  });
}
