import type { IBaseValidator } from './base';

const urlPattern =
  /((([A-Za-z]{3,9}:(?:\/\/)?)(?:[-;:&=+$,\w]+@)?[A-Za-z0-9.-]+(:[0-9]+)?|(?:www\.|[-;:&=+$,\w]+@)[A-Za-z0-9.-]+)((?:\/[+~%/.\w-_]*)?\??(?:[-+=&;%@.\w_]*)#?(?:\w*))?)/;

export class UrlValidator implements IBaseValidator {
  public Validate(value: string, _isRequired: boolean, addError: (error: string) => void): boolean {
    if (urlPattern.test(value)) {
      return true;
    }
    addError('Invalid url');
    return false;
  }
}
