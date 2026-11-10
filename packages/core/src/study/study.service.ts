import { eq } from 'drizzle-orm';
import { classes, flashcards } from '@knowledgecore/db';
import type { DB } from '../sources/source.service.js';
import { ValidationError, NotFoundError } from '../errors.js';

export interface CreateClassInput {
  id?: string;
  subjectId: string;
  title: string;
  date: string;
  summary?: string | null;
  notesMarkdown?: string;
}

export interface UpdateClassInput {
  title?: string;
  date?: string;
  summary?: string | null;
  notesMarkdown?: string;
}

export interface CreateFlashcardInput {
  id?: string;
  classId: string;
  question: string;
  answer: string;
}

export interface UpdateFlashcardInput {
  question?: string;
  answer?: string;
  masteryLevel?: number;
}

export class StudyService {
  constructor(private readonly db: DB) {}

  // --- CLASES CRUD ---

  async listClasses(subjectId?: string) {
    if (subjectId) {
      return this.db.select().from(classes).where(eq(classes.subjectId, subjectId));
    }
    return this.db.select().from(classes);
  }

  async getClassById(id: string) {
    const rows = await this.db.select().from(classes).where(eq(classes.id, id));
    if (rows.length === 0) {
      throw new NotFoundError('Clase', id);
    }
    return rows[0];
  }

  async createClass(input: CreateClassInput) {
    if (!input.title || input.title.trim().length === 0) {
      throw new ValidationError('El título de la clase es obligatorio.');
    }

    const existing = await this.db.select().from(classes).where(eq(classes.subjectId, input.subjectId));
    const nextSessionNumber = existing.length + 1;

    const id = input.id || `cls-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await this.db.insert(classes).values({
      id,
      subjectId: input.subjectId,
      sessionNumber: nextSessionNumber,
      title: input.title.trim(),
      date: input.date,
      summary: input.summary || null,
      notesMarkdown: input.notesMarkdown || '',
    });

    return this.getClassById(id);
  }

  async updateClass(id: string, input: UpdateClassInput) {
    await this.getClassById(id);

    await this.db.update(classes)
      .set({
        ...input,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(classes.id, id));

    return this.getClassById(id);
  }

  async updateNotes(classId: string, notesMarkdown: string) {
    await this.getClassById(classId);

    await this.db.update(classes)
      .set({ notesMarkdown, updatedAt: new Date().toISOString() })
      .where(eq(classes.id, classId));

    return this.getClassById(classId);
  }

  async deleteClass(id: string): Promise<boolean> {
    await this.getClassById(id);
    await this.db.delete(classes).where(eq(classes.id, id));
    return true;
  }

  // --- FLASHCARDS CRUD ---

  async listFlashcards(classId?: string) {
    if (classId) {
      return this.db.select().from(flashcards).where(eq(flashcards.classId, classId));
    }
    return this.db.select().from(flashcards);
  }

  async getFlashcardById(id: string) {
    const rows = await this.db.select().from(flashcards).where(eq(flashcards.id, id));
    if (rows.length === 0) {
      throw new NotFoundError('Flashcard', id);
    }
    return rows[0];
  }

  async createFlashcard(input: CreateFlashcardInput) {
    await this.getClassById(input.classId);

    if (!input.question.trim() || !input.answer.trim()) {
      throw new ValidationError('La pregunta y la respuesta de la flashcard son obligatorias.');
    }

    const id = input.id || `fc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    await this.db.insert(flashcards).values({
      id,
      classId: input.classId,
      question: input.question.trim(),
      answer: input.answer.trim(),
      masteryLevel: 0,
    });

    return this.getFlashcardById(id);
  }

  async updateFlashcard(id: string, input: UpdateFlashcardInput) {
    await this.getFlashcardById(id);

    if (input.masteryLevel != null && (input.masteryLevel < 0 || input.masteryLevel > 2)) {
      throw new ValidationError('El nivel de maestría debe ser 0 (Nuevo), 1 (Aprendiendo) o 2 (Dominado).');
    }

    await this.db.update(flashcards)
      .set({
        ...input,
        lastReviewedAt: input.masteryLevel != null ? new Date().toISOString().split('T')[0] : undefined,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(flashcards.id, id));

    return this.getFlashcardById(id);
  }

  async updateMasteryLevel(id: string, masteryLevel: number) {
    return this.updateFlashcard(id, { masteryLevel });
  }

  async deleteFlashcard(id: string): Promise<boolean> {
    await this.getFlashcardById(id);
    await this.db.delete(flashcards).where(eq(flashcards.id, id));
    return true;
  }
}
