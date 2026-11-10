import { ValidationError, InvalidStateTransitionError } from '../errors.js';

export type SourceType = 'degree' | 'course' | 'workshop';
export type SourceStatus = 'active' | 'completed' | 'paused' | 'planned';

export interface KnowledgeSourceProps {
  id: string;
  name: string;
  type: SourceType;
  providerOrPlatform?: string | null;
  code?: string | null;
  status: SourceStatus;
  currentPeriod?: string | null;
  totalCredits?: number | null;
  completedCredits?: number | null;
  estimatedHours?: number | null;
  completedHours?: number | null;
  certificateUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Entidad de Dominio: KnowledgeSource
 * Encapsula el estado, las invariantes de negocio y el comportamiento polimórfico de la fuente.
 */
export class KnowledgeSource {
  private props: KnowledgeSourceProps;

  constructor(props: KnowledgeSourceProps) {
    this.validate(props);
    this.props = { ...props };
  }

  private validate(props: KnowledgeSourceProps): void {
    if (!props.name || props.name.trim().length === 0) {
      throw new ValidationError('El nombre de la fuente de conocimiento es obligatorio.');
    }

    if (props.type === 'degree') {
      if (props.totalCredits == null || props.totalCredits <= 0) {
        throw new ValidationError('Una carrera universitaria (degree) debe tener un total de créditos (UC) mayor a 0.');
      }
      if (props.completedCredits != null && props.completedCredits > props.totalCredits) {
        throw new ValidationError('Los créditos completados no pueden superar el total de créditos de la carrera.');
      }
    } else {
      if (props.totalCredits != null || props.completedCredits != null) {
        throw new ValidationError('Los cursos y talleres no utilizan unidades de crédito (UC). Deben ser null.');
      }
    }
  }

  // Getters (Encapsulamiento)
  get id(): string { return this.props.id; }
  get name(): string { return this.props.name; }
  get type(): SourceType { return this.props.type; }
  get providerOrPlatform(): string | null | undefined { return this.props.providerOrPlatform; }
  get code(): string | null | undefined { return this.props.code; }
  get status(): SourceStatus { return this.props.status; }
  get currentPeriod(): string | null | undefined { return this.props.currentPeriod; }
  get totalCredits(): number | null | undefined { return this.props.totalCredits; }
  get completedCredits(): number | null | undefined { return this.props.completedCredits; }
  get estimatedHours(): number | null | undefined { return this.props.estimatedHours; }
  get completedHours(): number | null | undefined { return this.props.completedHours; }
  get certificateUrl(): string | null | undefined { return this.props.certificateUrl; }

  // Métodos de Comportamiento de Dominio
  public calculateProgressPercentage(): number {
    if (this.props.type === 'degree' && this.props.totalCredits) {
      return Number(((this.props.completedCredits || 0) / this.props.totalCredits * 100).toFixed(1));
    }
    if (this.props.estimatedHours && this.props.estimatedHours > 0) {
      return Number(((this.props.completedHours || 0) / this.props.estimatedHours * 100).toFixed(1));
    }
    return this.props.status === 'completed' ? 100.0 : 0.0;
  }

  public transitionTo(newStatus: SourceStatus): void {
    const validTransitions: Record<SourceStatus, SourceStatus[]> = {
      planned: ['active', 'paused'],
      active: ['completed', 'paused'],
      paused: ['active', 'completed'],
      completed: ['active'],
    };

    if (this.props.status !== newStatus && !validTransitions[this.props.status]?.includes(newStatus)) {
      throw new InvalidStateTransitionError(this.props.status, newStatus);
    }

    this.props.status = newStatus;
  }

  public toSnapshot(): KnowledgeSourceProps {
    return { ...this.props };
  }
}
