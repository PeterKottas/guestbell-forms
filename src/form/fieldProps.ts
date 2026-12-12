import * as React from 'react';
import type { IBaseValidator, ValidationError, ValidatorTypes } from '../validators';
import { runValidation, type ValidationResult } from '../validators/runValidation';
import type { TooltipProps } from '../tooltip/Tooltip';

export const defaultBaseTranslations = {
  required: 'Required' as React.ReactNode,
};

export type BaseTranslations = Partial<typeof defaultBaseTranslations>;

/** Props every guestbell input accepts. */
export interface FieldProps<TTranslations extends BaseTranslations = BaseTranslations> {
  id?: string;
  className?: string;
  disabled?: boolean;
  label?: React.ReactNode;
  /** Wraps the field in an InputGroup with this title. */
  title?: React.ReactNode;
  tooltip?: React.ReactNode;
  tooltipProps?: TooltipProps;
  required?: boolean;
  validators?: readonly ValidatorTypes[];
  customValidators?: readonly IBaseValidator[];
  /** The field's name in validation summaries; falls back to title, then label. */
  validationName?: React.ReactNode;
  /** When the field starts showing its errors. */
  touchOn?: 'focus' | 'blur';
  /** Don't register with the enclosing Form. */
  ignoreContext?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Extra errors to show, e.g. from the server. They don't block the Form. */
  errors?: readonly ValidationError[];
  onErrorsChanged?: (errors: ValidationError[]) => void;
  showValidation?: boolean;
  defaultTouched?: boolean;
  translations?: TTranslations;
  inputGroupClassName?: string;
  infoText?: React.ReactNode;
}

export const fieldName = (props: Pick<FieldProps, 'validationName' | 'title' | 'label'>) =>
  props.validationName || props.title || props.label;

export const useValueValidation = (
  value: string,
  { required, validators, customValidators }: Pick<FieldProps, 'required' | 'validators' | 'customValidators'>,
  requiredMessage: ValidationError
): ValidationResult =>
  React.useMemo(
    () => runValidation(value, { required, validators, customValidators, requiredMessage }),
    [value, required, validators, customValidators, requiredMessage]
  );

/** Local state that follows `prop` whenever the prop itself changes. */
export function useSyncedState<T>(prop: T, toState: (prop: T) => T = (p) => p) {
  const [state, setState] = React.useState(() => toState(prop));
  const [previous, setPrevious] = React.useState(prop);
  if (!Object.is(previous, prop)) {
    setPrevious(prop);
    setState(toState(prop));
  }
  return [state, setState] as const;
}
