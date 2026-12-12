import { describe, expect, it, vi } from 'vitest';
import {
  EmailValidator,
  LatitudeValidator,
  LongitudeValidator,
  NumberValidator,
  UrlValidator,
  type IBaseValidator,
} from '../../src/validators';

function runValidate(validator: IBaseValidator, value: string, isRequired = false) {
  const addError = vi.fn();
  const ok = validator.Validate(value, isRequired, addError);
  return { ok, addError, errors: addError.mock.calls.map((c) => c[0]) };
}

describe('EmailValidator', () => {
  it.each([
    ['user@example.com', true],
    ['a@b.co', true],
    ['user.name+tag@sub.domain.com', true],
    ['', false],
    ['not-an-email', false],
    ['missing@tld', false],
    ['@nodomain.com', false],
    ['spaces @bad.com', false],
  ] as const)('Validate(%j, required=%s) return value', (value, expected) => {
    const { ok, addError } = runValidate(new EmailValidator(), value, false);
    expect(ok).toBe(expected);
    if (expected) {
      expect(addError).not.toHaveBeenCalled();
    } else {
      expect(addError).toHaveBeenCalledWith('Invalid email');
    }
  });

  it.each([true, false])('ignores isRequired=%s (empty still invalid)', (isRequired) => {
    // v3 quirk: isRequired is never read in EmailValidator.ts:4-14
    const { ok, errors } = runValidate(new EmailValidator(), '', isRequired);
    expect(ok).toBe(false);
    expect(errors).toEqual(['Invalid email']);
  });
});

describe('NumberValidator', () => {
  describe('plain number', () => {
    it.each([
      ['0', true],
      ['42', true],
      ['-3.5', true],
      ['1e2', true],
      ['', true],
      ['abc', false],
      ['12abc', false],
    ] as const)('Validate(%j) without bounds', (value, expected) => {
      const { ok, addError } = runValidate(new NumberValidator(), value);
      if (value === '') {
        // v3 quirk: Number('') is 0, which passes (NumberValidator.ts:21-22)
        expect(ok).toBe(true);
        expect(addError).not.toHaveBeenCalled();
        return;
      }
      expect(ok).toBe(expected);
      if (!expected) {
        expect(addError).toHaveBeenCalledWith('Invalid number');
      }
    });
  });

  describe('min (exclusive lower bound)', () => {
    const validator = new NumberValidator({ min: 10 });

    it.each([
      ['11', true],
      ['10', false],
      ['9', false],
    ] as const)('Validate(%j) with min=10', (value, expected) => {
      const { ok, addError } = runValidate(validator, value);
      expect(ok).toBe(expected);
      if (!expected) {
        expect(addError).toHaveBeenCalledWith('Min: 10');
      }
    });
  });

  describe('max (exclusive upper bound)', () => {
    const validator = new NumberValidator({ max: 100 });

    it.each([
      ['99', true],
      ['100', false],
      ['101', false],
    ] as const)('Validate(%j) with max=100', (value, expected) => {
      const { ok, addError } = runValidate(validator, value);
      expect(ok).toBe(expected);
      if (!expected) {
        expect(addError).toHaveBeenCalledWith('Max: 100');
      }
    });
  });

  describe('minInclusive', () => {
    const validator = new NumberValidator({ minInclusive: 0 });

    it.each([
      ['0', true],
      ['0.001', true],
      ['-0.1', false],
    ] as const)('Validate(%j) with minInclusive=0', (value, expected) => {
      const { ok, addError } = runValidate(validator, value);
      expect(ok).toBe(expected);
      if (!expected) {
        expect(addError).toHaveBeenCalledWith('Min: 0');
      }
    });
  });

  describe('maxInclusive', () => {
    const validator = new NumberValidator({ maxInclusive: 90 });

    it.each([
      ['90', true],
      ['89.9', true],
      ['90.1', false],
    ] as const)('Validate(%j) with maxInclusive=90', (value, expected) => {
      const { ok, addError } = runValidate(validator, value);
      expect(ok).toBe(expected);
      if (!expected) {
        expect(addError).toHaveBeenCalledWith('Max: 90');
      }
    });
  });

  describe('combined bounds', () => {
    const validator = new NumberValidator({
      minInclusive: 1,
      maxInclusive: 5,
    });

    it.each([
      ['1', true],
      ['5', true],
      ['0', false],
      ['6', false],
    ] as const)('Validate(%j) inclusive range [1,5]', (value, expected) => {
      const { ok } = runValidate(validator, value);
      expect(ok).toBe(expected);
    });
  });

  it('ignores isRequired (invalid still fails)', () => {
    // v3 quirk: isRequired is never read in NumberValidator.ts:16-48
    const { ok, errors } = runValidate(new NumberValidator(), 'x', true);
    expect(ok).toBe(false);
    expect(errors).toEqual(['Invalid number']);
  });
});

describe('LatitudeValidator', () => {
  const validator = new LatitudeValidator();

  it.each([
    ['0', true],
    ['90', true],
    ['-90', true],
    ['45.5', true],
    ['90.1', false],
    ['-90.1', false],
    ['not-a-number', false],
  ] as const)('Validate(%j)', (value, expected) => {
    const { addError } = runValidate(validator, value);
    if (value === 'not-a-number') {
      expect(addError).toHaveBeenCalledWith('Invalid number');
    } else if (!expected) {
      expect(addError).toHaveBeenCalledWith('Invalid latitude');
    } else {
      expect(addError).not.toHaveBeenCalled();
    }
  });
});

describe('LongitudeValidator', () => {
  const validator = new LongitudeValidator();

  it.each([
    ['0', true],
    ['180', true],
    ['-180', true],
    ['179.99', true],
    ['180.1', false],
    ['-180.1', false],
    ['nope', false],
  ] as const)('Validate(%j)', (value, expected) => {
    const { addError } = runValidate(validator, value);
    if (value === 'nope') {
      expect(addError).toHaveBeenCalledWith('Invalid number');
    } else if (!expected) {
      expect(addError).toHaveBeenCalledWith('Invalid longitude');
    } else {
      expect(addError).not.toHaveBeenCalled();
    }
  });
});

describe('UrlValidator', () => {
  const validator = new UrlValidator();

  it.each([
    ['https://example.com', true],
    ['http://example.com/path?q=1', true],
    ['https://sub.example.com:8080/a/b', true],
    ['www.example.com', true],
    ['ftp://files.example.org/resource', true],
    ['', false],
    ['not a url', false],
    ['example.com', false],
  ] as const)('Validate(%j)', (value, _expected) => {
    const { addError } = runValidate(validator, value);
    if (_expected) {
      expect(addError).not.toHaveBeenCalled();
    } else {
      expect(addError).toHaveBeenCalledWith('Invalid url');
    }
  });

  it('ignores isRequired', () => {
    // v3 quirk: isRequired is never read in UrlValidator.ts:4-18
    const { ok, errors } = runValidate(new UrlValidator(), '', true);
    expect(ok).toBe(false);
    expect(errors).toEqual(['Invalid url']);
  });
});
