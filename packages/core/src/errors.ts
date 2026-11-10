export class DomainError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string, id: string) {
    super(`${entity} con ID "${id}" no fue encontrado.`, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class InvalidStateTransitionError extends DomainError {
  constructor(from: string, to: string) {
    super(`Transición de estado inválida de "${from}" hacia "${to}".`, 'INVALID_STATE_TRANSITION');
    this.name = 'InvalidStateTransitionError';
  }
}

export class DeliverableWeightExceededError extends DomainError {
  constructor(currentTotal: number, newWeight: number) {
    super(
      `La ponderación excede el 100%. Ponderación actual: ${currentTotal}%, nuevo valor intentado: ${newWeight}% (suma: ${currentTotal + newWeight}%).`,
      'DELIVERABLE_WEIGHT_EXCEEDED'
    );
    this.name = 'DeliverableWeightExceededError';
  }
}
