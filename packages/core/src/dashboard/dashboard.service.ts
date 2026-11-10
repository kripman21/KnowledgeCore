import { eq, gte, lte, and } from 'drizzle-orm';
import { knowledgeSources, subjects, deliverables } from '@knowledgecore/db';
import type { DB } from '../sources/source.service.js';

export class DashboardService {
  constructor(private readonly db: DB) {}

  async getGlobalOverview() {
    // 1. Fuentes activas
    const allSources = await this.db.select().from(knowledgeSources);
    const activeSources = allSources.filter(s => s.status === 'active');
    
    // Carrera universitaria principal
    const activeDegree = allSources.find(s => s.type === 'degree' && s.status === 'active');

    // 2. Materias activas
    const allSubjects = await this.db.select().from(subjects);
    const activeSubjects = allSubjects.filter(s => s.status === 'active');

    // Promedio general de materias con notas
    const gradedSubjects = allSubjects.filter(s => s.currentGrade != null && s.currentGrade > 0);
    const overallGpa = gradedSubjects.length > 0
      ? Number((gradedSubjects.reduce((acc, s) => acc + (s.currentGrade || 0), 0) / gradedSubjects.length).toFixed(2))
      : 0.0;

    // 3. Entregables pendientes o próximos
    const allDeliverables = await this.db.select().from(deliverables);
    const pendingDeliverables = allDeliverables
      .filter(d => d.status === 'pending' || d.status === 'in_progress')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    return {
      activeDegree: activeDegree ? {
        id: activeDegree.id,
        name: activeDegree.name,
        currentPeriod: activeDegree.currentPeriod,
        totalCredits: activeDegree.totalCredits,
        completedCredits: activeDegree.completedCredits,
        progressPercentage: activeDegree.totalCredits
          ? Number(((activeDegree.completedCredits || 0) / activeDegree.totalCredits * 100).toFixed(1))
          : 0,
      } : null,
      stats: {
        activeSourcesCount: activeSources.length,
        activeSubjectsCount: activeSubjects.length,
        pendingDeliverablesCount: pendingDeliverables.length,
        overallAverageGrade: overallGpa,
      },
      upcomingDeliverables: pendingDeliverables.slice(0, 5),
    };
  }
}
