import type { IBaseValidator } from './base';

export interface NumberValidatorConfig {
  /** Exclusive lower bound. */
  min?: number;
  /** Exclusive upper bound. */
  max?: number;
  minInclusive?: number;
  maxInclusive?: number;
}

export class NumberValidator implements IBaseValidator {
  private readonly config: NumberValidatorConfig;

  constructor(config: NumberValidatorConfig = {}) {
    this.config = config;
  }

  public Validate(value: string, _isRequired: boolean, addError: (error: string) => void): boolean {
    const num = Number(value);
    if (Number.isNaN(num)) {
      addError('Invalid number');
      return false;
    }
    const { min, max, minInclusive, maxInclusive } = this.config;
    if (min !== undefined && num <= min) {
      addError('Min: ' + min);
      return false;
    }
    if (max !== undefined && num >= max) {
      addError('Max: ' + max);
      return false;
    }
    if (minInclusive !== undefined && num < minInclusive) {
      addError('Min: ' + minInclusive);
      return false;
    }
    if (maxInclusive !== undefined && num > maxInclusive) {
      addError('Max: ' + maxInclusive);
      return false;
    }
    return true;
  }
}
