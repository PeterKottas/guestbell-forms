import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { FieldApi } from '../../form/formStore';
import { defaultBaseTranslations, fieldName, type BaseTranslations, type FieldProps } from '../../form/fieldProps';
import { FieldLabel, FieldMessages, FieldTooltip } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';

export interface CheckboxHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface CheckboxProps extends FieldProps<BaseTranslations> {
  /** Controlled when a boolean. With `supportsIndeterminate`, null or undefined shows the indeterminate state. */
  checked?: boolean | null;
  /** The native change event. */
  onChecked?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCheckedChange?: (checked: boolean, isValid: boolean) => void;
  /** Clicks anywhere on the checkbox and its label, e.g. to stop them reaching a clickable table row. */
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  supportsIndeterminate?: boolean;
  value?: string;
  children?: React.ReactNode;
  after?: React.ReactNode;
  before?: React.ReactNode;
}

export const Checkbox = React.forwardRef<CheckboxHandle, CheckboxProps>(function Checkbox(inProps, ref) {
  const props = useThemeProps('checkbox', inProps, { translations: defaultBaseTranslations });
  const controlled = typeof props.checked === 'boolean';
  const [localChecked, setLocalChecked] = React.useState(Boolean(props.checked));
  const checked = controlled ? Boolean(props.checked) : localChecked;
  const indeterminate = Boolean(props.supportsIndeterminate && !controlled);

  const requiredMessage = props.translations.required;
  const validation = React.useMemo(
    () => (props.required && !checked ? { isValid: false, errors: [requiredMessage] } : { isValid: true, errors: [] }),
    [props.required, checked, requiredMessage]
  );

  const inputRef = React.useRef<HTMLInputElement>(null);
  const field = useFormField({
    validation,
    name: fieldName(props),
    errors: props.errors,
    ignoreContext: props.ignoreContext,
    touchOn: props.touchOn,
    defaultTouched: props.defaultTouched,
    disabled: props.disabled,
    showValidation: props.showValidation,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
    onErrorsChanged: props.onErrorsChanged,
    focusRef: inputRef,
  });

  React.useImperativeHandle(
    ref,
    () => ({
      ...field.api,
      get input() {
        return inputRef.current;
      },
    }),
    [field.api]
  );

  React.useEffect(() => {
    if (inputRef.current && inputRef.current.indeterminate !== indeterminate) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (field.disabled) return;
    const next = !checked;
    if (!controlled) setLocalChecked(next);
    props.onChecked?.(e);
    props.onCheckedChange?.(next, !(props.required && !next));
  };

  const input = (
    <input
      id={props.id}
      ref={inputRef}
      value={props.value || ''}
      type="checkbox"
      required={props.required}
      checked={checked}
      onChange={handleChange}
      onBlur={field.handleBlur}
      onFocus={field.handleFocus}
      onKeyDown={(e) => {
        if (!field.disabled && e.key === 'Enter') inputRef.current?.click();
      }}
      tabIndex={field.disabled ? -1 : 0}
    />
  );

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        className={clsx('input__base checkbox-input', field.validationClass, props.className, {
          'checkbox-input--with-label': Boolean(props.label),
          'checkbox-input--disabled': field.disabled,
        })}
        ref={field.containerRef}
        onClick={props.onClick}
      >
        {props.children}
        <div className="checkbox-input__checkbox__wrapper">
          {props.before}
          {props.title && !props.label && input}
          {!props.title && !props.label && (
            <FieldTooltip tooltip={props.tooltip} tooltipProps={props.tooltipProps}>
              {input}
            </FieldTooltip>
          )}
          <FieldMessages
            errors={field.shownErrors}
            infoText={props.infoText}
            isValid={validation.isValid}
            hidden={props.disabled || props.showValidation === false}
          />
          {props.label && (
            <label className="checkbox-input__label">
              {input}
              <FieldLabel
                label={props.label}
                title={props.title}
                tooltip={props.tooltip}
                tooltipProps={props.tooltipProps}
              />
            </label>
          )}
          {props.after}
        </div>
      </div>
    </InputGroup>
  );
});
