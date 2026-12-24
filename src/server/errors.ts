import { type FieldError } from '@/shared/api';

/** The input is invalid. Carries one entry per offending field. */
export class ValidationError extends Error {
  override name = 'ValidationError';

  /** Field-level errors, with dotted paths. */
  readonly errors: FieldError[];

  /** @param errors - Field-level errors, with dotted paths. */
  constructor(errors: FieldError[]) {
    super(errors.at(0)?.message ?? 'Invalid input');
    this.errors = errors;
  }
}
