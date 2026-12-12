import type { ReactNode } from 'react';
import type { ValidationError } from '../validators';

export interface FieldApi {
  focus: () => void;
  touch: () => void;
  unTouch: () => void;
  enable: () => void;
  disable: () => void;
  scrollTo: () => void;
}

export interface FieldValidation {
  isValid: boolean;
  errors: readonly ValidationError[];
  /** Shown in validation summaries. */
  name?: ReactNode;
}

export interface FormField extends FieldValidation {
  id: string;
  api: Partial<FieldApi>;
}

export interface FormSnapshot {
  isValid: boolean;
  fields: readonly FormField[];
  invalidFields: readonly FormField[];
}

export interface FormStore {
  register: (id: string, validation: FieldValidation, api: Partial<FieldApi>) => () => void;
  update: (id: string, validation: FieldValidation) => void;
  getSnapshot: () => FormSnapshot;
  subscribe: (listener: () => void) => () => void;
  forEachApi: (call: (api: Partial<FieldApi>) => void) => void;
}

const sameErrors = (a: readonly ValidationError[], b: readonly ValidationError[]) =>
  a.length === b.length && a.every((error, i) => error === b[i]);

const sameValidation = (a: FieldValidation, b: FieldValidation) =>
  a.isValid === b.isValid && a.name === b.name && sameErrors(a.errors, b.errors);

const emptySnapshot: FormSnapshot = {
  isValid: true,
  fields: [],
  invalidFields: [],
};

export function createFormStore(): FormStore {
  const fields = new Map<string, FormField>();
  const listeners = new Set<() => void>();
  let snapshot = emptySnapshot;

  const commit = () => {
    const all = [...fields.values()];
    const invalidFields = all.filter((field) => !field.isValid);
    snapshot = { isValid: invalidFields.length === 0, fields: all, invalidFields };
    listeners.forEach((listener) => listener());
  };

  return {
    register(id, validation, api) {
      fields.set(id, { id, api, ...validation });
      commit();
      return () => {
        if (fields.delete(id)) commit();
      };
    },
    update(id, validation) {
      const field = fields.get(id);
      if (!field || sameValidation(field, validation)) return;
      fields.set(id, { ...field, ...validation });
      commit();
    },
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    forEachApi(call) {
      fields.forEach((field) => call(field.api));
    },
  };
}
