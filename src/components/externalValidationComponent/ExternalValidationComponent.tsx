import * as React from 'react';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { ValidationError } from '../../validators';

export interface ExternalValidationComponentProps {
  isValid?: boolean;
  errors?: readonly ValidationError[];
  validationName?: React.ReactNode;
  ignoreContext?: boolean;
}

const noErrors: ValidationError[] = [];

/** Registers validity computed elsewhere with the enclosing Form. Renders nothing. */
export function ExternalValidationComponent(inProps: ExternalValidationComponentProps) {
  const {
    isValid = true,
    errors,
    validationName,
    ignoreContext,
  } = useThemeProps('externalValidationComponent', inProps);
  const validation = React.useMemo(() => ({ isValid, errors: errors ? [...errors] : noErrors }), [isValid, errors]);
  useFormField({ validation, name: validationName, ignoreContext });
  return null;
}
