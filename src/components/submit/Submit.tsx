import * as React from 'react';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormIsValid } from '../../form/FormContext';
import { FormValidationSummary, SubmitValidationSummary } from '../../form/FormValidationSummary';
import { Button, type ButtonProps } from '../button/Button';

export const defaultSubmitTranslations = {
  hangOn: 'Hang on' as React.ReactNode,
  needsFixing: '... needs fixing' as React.ReactNode,
};

export type SubmitTranslations = Partial<typeof defaultSubmitTranslations>;

export interface SubmitProps extends ButtonProps {
  /** Disable while the enclosing Form is invalid. */
  validateForm?: boolean;
  /** The button's HTML title while it's disabled. */
  disabledTitle?: string;
  /** While the Form is invalid, the tooltip lists what needs fixing. */
  showValidationSummaryTooltip?: boolean;
  translations?: SubmitTranslations;
}

export const Submit = React.forwardRef<HTMLElement, SubmitProps>(function Submit(inProps, ref) {
  const {
    validateForm,
    disabledTitle,
    showValidationSummaryTooltip,
    translations,
    tooltip,
    tooltipProps,
    buttonProps,
    disabled: disabledProp,
    ...buttonRest
  } = useThemeProps('submit', inProps, {
    validateForm: true,
    showValidationSummaryTooltip: true,
    translations: defaultSubmitTranslations,
  });
  const isFormValid = useFormIsValid();
  const disabled = Boolean(disabledProp || (validateForm && !isFormValid));

  const summary = showValidationSummaryTooltip && !isFormValid && (
    <FormValidationSummary
      title={translations.hangOn}
      footer={translations.needsFixing}
      containerClassName=""
      headerClassName="submitValidationSummary__header"
      footerClassName="submitValidationSummary__footer"
      Component={SubmitValidationSummary}
    />
  );

  return (
    <Button
      {...buttonRest}
      ref={ref}
      disabled={disabled}
      buttonProps={{
        ...buttonProps,
        type: 'submit',
        title: disabled ? disabledTitle : buttonProps?.title,
      }}
      tooltip={tooltip || summary || undefined}
      tooltipProps={{
        tooltipClassName: tooltip ? undefined : 'guestbell-tooltip--validation',
        ...tooltipProps,
      }}
    />
  );
});
