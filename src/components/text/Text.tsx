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
import { Button } from '../button/Button';
import { AddIcon } from '../../icons';
import { useMergedRefs } from '../../utils/hooks';

export interface TextHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface TextProps extends FieldProps<BaseTranslations> {
  value?: string;
  /** The native change event. */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (value: string, isValid: boolean) => void;
  /** Return false to reject a keystroke. */
  onTheFlightValidate?: (value: string) => boolean;
  /** Number mode: use instead of `value`. */
  number?: number | null;
  onNumberChange?: (number: number | undefined, isValid: boolean) => void;
  placeholder?: string;
  stopClickPropagation?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  readOnly?: boolean;
  type?: React.HTMLInputTypeAttribute;
  maxLength?: number;
  autoComplete?: string;
  name?: string;
  showClearButton?: boolean;
  after?: React.ReactNode;
  before?: React.ReactNode;
  /** Size the input to its content. */
  sizeFromValue?: boolean;
  onClick?: (e: React.MouseEvent<HTMLInputElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  children?: React.ReactNode;
}

const numberToText = (n: number | null | undefined) => (n === undefined || n === null ? '' : n.toString());

const clearInput = (input: HTMLInputElement | null) => {
  if (!input) return;
  const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
  setValue?.call(input, '');
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

export const Text = React.forwardRef<TextHandle, TextProps>(function Text(inProps, ref) {
  const props = useThemeProps('text', inProps, {
    type: 'text' as React.HTMLInputTypeAttribute,
    stopClickPropagation: true,
    translations: defaultBaseTranslations,
  });
  const numberMode = props.number !== undefined || props.onNumberChange !== undefined;
  const source = numberMode ? numberToText(props.number) : (props.value ?? '');

  const [text, setText] = React.useState(source);
  const [previousSource, setPreviousSource] = React.useState(source);
  if (previousSource !== source) {
    setPreviousSource(source);
    // In number mode "1." and "1" are the same number; keep what's being typed.
    if (!numberMode || Number(text) !== props.number || text === '') setText(source);
  }

  const generatedId = React.useId();
  const inputId = props.id ?? generatedId;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const mergedInputRef = useMergedRefs(inputRef, props.inputRef);
  const requiredMessage = props.translations.required;
  const validation = useValueValidation(text, props, requiredMessage);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    if (props.onTheFlightValidate && !props.onTheFlightValidate(next)) return;
    setText(next);
    const { isValid } = runValidation(next, { ...props, requiredMessage });
    props.onChange?.(e);
    props.onValueChange?.(next, isValid);
    if (numberMode && props.onNumberChange) {
      if (next === '') {
        if (props.number !== undefined && props.number !== null) props.onNumberChange(undefined, isValid);
      } else if (!Number.isNaN(Number(next)) && Number(next) !== props.number) {
        props.onNumberChange(Number(next), isValid);
      }
    }
  };

  const clearButtonHidden = !text.length || props.disabled;

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        className={clsx('input__base text-input', field.validationClass, props.className, {
          'text-input--readOnly': props.readOnly,
          'text-input--hasPlaceholder': props.placeholder,
        })}
        onClick={(e) => props.stopClickPropagation && e.stopPropagation()}
        ref={field.containerRef}
      >
        {props.children}
        <div className="text-input__textWrapper">
          {props.before}
          <input
            {...props.inputProps}
            id={inputId}
            name={props.name}
            ref={mergedInputRef}
            placeholder={props.placeholder}
            disabled={field.disabled}
            required={props.required}
            className={text ? 'filled' : ''}
            onChange={handleChange}
            value={text}
            onBlur={field.handleBlur}
            onFocus={field.handleFocus}
            readOnly={props.readOnly}
            onKeyDown={props.onKeyDown}
            type={props.type}
            onClick={props.onClick}
            maxLength={props.maxLength}
            autoComplete={props.autoComplete}
            size={props.sizeFromValue ? text.length || 1 : undefined}
          />
          {props.after}
          {!props.readOnly && props.showClearButton && (
            <Button
              id={props.id ? props.id + '-clear-button' : undefined}
              disabled={clearButtonHidden}
              unobtrusive
              noShadow
              onClick={() => clearInput(inputRef.current)}
              className={clsx('text-input__clearButton line-height--0', {
                'text-input__clearButton--hidden': clearButtonHidden,
              })}
            >
              <AddIcon className="transform-rotate--45 line-height--0" />
            </Button>
          )}
          <span className="highlight" />
          <span className="bar" />
          <FieldMessages
            errors={field.shownErrors}
            infoText={props.infoText}
            isValid={validation.isValid}
            hidden={props.disabled || props.showValidation === false}
          />
          {props.label && (
            <label htmlFor={inputId} className={props.readOnly ? 'label--focused' : ''}>
              <FieldLabel
                label={props.label}
                title={props.title}
                tooltip={props.tooltip}
                tooltipProps={props.tooltipProps}
              />
            </label>
          )}
        </div>
      </div>
    </InputGroup>
  );
});
