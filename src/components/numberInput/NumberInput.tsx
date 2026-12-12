import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { FieldApi } from '../../form/formStore';
import {
  defaultBaseTranslations,
  fieldName,
  useValueValidation,
  type BaseTranslations,
  type FieldProps,
} from '../../form/fieldProps';
import { runValidation } from '../../validators/runValidation';
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';
import { KeyboardArrowDownIcon } from '../../icons';
import { useMergedRefs } from '../../utils/hooks';

export interface NumberInputHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface NumberInputProps extends FieldProps<BaseTranslations> {
  value?: never;
  onChange?: never;
  onNumberChange: (num: number) => void;
  onValueChange?: (num: number, isValid: boolean) => void;
  number: number;
  min?: number;
  max?: number;
  unit?: string;
  placeholder?: string;
}

export const NumberInput = React.forwardRef<NumberInputHandle, NumberInputProps>(function NumberInput(inProps, ref) {
  const props = useThemeProps('numberInput', inProps, {
    placeholder: '',
    translations: defaultBaseTranslations,
  });

  const inputRef = React.useRef<HTMLInputElement>(null);
  const mergedInputRef = useMergedRefs(inputRef);
  const [currentText, setCurrentText] = React.useState<string | undefined>(undefined);
  const requiredMessage = props.translations.required;
  const valueForValidation = currentText !== undefined ? currentText : String(props.number ?? '');
  const validation = useValueValidation(valueForValidation, props, requiredMessage);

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

  const handleLimits = (num: number) => {
    let next = num;
    if (props.min !== undefined && num - props.min <= 0) next = props.min;
    else if (props.max !== undefined && props.max - num <= 0) next = props.max;
    props.onNumberChange(next);
    const { isValid } = runValidation(String(next), { ...props, requiredMessage });
    props.onValueChange?.(next, isValid);
  };

  const commitState = () => {
    if (currentText !== undefined) {
      const num = Number(currentText);
      if (!Number.isNaN(num)) handleLimits(num);
      setCurrentText(undefined);
    }
  };

  const onBlur = () => {
    commitState();
    field.handleBlur();
  };

  const removeUnitClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    handleLimits((props.number || 0) - 1);
  };

  const addUnitClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    handleLimits((props.number || 0) + 1);
  };

  const onUnitChanged = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentText(e.target.value);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitState();
  };

  const displayValue = currentText !== undefined ? currentText : props.number;

  return (
    <InputGroup title={props.title} className={props.inputGroupClassName} tooltip={props.tooltip}>
      <div
        {...(props.id && { id: props.id })}
        className={clsx('input__base number-input', field.validationClass, props.className)}
        ref={field.containerRef}
      >
        <div className="">
          <div className="number-input__arrows__container">
            <button
              className="plus"
              onClick={addUnitClick}
              {...(props.id && { id: props.id + '-add-hours-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
            <div className="input-padding">
              <input
                {...(props.id && { id: props.id + '-input' })}
                ref={mergedInputRef}
                disabled={field.disabled}
                required={props.required}
                className={clsx('number-input__time', { filled: props.number !== undefined })}
                onChange={onUnitChanged}
                value={displayValue}
                onBlur={onBlur}
                onFocus={field.handleFocus}
                type="number"
                onKeyDown={onKeyDown}
                placeholder={props.placeholder}
              />
              <span className="highlight" />
            </div>
            <button
              className="minus"
              onClick={removeUnitClick}
              {...(props.id && { id: props.id + '-subtract-hours-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
          </div>
          {props.unit}
        </div>
        <FieldMessages
          errors={field.shownErrors}
          infoText={props.infoText}
          isValid={validation.isValid}
          hidden={props.disabled || props.showValidation === false}
        />
        <span className="highlight" />
        <span className={clsx('bar', { focused: field.focused })} />
        {props.label && (
          <label className={clsx('number-input__label label--focused')}>
            <FieldLabel
              label={props.label}
              title={props.title}
              tooltip={props.tooltip}
              tooltipProps={props.tooltipProps}
            />
          </label>
        )}
      </div>
    </InputGroup>
  );
});
