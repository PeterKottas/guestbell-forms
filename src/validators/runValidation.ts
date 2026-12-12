import type { IBaseValidator, ValidationError, ValidatorTypes } from './base';
import { EmailValidator } from './EmailValidator';
import { LatitudeValidator } from './LatitudeValidator';
import { LongitudeValidator } from './LongitudeValidator';
import { NumberValidator } from './NumberValidator';
import { UrlValidator } from './UrlValidator';

export interface ValidationRules {
  required?: boolean;
  validators?: readonly ValidatorTypes[];
  customValidators?: readonly IBaseValidator[];
  requiredMessage: ValidationError;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

const builtIn: Record<ValidatorTypes, IBaseValidator> = {
  email: new EmailValidator(),
  number: new NumberValidator(),
  latitude: new LatitudeValidator(),
  longitude: new LongitudeValidator(),
  url: new UrlValidator(),
};

/** An empty optional value is always valid; validators only see non-empty values. */
export function runValidation(
  value: string,
  { required = false, validators, customValidators, requiredMessage }: ValidationRules
): ValidationResult {
  if (!value) {
    return required ? { isValid: false, errors: [requiredMessage] } : { isValid: true, errors: [] };
  }
  const errors: ValidationError[] = [];
  const addError = (error: string) => errors.push(error);
  let isValid = true;
  for (const name of validators ?? []) {
    const validator = builtIn[name];
    if (!validator) throw new Error(`Validator ${name} not implemented`);
    if (!validator.Validate(value, required, addError)) isValid = false;
  }
  for (const validator of customValidators ?? []) {
    if (!validator.Validate(value, required, addError)) isValid = false;
  }
  return { isValid, errors };
}
