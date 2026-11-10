import { eq } from 'drizzle-orm';
import { subjects, deliverables, knowledgeSources } from '@knowledgecore/db';
import type { DB } from '../sources/source.service.js';
import { ValidationError, NotFoundError, DeliverableWeightExceededError } from '../errors.js';

export interface CreateSubjectInput {
  id?: string;
  sourceId: string;
  name: string;
  code?: string | null;
  instructor?: string | null;
  credits?: number | null;
  period?: string | null;
  colorToken?: string | null;
  minPassingGrade?: number;
}

export interface UpdateSubjectInput {
  name?: string;
  code?: string | null;
  instructor?: string | null;
  credits?: number | null;
  period?: string | null;
  status?: 'active' | 'completed' | 'failed' | 'planned';
  colorToken?: string | null;
  currentGrade?: number | null;
  minPassingGrade?: number;
}

export interface CreateDeliverableInput {
  id?: string;
  subjectId: string;
  title: string;
  type: 'assignment' | 'project' | 'exam_midterm' | 'exam_final' | 'workshop_lab';
  weightPercentage: number;
  dueDate: string;
  maxGrade?: number;
  status?: 'pending' | 'in_progress' | 'submitted' | 'graded';
}

export interface UpdateDeliverableInput {
  title?: string;
  type?: 'assignment' | 'project' | 'exam_midterm' | 'exam_final' | 'workshop_lab';
  weightPercentage?: number;
  dueDate?: string;
  status?: 'pending' | 'in_progress' | 'submitted' | 'graded';
  maxGrade?: number;
  obtainedGrade?: number | null;
  submissionNotes?: string | null;
  feedback?: string | null;
}

export interface GradeDeliverableInput {
  deliverableId: string;
  obtainedGrade: number;
  feedback?: string | null;
}

export class AcademicService {
  constructor(private readonly db: DB) {}

  // --- MATERIAS / MÓDULOS CRUD ---

  async listSubjects(sourceId?: string) {
    if (sourceId) {
      return this.db.select().from(subjects).where(eq(subjects.sourceId, sourceId));
    }
    return this.db.select().from(subjects);
  }

  async getSubjectById(id: string) {
    const rows = await this.db.select().from(subjects).where(eq(subjects.id, id));
    if (rows.length === 0) {
      throw new NotFoundError('Materia / Módulo', id);
    }
    return rows[0];
  }

  async createSubject(input: CreateSubjectInput) {
    const sourceRows = await this.db.select().from(knowledgeSources).where(eq(knowledgeSources.id, input.sourceId));
    if (sourceRows.length === 0) {
      throw new NotFoundError('Fuente de conocimiento', input.sourceId);
    }
    const source = sourceRows[0];

    if (!input.name || input.name.trim().length === 0) {
      throw new ValidationError('El nombre de la materia o módulo es obligatorio.');
    }

    if (source.type === 'degree') {
      if (input.credits == null || input.credits <= 0) {
        throw new ValidationError('Una materia de carrera universitaria debe tener créditos (UC) mayor a 0.');
      }
    } else {
      if (input.credits != null) {
        throw new ValidationError('Los módulos de cursos o talleres no deben asignar créditos (UC).');
      }
    }

    const id = input.id || `sub-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await this.db.insert(subjects).values({
      id,
      sourceId: input.sourceId,
      name: input.name.trim(),
      code: input.code || null,
      instructor: input.instructor || null,
      credits: input.credits || null,
      period: input.period || null,
      colorToken: input.colorToken || 'primary',
      status: 'active',
      currentGrade: 0.0,
      minPassingGrade: input.minPassingGrade ?? 50.0,
    });

    return this.getSubjectById(id);
  }

  async updateSubject(id: string, input: UpdateSubjectInput) {
    await this.getSubjectById(id);

    await this.db.update(subjects)
      .set({
        ...input,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(subjects.id, id));

    return this.getSubjectById(id);
  }

  async deleteSubject(id: string): Promise<boolean> {
    await this.getSubjectById(id);
    await this.db.delete(subjects).where(eq(subjects.id, id));
    return true;
  }

  // --- ENTREGABLES / DELIVERABLES CRUD ---

  async listDeliverables(subjectId?: string) {
    if (subjectId) {
      return this.db.select().from(deliverables).where(eq(deliverables.subjectId, subjectId));
    }
    return this.db.select().from(deliverables);
  }

  async getDeliverableById(id: string) {
    const rows = await this.db.select().from(deliverables).where(eq(deliverables.id, id));
    if (rows.length === 0) {
      throw new NotFoundError('Entregable', id);
    }
    return rows[0];
  }

  async createDeliverable(input: CreateDeliverableInput) {
    await this.getSubjectById(input.subjectId);

    if (input.weightPercentage < 0 || input.weightPercentage > 100) {
      throw new ValidationError('La ponderación debe estar entre 0% y 100%.');
    }

    const existingDeliverables = await this.db.select().from(deliverables).where(eq(deliverables.subjectId, input.subjectId));
    const currentTotalWeight = existingDeliverables.reduce((sum, d) => sum + (d.weightPercentage || 0), 0);

    if (currentTotalWeight + input.weightPercentage > 100.0) {
      throw new DeliverableWeightExceededError(currentTotalWeight, input.weightPercentage);
    }

    const id = input.id || `del-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await this.db.insert(deliverables).values({
      id,
      subjectId: input.subjectId,
      title: input.title.trim(),
      type: input.type,
      weightPercentage: input.weightPercentage,
      dueDate: input.dueDate,
      status: input.status || 'pending',
      maxGrade: input.maxGrade ?? 100.0,
      obtainedGrade: null,
    });

    return this.getDeliverableById(id);
  }

  async updateDeliverable(id: string, input: UpdateDeliverableInput) {
    const existing = await this.getDeliverableById(id);

    if (input.weightPercentage != null) {
      if (input.weightPercentage < 0 || input.weightPercentage > 100) {
        throw new ValidationError('La ponderación debe estar entre 0% y 100%.');
      }
      const existingDeliverables = await this.db.select().from(deliverables).where(eq(deliverables.subjectId, existing.subjectId));
      const otherWeight = existingDeliverables
        .filter(d => d.id !== id)
        .reduce((sum, d) => sum + (d.weightPercentage || 0), 0);

      if (otherWeight + input.weightPercentage > 100.0) {
        throw new DeliverableWeightExceededError(otherWeight, input.weightPercentage);
      }
    }

    await this.db.update(deliverables)
      .set({
        ...input,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(deliverables.id, id));

    return this.getDeliverableById(id);
  }

  async deleteDeliverable(id: string): Promise<boolean> {
    await this.getDeliverableById(id);
    await this.db.delete(deliverables).where(eq(deliverables.id, id));
    return true;
  }

  // --- CALIFICACIÓN Y RECÁLCULO DE PROMEDIO ---

  async gradeDeliverable(input: GradeDeliverableInput) {
    const deliverable = await this.getDeliverableById(input.deliverableId);

    const deliverableMaxGrade = deliverable.maxGrade ?? 100.0;
    if (input.obtainedGrade < 0 || input.obtainedGrade > deliverableMaxGrade) {
      throw new ValidationError(`La calificación obtenida (${input.obtainedGrade}) debe estar entre 0 y ${deliverableMaxGrade}.`);
    }

    await this.db.update(deliverables)
      .set({
        obtainedGrade: input.obtainedGrade,
        status: 'graded',
        feedback: input.feedback || null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(deliverables.id, input.deliverableId));

    const subjectDeliverables = await this.db.select().from(deliverables).where(eq(deliverables.subjectId, deliverable.subjectId));
    
    let totalAccumulatedGrade = 0;
    let totalGradedWeight = 0;

    for (const d of subjectDeliverables) {
      if (d.status === 'graded' && d.obtainedGrade != null && d.maxGrade && d.weightPercentage != null) {
        const itemPonderation = (d.obtainedGrade / d.maxGrade) * d.weightPercentage;
        totalAccumulatedGrade += itemPonderation;
        totalGradedWeight += d.weightPercentage;
      }
    }

    const subject = await this.getSubjectById(deliverable.subjectId);
    const isSubjectCompleted = totalGradedWeight >= 100.0;
    const isPassing = totalAccumulatedGrade >= (subject.minPassingGrade ?? 50.0);

    let newSubjectStatus = subject.status;
    if (isSubjectCompleted) {
      newSubjectStatus = isPassing ? 'completed' : 'failed';
    }

    await this.db.update(subjects)
      .set({
        currentGrade: Number(totalAccumulatedGrade.toFixed(2)),
        status: newSubjectStatus,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(subjects.id, deliverable.subjectId));

    return {
      deliverable: await this.getDeliverableById(input.deliverableId),
      subjectCurrentGrade: Number(totalAccumulatedGrade.toFixed(2)),
      subjectStatus: newSubjectStatus,
    };
  }
}
