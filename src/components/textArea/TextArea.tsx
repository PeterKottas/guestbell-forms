import * as React from 'react';
import clsx from 'clsx';
import { TextareaAutosize } from '@mui/material';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { FieldApi } from '../../form/formStore';
import {
  defaultBaseTranslations,
  fieldName,
  useSyncedState,
  useValueValidation,
  type BaseTranslations,
  type FieldProps,
} from '../../form/fieldProps';
import { runValidation } from '../../validators/runValidation';
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';
import { useMergedRefs } from '../../utils/hooks';

export interface TextAreaHandle extends FieldApi {
  textArea: HTMLTextAreaElement | null;
}

export interface TextAreaProps extends FieldProps<BaseTranslations> {
  value?: string;
  /** The native change event. */
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onValueChange?: (value: string, isValid: boolean) => void;
  placeholder?: string;
  stopClickPropagation?: boolean;
  inputRef?: React.Ref<HTMLTextAreaElement>;
  readOnly?: boolean;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  name?: string;
  onClick?: (e: React.MouseEvent<HTMLTextAreaElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

export const TextArea = React.forwardRef<TextAreaHandle, TextAreaProps>(function TextArea(inProps, ref) {
  const props = useThemeProps('textArea', inProps, {
    stopClickPropagation: true,
    translations: defaultBaseTranslations,
  });
  const [text, setText] = useSyncedState(props.value ?? '');
  const generatedId = React.useId();
  const inputId = props.id ?? generatedId;
  const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
  const mergedRef = useMergedRefs(textAreaRef, props.inputRef);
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
    focusRef: textAreaRef,
  });

  React.useImperativeHandle(
    ref,
    () => ({
      ...field.api,
      get textArea() {
        return textAreaRef.current;
      },
    }),
    [field.api]
  );

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    setText(next);
    props.onChange?.(e);
    props.onValueChange?.(next, runValidation(next, { ...props, requiredMessage }).isValid);
  };

  return (
    <InputGroup title={props.title} className={props.inputGroupClassName} tooltip={props.tooltip}>
      <div
        className={clsx('input__base textArea-input', field.validationClass, props.className, {
          'textArea-input--readOnly': props.readOnly,
          'textArea-input--withPlaceholder': props.placeholder,
        })}
        onClick={(e) => props.stopClickPropagation && e.stopPropagation()}
        ref={field.containerRef}
      >
        <TextareaAutosize
          id={inputId}
          name={props.name}
          ref={mergedRef}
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
          minRows={props.minRows}
          maxRows={props.maxRows}
          maxLength={props.maxLength}
          onClick={props.onClick}
        />
        <span className="highlight" />
        <span className="bar" />
        <FieldMessages
          errors={field.shownErrors}
          infoText={props.infoText}
          isValid={validation.isValid}
          hidden={props.disabled || props.showValidation === false}
        />
        {props.label && (
          <label htmlFor={inputId}>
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

export default TextArea;
