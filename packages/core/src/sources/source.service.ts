import { eq } from 'drizzle-orm';
import { knowledgeSources } from '@knowledgecore/db';
import type { createDatabase } from '@knowledgecore/db';
import { KnowledgeSource, type SourceType, type SourceStatus } from './knowledge-source.entity.js';
import { NotFoundError } from '../errors.js';

export type DB = ReturnType<typeof createDatabase>['db'];

export interface CreateKnowledgeSourceDTO {
  id?: string;
  name: string;
  type: SourceType;
  providerOrPlatform?: string | null;
  code?: string | null;
  status?: SourceStatus;
  currentPeriod?: string | null;
  totalCredits?: number | null;
  completedCredits?: number | null;
  estimatedHours?: number | null;
  completedHours?: number | null;
  certificateUrl?: string | null;
}

export interface UpdateKnowledgeSourceDTO {
  name?: string;
  type?: SourceType;
  providerOrPlatform?: string | null;
  code?: string | null;
  status?: SourceStatus;
  currentPeriod?: string | null;
  totalCredits?: number | null;
  completedCredits?: number | null;
  estimatedHours?: number | null;
  completedHours?: number | null;
  certificateUrl?: string | null;
}

export class KnowledgeSourceService {
  constructor(private readonly db: DB) {}

  async create(dto: CreateKnowledgeSourceDTO): Promise<KnowledgeSource> {
    const id = dto.id || `src-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const entity = new KnowledgeSource({
      id,
      name: dto.name,
      type: dto.type,
      providerOrPlatform: dto.providerOrPlatform || null,
      code: dto.code || null,
      status: dto.status || 'active',
      currentPeriod: dto.currentPeriod || null,
      totalCredits: dto.totalCredits ?? null,
      completedCredits: dto.completedCredits ?? null,
      estimatedHours: dto.estimatedHours ?? null,
      completedHours: dto.completedHours ?? null,
      certificateUrl: dto.certificateUrl ?? null,
    });

    const snapshot = entity.toSnapshot();

    await this.db.insert(knowledgeSources).values({
      id: snapshot.id,
      name: snapshot.name,
      type: snapshot.type,
      providerOrPlatform: snapshot.providerOrPlatform,
      code: snapshot.code,
      status: snapshot.status,
      currentPeriod: snapshot.currentPeriod,
      totalCredits: snapshot.totalCredits,
      completedCredits: snapshot.completedCredits,
      estimatedHours: snapshot.estimatedHours,
      completedHours: snapshot.completedHours,
      certificateUrl: snapshot.certificateUrl,
    });

    return entity;
  }

  async getById(id: string): Promise<KnowledgeSource> {
    const rows = await this.db.select().from(knowledgeSources).where(eq(knowledgeSources.id, id));
    if (rows.length === 0) {
      throw new NotFoundError('Fuente de conocimiento', id);
    }
    const r = rows[0];
    return new KnowledgeSource({
      id: r.id,
      name: r.name,
      type: r.type as SourceType,
      providerOrPlatform: r.providerOrPlatform,
      code: r.code,
      status: r.status as SourceStatus,
      currentPeriod: r.currentPeriod,
      totalCredits: r.totalCredits,
      completedCredits: r.completedCredits,
      estimatedHours: r.estimatedHours,
      completedHours: r.completedHours,
      certificateUrl: r.certificateUrl,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    });
  }

  async list(typeFilter?: SourceType): Promise<KnowledgeSource[]> {
    let rows;
    if (typeFilter) {
      rows = await this.db.select().from(knowledgeSources).where(eq(knowledgeSources.type, typeFilter));
    } else {
      rows = await this.db.select().from(knowledgeSources);
    }

    return rows.map(r => new KnowledgeSource({
      id: r.id,
      name: r.name,
      type: r.type as SourceType,
      providerOrPlatform: r.providerOrPlatform,
      code: r.code,
      status: r.status as SourceStatus,
      currentPeriod: r.currentPeriod,
      totalCredits: r.totalCredits,
      completedCredits: r.completedCredits,
      estimatedHours: r.estimatedHours,
      completedHours: r.completedHours,
      certificateUrl: r.certificateUrl,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  async update(id: string, dto: UpdateKnowledgeSourceDTO): Promise<KnowledgeSource> {
    const existing = await this.getById(id);
    const snapshot = existing.toSnapshot();

    const updatedProps = {
      ...snapshot,
      ...dto,
      id,
    };

    const entity = new KnowledgeSource(updatedProps);
    const newSnapshot = entity.toSnapshot();

    await this.db.update(knowledgeSources)
      .set({
        name: newSnapshot.name,
        type: newSnapshot.type,
        providerOrPlatform: newSnapshot.providerOrPlatform,
        code: newSnapshot.code,
        status: newSnapshot.status,
        currentPeriod: newSnapshot.currentPeriod,
        totalCredits: newSnapshot.totalCredits,
        completedCredits: newSnapshot.completedCredits,
        estimatedHours: newSnapshot.estimatedHours,
        completedHours: newSnapshot.completedHours,
        certificateUrl: newSnapshot.certificateUrl,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(knowledgeSources.id, id));

    return entity;
  }

  async updateStatus(id: string, newStatus: SourceStatus): Promise<KnowledgeSource> {
    const entity = await this.getById(id);
    entity.transitionTo(newStatus);

    await this.db.update(knowledgeSources)
      .set({ status: entity.status, updatedAt: new Date().toISOString() })
      .where(eq(knowledgeSources.id, id));

    return entity;
  }

  async delete(id: string): Promise<boolean> {
    await this.getById(id); // Valida que exista
    await this.db.delete(knowledgeSources).where(eq(knowledgeSources.id, id));
    return true;
  }
}
