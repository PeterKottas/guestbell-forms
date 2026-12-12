import * as React from 'react';
import type { ValidationError } from '../validators';
import type { ValidationResult } from '../validators/runValidation';
import type { FieldApi } from './formStore';
import { useFormStore } from './FormContext';
import { useIsomorphicLayoutEffect, useLatest, useStableCallback } from '../utils/hooks';

export interface UseFormFieldOptions {
  /** This field's own validation. External `errors` are shown but don't block the form. */
  validation: ValidationResult;
  /** How the field is named in validation summaries. */
  name?: React.ReactNode;
  errors?: readonly ValidationError[];
  ignoreContext?: boolean;
  touchOn?: 'focus' | 'blur';
  defaultTouched?: boolean;
  disabled?: boolean;
  showValidation?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onErrorsChanged?: (errors: ValidationError[]) => void;
  /** The element `focus()` moves to. */
  focusRef?: React.RefObject<HTMLElement | null>;
}

export interface FormFieldState {
  api: FieldApi;
  containerRef: React.RefObject<HTMLDivElement>;
  touched: boolean;
  focused: boolean;
  /** The disabled prop, or a Form-wide disable (e.g. while submitting). */
  disabled: boolean;
  handleFocus: () => void;
  handleBlur: () => void;
  /** `validation__success` until touched, then reflects own and external errors. */
  validationClass: 'validation__success' | 'validation__error';
  /** Own errors followed by external ones. */
  shownErrors: ValidationError[];
}

const sameErrors = (a: readonly ValidationError[], b: readonly ValidationError[]) =>
  a.length === b.length && a.every((error, i) => error === b[i]);

export function useFormField({
  validation,
  name,
  errors: externalErrors,
  ignoreContext = false,
  touchOn = 'focus',
  defaultTouched = false,
  disabled: disabledProp = false,
  showValidation = true,
  onFocus,
  onBlur,
  onErrorsChanged,
  focusRef,
}: UseFormFieldOptions): FormFieldState {
  const store = useFormStore();
  const id = React.useId();
  const containerRef = React.useRef<HTMLDivElement>(null) as React.RefObject<HTMLDivElement>;
  const [touched, setTouched] = React.useState(defaultTouched);
  const [focused, setFocused] = React.useState(false);
  const [formDisabled, setFormDisabled] = React.useState(false);

  const handleFocus = useStableCallback(() => {
    if (disabledProp) return;
    onFocus?.();
    setFocused(true);
    if (touchOn === 'focus') setTouched(true);
  });

  const handleBlur = useStableCallback(() => {
    onBlur?.();
    setFocused(false);
    if (touchOn === 'blur') setTouched(true);
  });

  const focus = useStableCallback(() => {
    focusRef?.current?.focus();
    onFocus?.();
    setTouched(true);
  });

  const api = React.useMemo<FieldApi>(
    () => ({
      focus,
      touch: () => setTouched(true),
      unTouch: () => setTouched(false),
      enable: () => setFormDisabled(false),
      disable: () => setFormDisabled(true),
      scrollTo: () => containerRef.current?.scrollIntoView?.({ behavior: 'smooth' }),
    }),
    [focus]
  );

  const latest = useLatest({ validation, name });
  const registered = Boolean(store) && !ignoreContext;

  useIsomorphicLayoutEffect(() => {
    if (!store || ignoreContext) return;
    const { validation: v, name: n } = latest.current;
    return store.register(id, { isValid: v.isValid, errors: v.errors, name: n }, api);
  }, [store, ignoreContext, id, api]);

  useIsomorphicLayoutEffect(() => {
    if (registered) {
      store!.update(id, { isValid: validation.isValid, errors: validation.errors, name });
    }
  });

  const previousErrors = React.useRef<readonly ValidationError[]>(validation.errors);
  React.useEffect(() => {
    if (!sameErrors(previousErrors.current, validation.errors)) {
      previousErrors.current = validation.errors;
      onErrorsChanged?.(validation.errors);
    }
  });

  const shownErrors = React.useMemo(
    () => [...validation.errors, ...(externalErrors ?? [])],
    [validation.errors, externalErrors]
  );
  const hasErrors = !validation.isValid || shownErrors.length > 0;

  return {
    api,
    containerRef,
    touched,
    focused,
    disabled: disabledProp || formDisabled,
    handleFocus,
    handleBlur,
    validationClass: showValidation && touched && hasErrors ? 'validation__error' : 'validation__success',
    shownErrors,
  };
}
