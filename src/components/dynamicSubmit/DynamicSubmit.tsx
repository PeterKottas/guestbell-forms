import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormStore } from '../../form/FormContext';
import { Submit, type SubmitProps } from '../submit/Submit';

export enum DynamicSubmitMode {
  Normal,
  Submitting,
  Error,
  Success,
}

export type DynamicSubmitProps = Omit<SubmitProps, 'onClick'> & {
  onClick?: (
    e: React.MouseEvent<HTMLButtonElement>,
    submitting: () => void,
    error: () => void,
    success: () => void,
    reset: () => void
  ) => void;
  submittingChildren?: React.ReactNode;
  errorChildren?: React.ReactNode;
  successChildren?: React.ReactNode;
  submittingClassName?: string;
  errorClassName?: string;
  successClassName?: string;
  normalClassName?: string;
  submitDisablesInputs?: boolean;
  resetEnablesInputs?: boolean;
};

export const DynamicSubmit = React.forwardRef<HTMLElement, DynamicSubmitProps>(function DynamicSubmit(inProps, ref) {
  const {
    onClick,
    submittingChildren,
    errorChildren,
    successChildren,
    submittingClassName,
    errorClassName,
    successClassName,
    normalClassName,
    submitDisablesInputs,
    resetEnablesInputs,
    className,
    children,
    ...submitRest
  } = useThemeProps('dynamicSubmit', inProps, {
    validateForm: true,
    submitDisablesInputs: true,
    resetEnablesInputs: true,
  });
  const store = useFormStore();
  const [buttonState, setButtonState] = React.useState(DynamicSubmitMode.Normal);
  const mounted = React.useRef(true);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const setMode = React.useCallback((mode: DynamicSubmitMode) => {
    if (mounted.current) setButtonState(mode);
  }, []);

  const submitting = React.useCallback(() => setMode(DynamicSubmitMode.Submitting), [setMode]);
  const error = React.useCallback(() => setMode(DynamicSubmitMode.Error), [setMode]);
  const success = React.useCallback(() => setMode(DynamicSubmitMode.Success), [setMode]);
  const reset = React.useCallback(() => {
    if (resetEnablesInputs) store?.forEachApi((api) => api.enable?.());
    setMode(DynamicSubmitMode.Normal);
  }, [resetEnablesInputs, setMode, store]);

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    if (submitDisablesInputs) store?.forEachApi((api) => api.disable?.());
    onClick?.(e as React.MouseEvent<HTMLButtonElement>, submitting, error, success, reset);
  };

  const stateClassName = React.useMemo(() => {
    switch (buttonState) {
      case DynamicSubmitMode.Error:
        return errorClassName ?? '';
      case DynamicSubmitMode.Submitting:
        return submittingClassName ?? '';
      case DynamicSubmitMode.Success:
        return successClassName ?? '';
      default:
        return normalClassName ?? '';
    }
  }, [buttonState, errorClassName, submittingClassName, successClassName, normalClassName]);

  const stateChildren = React.useMemo(() => {
    switch (buttonState) {
      case DynamicSubmitMode.Error:
        return errorChildren ?? children;
      case DynamicSubmitMode.Submitting:
        return submittingChildren ?? children;
      case DynamicSubmitMode.Success:
        return successChildren ?? children;
      default:
        return children;
    }
  }, [buttonState, children, errorChildren, submittingChildren, successChildren]);

  return (
    <Submit {...submitRest} ref={ref} className={clsx(className, stateClassName)} onClick={handleClick}>
      {stateChildren}
    </Submit>
  );
});

export default DynamicSubmit;
