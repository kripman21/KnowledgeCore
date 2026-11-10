import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * 1. FUENTES DE CONOCIMIENTO (Programas / Carreras / Cursos / Talleres)
 * Representa cualquier fuente de aprendizaje autónoma:
 * - Grado / Licenciatura (universidad, con créditos UC y períodos semestrales)
 * - Cursos (Coursera, Udemy, plataformas externas, con duración en horas y certificación opcional)
 * - Talleres / Masterclasses (intensivos prácticos de corta duración)
 */
export const knowledgeSources = sqliteTable('knowledge_sources', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['degree', 'course', 'workshop'] }).notNull(),
  providerOrPlatform: text('provider_or_platform'), // Ej: "Universidad / Facultad", "Coursera", "Platzi", "YouTube", etc.
  code: text('code'), // Ej: "LIC-DS-2026", "AWS-ARCH-01"
  status: text('status', { enum: ['active', 'completed', 'paused', 'planned'] }).notNull().default('active'),
  
  // Específico para carreras/grados (opcionales para cursos/talleres)
  currentPeriod: text('current_period'), // Ej: "Q4-2026 // SEMESTRE IV" (null en talleres o cursos autoguiados)
  totalCredits: integer('total_credits'), // Solo aplica a carreras de grado (null en cursos/talleres)
  completedCredits: integer('completed_credits'), // Solo aplica a carreras de grado (null en cursos/talleres)
  
  // Atributos de seguimiento para cursos y talleres independientes
  estimatedHours: integer('estimated_hours'), // Horas estimadas de estudio/carga horaria
  completedHours: integer('completed_hours'), // Horas dedicadas acumuladas
  certificateUrl: text('certificate_url'), // Enlace al certificado o credencial al finalizar

  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index('idx_knowledge_sources_type').on(table.type),
  index('idx_knowledge_sources_status').on(table.status),
]);

/**
 * 2. MATERIAS / MÓDULOS (Subjects)
 * En una carrera: es una Asignatura/Materia semestral con créditos UC.
 * En un curso/taller: es un Módulo o Sección temática (los créditos UC son opcionales/null).
 */
export const subjects = sqliteTable('subjects', {
  id: text('id').primaryKey(),
  sourceId: text('source_id').notNull().references(() => knowledgeSources.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  code: text('code'), // Código opcional en cursos/talleres, requerido en materias formales
  instructor: text('instructor'), // Profesor o instructor
  credits: integer('credits'), // UC de la materia en una carrera (null en módulos de cursos/talleres)
  period: text('period'), // Ej: "Semestre IV" (o "Módulo 1 / Semana 2" en cursos)
  status: text('status', { enum: ['active', 'completed', 'failed', 'planned'] }).notNull().default('active'),
  colorToken: text('color_token').default('primary'),
  currentGrade: real('current_grade'), // Calificación acumulada calculada (opcional en cursos informales)
  minPassingGrade: real('min_passing_grade').default(50.0),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index('idx_subjects_source_id').on(table.sourceId),
  index('idx_subjects_status').on(table.status),
]);

/**
 * 3. CLASES / SESIONES / LECCIONES (Classes)
 * Sesión de una materia universitaria, lección de un curso o sesión de un taller.
 */
export const classes = sqliteTable('classes', {
  id: text('id').primaryKey(),
  subjectId: text('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  sessionNumber: integer('session_number').notNull().default(1),
  title: text('title').notNull(),
  date: text('date').notNull(), // ISO YYYY-MM-DD
  summary: text('summary'),
  notesMarkdown: text('notes_markdown').notNull().default(''), // Editor Zen de notas
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index('idx_classes_subject_id').on(table.subjectId),
  index('idx_classes_date').on(table.date),
]);

/**
 * 4. FLASHCARDS DE ESTUDIO ACTIVO (Flashcards)
 */
export const flashcards = sqliteTable('flashcards', {
  id: text('id').primaryKey(),
  classId: text('class_id').notNull().references(() => classes.id, { onDelete: 'cascade' }),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  masteryLevel: integer('mastery_level').notNull().default(0), // 0: nuevo, 1: aprendiendo, 2: dominado
  lastReviewedAt: text('last_reviewed_at'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index('idx_flashcards_class_id').on(table.classId),
  index('idx_flashcards_mastery').on(table.masteryLevel),
]);

/**
 * 5. ENTREGABLES, TAREAS Y EVALUACIONES (Deliverables)
 * Tareas, proyectos o exámenes de una materia, o proyectos prácticos de un curso/taller.
 */
export const deliverables = sqliteTable('deliverables', {
  id: text('id').primaryKey(),
  subjectId: text('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  type: text('type', { enum: ['assignment', 'project', 'exam_midterm', 'exam_final', 'workshop_lab'] }).notNull(),
  weightPercentage: real('weight_percentage').default(0.0), // Ponderación % (0 en entregas sin nota formal)
  dueDate: text('due_date').notNull(), // ISO YYYY-MM-DD HH:MM
  status: text('status', { enum: ['pending', 'in_progress', 'submitted', 'graded'] }).notNull().default('pending'),
  maxGrade: real('max_grade').default(100.0),
  obtainedGrade: real('obtained_grade'),
  submissionNotes: text('submission_notes'),
  feedback: text('feedback'),
  createdAt: text('created_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text('updated_at').notNull().default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index('idx_deliverables_subject_id').on(table.subjectId),
  index('idx_deliverables_due_date').on(table.dueDate),
  index('idx_deliverables_status').on(table.status),
]);
