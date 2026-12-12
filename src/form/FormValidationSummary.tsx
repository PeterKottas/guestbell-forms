import * as React from 'react';
import clsx from 'clsx';
import type { FormField } from './formStore';
import { useFormSnapshot } from './FormContext';
import { Button } from '../components/button/Button';
import { MyLocationIcon } from '../icons';

export interface FormValidationSummaryComponentProps {
  invalidFields: readonly FormField[];
}

export interface FormValidationSummaryProps {
  containerClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
  title?: React.ReactNode;
  footer?: React.ReactNode;
  Component?: React.ComponentType<FormValidationSummaryComponentProps>;
}

export const locateField = (field: FormField) => {
  field.api.scrollTo?.();
  field.api.focus?.();
};

const canLocate = (field: FormField) => Boolean(field.api.focus && field.api.scrollTo);

export function DefaultFormValidationSummaryComponent({ invalidFields }: FormValidationSummaryComponentProps) {
  return (
    <>
      {invalidFields.map((field) => (
        <div key={field.id} className="formValidationSummary__item">
          <div className="formValidationSummary__item__header">{field.name || 'unknown'}</div>
          <div className="formValidationSummary__item__errors">
            {field.errors.map((error, index) => (
              <span className="formValidationSummary__item__error" key={index}>
                {error}
              </span>
            ))}
          </div>
          <div style={{ flex: 'auto' }} />
          {canLocate(field) && (
            <Button
              icon
              className="formValidationSummary__item__locate-button"
              circular
              type="error"
              small
              blank
              onClick={() => locateField(field)}
            >
              <MyLocationIcon />
            </Button>
          )}
        </div>
      ))}
    </>
  );
}

export function SubmitValidationSummary({ invalidFields }: FormValidationSummaryComponentProps) {
  return (
    <>
      {invalidFields.map((field) => (
        <div key={field.id} className="submitValidationSummary__item">
          <div className="submitValidationSummary__item__header">{field.name || 'unknown'}</div>
          <div style={{ flex: 'auto' }} />
          {canLocate(field) && (
            <Button
              icon
              className="submitValidationSummary__item__locate-button"
              circular
              type="white"
              small
              blank
              onClick={() => locateField(field)}
            >
              <MyLocationIcon />
            </Button>
          )}
        </div>
      ))}
    </>
  );
}

/** Lists the invalid fields of the nearest Form; renders nothing while it's valid. */
export function FormValidationSummary({
  containerClassName = 'formValidationSummary',
  headerClassName = 'formValidationSummary__header',
  footerClassName = 'formValidationSummary__footer',
  title = 'Hang on',
  footer = '... needs fixing',
  Component = DefaultFormValidationSummaryComponent,
}: FormValidationSummaryProps) {
  const { invalidFields } = useFormSnapshot();
  if (invalidFields.length === 0) return null;
  return (
    <div className={clsx(containerClassName)}>
      {title && <div className={clsx(headerClassName)}>{title}</div>}
      <Component invalidFields={invalidFields} />
      {footer && <div className={clsx(footerClassName)}>{footer}</div>}
    </div>
  );
}
