import type { ReactNode } from 'react';

export type ValidationError = ReactNode;

export interface IBaseValidator {
  Validate(value: string, isRequired: boolean, addError: (error: string) => void): boolean;
}

export type ValidatorTypes = 'email' | 'number' | 'latitude' | 'longitude' | 'url';
