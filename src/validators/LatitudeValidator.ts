import type { IBaseValidator } from './base';
import { NumberValidator } from './NumberValidator';

export class LatitudeValidator implements IBaseValidator {
  public Validate(value: string, isRequired: boolean, addError: (error: string) => void): boolean {
    if (!new NumberValidator().Validate(value, isRequired, addError)) {
      return false;
    }
    const num = Number(value);
    if (num < -90 || num > 90) {
      addError('Invalid latitude');
      return false;
    }
    return true;
  }
}
