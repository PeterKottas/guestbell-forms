import type { IBaseValidator } from './base';
import { NumberValidator } from './NumberValidator';

export class LongitudeValidator implements IBaseValidator {
  public Validate(value: string, isRequired: boolean, addError: (error: string) => void): boolean {
    if (!new NumberValidator().Validate(value, isRequired, addError)) {
      return false;
    }
    const num = Number(value);
    if (num < -180 || num > 180) {
      addError('Invalid longitude');
      return false;
    }
    return true;
  }
}
