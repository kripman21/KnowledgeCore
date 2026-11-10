import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase, resolveDatabasePath } from './index.js';
import { knowledgeSources, subjects, classes, flashcards, deliverables } from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface MallaSubject {
  id: string;
  codigo: string;
  nombre: string;
  cuatrimestre: number;
  orden: number;
  estado: string;
  programa_codigo: string;
  programa: string;
  ponderacion: {
    examen: number;
    proyecto: number;
    participacion?: number;
  };
  sesiones: number;
  videos: number;
  recursos: number;
  examenes: number;
  proyectos: number;
  misiones: number;
  lista: boolean;
  estado_alumno: 'completada' | 'en_progreso' | 'disponible';
  progreso_alumno: number;
  calificacion_alumno: number | null;
  ultimo_tema: string | null;
}

interface MallaData {
  ok: boolean;
  programa: string;
  materias: MallaSubject[];
}

export async function importMallaCurricular(customDbPath?: string) {
  const dbPath = customDbPath ? resolveDatabasePath(customDbPath) : resolveDatabasePath();
  console.log(`[Import Malla] Conectando a la base de datos en: ${dbPath}`);

  // 1. Cargar archivo JSON de la malla curricular
  const candidates = [
    path.resolve(process.cwd(), 'malla_curricular_carrera_ING-DS.json'),
    path.resolve(__dirname, '../../../malla_curricular_carrera_ING-DS.json'),
    path.resolve(__dirname, '../../../../malla_curricular_carrera_ING-DS.json')
  ];

  let jsonPath = candidates.find(p => fs.existsSync(p));
  if (!jsonPath) {
    throw new Error('No se encontró el archivo malla_curricular_carrera_ING-DS.json');
  }

  const raw = fs.readFileSync(jsonPath, 'utf8');
  const data: MallaData = JSON.parse(raw);
  const { db } = createDatabase(dbPath);

  // 2. Limpiar datos previos para sincronización limpia y consistente
  await db.delete(flashcards);
  await db.delete(deliverables);
  await db.delete(classes);
  await db.delete(subjects);
  await db.delete(knowledgeSources);

  // 3. Crear Fuentes de Conocimiento (Carrera Oficial ING-DS + Cursos Complementarios)
  const degId = 'deg-software-eng';
  const crsId = 'crs-cloud-architecture';
  const wksId = 'wks-ai-agents';

  // Cálculos de la carrera: 39 materias x 3 UC = 117 UC totales (o 120 estándar)
  // Cada materia otorga 3 créditos UC
  const CREDITS_PER_SUBJECT = 3;
  const totalCredits = data.materias.length * CREDITS_PER_SUBJECT; // 117 UC
  const completedSubjects = data.materias.filter(m => m.estado_alumno === 'completada');
  const completedCredits = completedSubjects.length * CREDITS_PER_SUBJECT; // 4 * 3 = 12 UC

  await db.insert(knowledgeSources).values([
    {
      id: degId,
      name: 'Ingeniería en Desarrollo de Software',
      type: 'degree',
      providerOrPlatform: 'Facultad de Ingeniería y Ciencias Aplicadas (ING-DS)',
      code: 'ING-DS',
      status: 'active',
      currentPeriod: 'Cuatrimestre II (En Curso)',
      totalCredits: totalCredits,
      completedCredits: completedCredits,
      estimatedHours: null,
      completedHours: null,
    },
    {
      id: crsId,
      name: 'Arquitectura Cloud & DevOps con AWS',
      type: 'course',
      providerOrPlatform: 'Coursera / AWS Training',
      code: 'CRS-AWS-01',
      status: 'active',
      currentPeriod: null,
      totalCredits: null,
      completedCredits: null,
      estimatedHours: 40,
      completedHours: 25,
      certificateUrl: 'https://coursera.org/verify/example-cert-id',
    },
    {
      id: wksId,
      name: 'Taller Intensivo de Creación de Agentes de IA & MCP',
      type: 'workshop',
      providerOrPlatform: 'Laboratorio ITM',
      code: 'WKS-AI-2026',
      status: 'active',
      currentPeriod: null,
      totalCredits: null,
      completedCredits: null,
      estimatedHours: 12,
      completedHours: 6,
    }
  ]);

  // 4. Insertar las 39 Materias de la Malla Oficial
  const subjectsToInsert = data.materias.map((m) => {
    // Mapear estado
    let status: 'active' | 'completed' | 'failed' | 'planned' = 'planned';
    if (m.estado_alumno === 'completada') {
      status = 'completed';
    } else if (m.estado_alumno === 'en_progreso') {
      status = 'active';
    } else {
      status = 'planned';
    }

    // Color token temático por área
    let colorToken = 'primary';
    if (m.cuatrimestre <= 2) colorToken = 'primary';
    else if (m.cuatrimestre <= 5) colorToken = 'secondary';
    else if (m.cuatrimestre <= 8) colorToken = 'tertiary';
    else colorToken = 'primary';

    return {
      id: m.id,
      sourceId: degId,
      name: m.nombre,
      code: m.codigo,
      instructor: getInstructorForSubject(m.nombre, m.cuatrimestre),
      credits: CREDITS_PER_SUBJECT,
      period: `Cuatrimestre ${m.cuatrimestre}`,
      status: status,
      colorToken: colorToken,
      currentGrade: m.calificacion_alumno != null ? Number(m.calificacion_alumno) : null,
      minPassingGrade: 7.0, // Escala 0-10 estándar (7 es mínima aprobatoria)
    };
  });

  await db.insert(subjects).values(subjectsToInsert);

  // 5. Generar Clases, Entregables y Flashcards para cada materia
  for (const m of data.materias) {
    const numSesiones = m.sesiones || 4;

    // Crear las 4 sesiones de clase
    for (let s = 1; s <= numSesiones; s++) {
      const classId = `cls-${m.id}-s${s}`;
      const isPastSession = m.estado_alumno === 'completada' || (m.estado_alumno === 'en_progreso' && s <= 2);

      const notesContent = `# ${m.nombre} - Sesión 0${s}
## Objetivos de la Semana
- Comprender los conceptos fundamentales del módulo ${s}.
- Análisis de casos prácticos y ejercicios en código o modelado.
- Metodología aplicada en la carrera **Ingeniería en Desarrollo de Software (ING-DS)**.

## Resumen Conceptual
Esta sesión cubre la base teórica y práctica correspondiente a la semana ${s} de la cátedra ${m.nombre} (${m.codigo}).
${m.ultimo_tema && s === numSesiones ? `\n> **Tema de cierre:** ${m.ultimo_tema}` : ''}

## Notas Clave
- **Definición central:** Arquitectura y buenas prácticas aplicadas al desarrollo de software moderno.
- **Puntos críticos:** Cohesión, modularidad, verificación de restricciones y pruebas.
`;

      await db.insert(classes).values({
        id: classId,
        subjectId: m.id,
        sessionNumber: s,
        title: `Semana 0${s}: Conceptos Fundamentales y Taller Práctico`,
        date: `2026-0${Math.min(9, Math.max(1, m.cuatrimestre))}-${10 + s}`,
        summary: `Sesión ${s} de ${numSesiones} correspondiente a ${m.nombre}. Videos: ${Math.round(m.videos / numSesiones)} lecciones, Recursos: ${Math.round(m.recursos / numSesiones)}.`,
        notesMarkdown: notesContent,
      });

      // Crear flashcard de estudio activo en la sesión 1 y 2 de materias activas o completadas
      if (s <= 2 && (m.estado_alumno === 'completada' || m.estado_alumno === 'en_progreso')) {
        await db.insert(flashcards).values({
          id: `fc-${m.id}-s${s}`,
          classId: classId,
          question: `¿Cuál es el principio medular estudiado en la Semana 0${s} de ${m.nombre}?`,
          answer: `El principio medular consiste en la aplicación de fundamentos sólidos en ${m.nombre}, asegurando trazabilidad, modularidad y altos estándares de calidad técnica en software.`,
          masteryLevel: m.estado_alumno === 'completada' ? 2 : 1,
          lastReviewedAt: isPastSession ? '2026-11-01 10:00:00' : null,
        });
      }
    }

    // Crear Entregables según la ponderación del JSON (Examen 20%, Proyecto 70%, Participación 10%)
    const pond = m.ponderacion || { examen: 20, proyecto: 70, participacion: 10 };

    // 1. Proyecto Integrador (70%)
    const projGrade = m.calificacion_alumno != null ? m.calificacion_alumno : null;
    let projStatus: 'pending' | 'in_progress' | 'submitted' | 'graded' = 'pending';
    if (m.estado_alumno === 'completada') projStatus = 'graded';
    else if (m.estado_alumno === 'en_progreso') projStatus = 'in_progress';

    await db.insert(deliverables).values({
      id: `del-proj-${m.id}`,
      subjectId: m.id,
      title: `Proyecto Integrador Final: ${m.nombre}`,
      type: 'project',
      weightPercentage: pond.proyecto || 70,
      dueDate: `2026-0${Math.min(9, m.cuatrimestre + 1)}-25 23:59`,
      status: projStatus,
      maxGrade: 10.0,
      obtainedGrade: projGrade,
      submissionNotes: m.estado_alumno === 'completada' ? 'Entregable final evaluado y verificado en plataforma.' : null,
      feedback: m.estado_alumno === 'completada' ? 'Excelente desempeño y aplicación práctica de las pautas requeridas.' : null,
    });

    // 2. Examen de Cierre (20%)
    if ((m.examenes || 1) > 0) {
      const examGrade = m.calificacion_alumno != null ? m.calificacion_alumno : null;
      let examStatus: 'pending' | 'in_progress' | 'submitted' | 'graded' = 'pending';
      if (m.estado_alumno === 'completada') examStatus = 'graded';
      else if (m.estado_alumno === 'en_progreso') examStatus = 'pending';

      await db.insert(deliverables).values({
        id: `del-exam-${m.id}`,
        subjectId: m.id,
        title: `Examen Teórico-Práctico de Cierre: ${m.nombre}`,
        type: 'exam_final',
        weightPercentage: pond.examen || 20,
        dueDate: `2026-0${Math.min(9, m.cuatrimestre + 1)}-28 18:00`,
        status: examStatus,
        maxGrade: 10.0,
        obtainedGrade: examGrade,
        submissionNotes: m.estado_alumno === 'completada' ? 'Examen completado en el aula virtual.' : null,
        feedback: m.estado_alumno === 'completada' ? 'Aprobado satisfactoriamente.' : null,
      });
    }

    // 3. Participación / Misiones (10%)
    if (pond.participacion) {
      await db.insert(deliverables).values({
        id: `del-part-${m.id}`,
        subjectId: m.id,
        title: `Actividades de Aula & Participación Continua`,
        type: 'assignment',
        weightPercentage: pond.participacion,
        dueDate: `2026-0${Math.min(9, m.cuatrimestre + 1)}-20 20:00`,
        status: m.estado_alumno === 'completada' ? 'graded' : 'pending',
        maxGrade: 10.0,
        obtainedGrade: m.estado_alumno === 'completada' ? 10.0 : null,
      });
    }
  }

  // 6. Insertar Módulos, Clases y Entregables para el Curso de AWS y el Taller de IA
  const modAws = 'mod-aws-iac';
  const modAi = 'mod-ai-mcp';

  await db.insert(subjects).values([
    {
      id: modAws,
      sourceId: crsId,
      name: 'Infraestructura como Código con Terraform & AWS',
      code: 'AWS-IAC-02',
      instructor: 'Stephane Maarek',
      credits: null,
      period: 'Módulo 2 / Semana 2',
      status: 'active',
      colorToken: 'secondary',
      currentGrade: 95.0,
      minPassingGrade: 70.0,
    },
    {
      id: modAi,
      sourceId: wksId,
      name: 'Laboratorio Avanzado: Protocolo MCP & Multi-Agentes',
      code: 'MCP-LAB-01',
      instructor: 'Chris Chipman & AMI',
      credits: null,
      period: 'Sesión Única',
      status: 'active',
      colorToken: 'tertiary',
      currentGrade: 100.0,
      minPassingGrade: 60.0,
    }
  ]);

  // Clases para el curso y taller
  await db.insert(classes).values([
    {
      id: 'cls-aws-01',
      subjectId: modAws,
      sessionNumber: 1,
      title: 'Despliegue de VPC Multi-AZ y Subredes con Terraform',
      date: '2026-11-08',
      summary: 'Arquitectura Cloud segura con state remoto en S3 y lock en DynamoDB.',
      notesMarkdown: `# Infraestructura Cloud & Terraform
## Arquitectura de Red
- Creación de VPC aislada con subredes públicas y privadas.
- Conectividad a Internet mediante Internet Gateway y NAT Gateways.
- Modularización de código HCL con buenas prácticas de desacoplamiento.`,
    },
    {
      id: 'cls-ai-01',
      subjectId: modAi,
      sessionNumber: 1,
      title: 'Construcción y Registro de Servidores MCP con FastMCP',
      date: '2026-11-09',
      summary: 'Creación de herramientas y recursos dinámicos para agentes de IA autónomos.',
      notesMarkdown: `# Protocolo MCP (Model Context Protocol)
## Arquitectura de Integración
- Especificación oficial de MCP JSON-RPC 2.0.
- Servidores Stdio y Server-Sent Events (SSE).
- Herramientas con validación de esquemas y respuesta enriquecida.`,
    }
  ]);

  // Flashcards para el curso y taller
  await db.insert(flashcards).values([
    {
      id: 'fc-aws-01',
      classId: 'cls-aws-01',
      question: '¿Por qué se utiliza DynamoDB junto con un backend S3 en Terraform?',
      answer: 'Para implementar State Locking y prevenir condiciones de carrera cuando múltiples operadores o pipelines aplican cambios simultáneamente.',
      masteryLevel: 2,
      lastReviewedAt: '2026-11-08',
    },
    {
      id: 'fc-ai-01',
      classId: 'cls-ai-01',
      question: '¿Cuál es el rol de un servidor MCP frente a un LLM?',
      answer: 'Actúa como puente estándar desacoplado que expone herramientas, recursos y prompts sin que el LLM necesite SDKs propietarios de cada plataforma.',
      masteryLevel: 2,
      lastReviewedAt: '2026-11-09',
    }
  ]);

  // Entregables para el curso y taller
  await db.insert(deliverables).values([
    {
      id: 'del-aws-01',
      subjectId: modAws,
      title: 'Proyecto Práctico: VPC Terraform & ECS Cluster',
      type: 'project',
      weightPercentage: 100,
      dueDate: '2026-11-22 23:59',
      status: 'in_progress',
      maxGrade: 100.0,
      obtainedGrade: null,
      submissionNotes: 'Repositorio de GitHub configurado con GitHub Actions.',
    },
    {
      id: 'del-ai-01',
      subjectId: modAi,
      title: 'Taller de Certificación: Servidor MCP en Producción',
      type: 'workshop_lab',
      weightPercentage: 100,
      dueDate: '2026-11-16 18:00',
      status: 'graded',
      maxGrade: 100.0,
      obtainedGrade: 100.0,
      submissionNotes: 'Servidor verificado con el inspector de MCP.',
      feedback: 'Implementación impecable con manejo de errores y tipado robusto.',
    }
  ]);

  console.log(`[Import Malla] 🎉 Se han importado exitosamente ${data.materias.length} materias oficiales, con sus 4 sesiones de clase, flashcards y entregables ponderados.`);
}

function getInstructorForSubject(nombre: string, cuatrimestre: number): string {
  const instructors = [
    'Dr. Roberto Mendoza',
    'Ing. Elena Rostova',
    'MSc. Carlos Valenzuela',
    'Dra. Patricia Arismendi',
    'Ing. Marcos Benítez',
    'Prof. Sofía Navarro',
    'Dr. Alejandro Durán',
  ];
  const idx = (nombre.length + cuatrimestre) % instructors.length;
  return instructors[idx];
}

// Ejecutar si se invoca directamente desde CLI
if (process.argv[1] && process.argv[1].endsWith('import-malla.ts')) {
  importMallaCurricular().catch((err) => {
    console.error('Error importando la malla curricular:', err);
    process.exit(1);
  });
}
