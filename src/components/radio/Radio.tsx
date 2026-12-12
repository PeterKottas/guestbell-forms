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
import { useMergedRefs } from '../../utils/hooks';

export interface RadioHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface RadioProps extends Omit<FieldProps<BaseTranslations>, 'title' | 'inputGroupClassName' | 'infoText'> {
  /** This option's value. */
  value: string;
  /** The group's selected value; the radio is checked when it equals `value`. */
  result: string | undefined;
  name: string;
  /** The native change event. */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  /** Called with this option's value when it gets picked. */
  onValueChange?: (value: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
}

export const Radio = React.forwardRef<RadioHandle, RadioProps>(function Radio(inProps, ref) {
  const props = useThemeProps('radio', inProps, { translations: defaultBaseTranslations });
  const inputRef = React.useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(inputRef, props.inputRef);
  // A required group is valid once any of its options is picked.
  const validation = useValueValidation(props.result ?? '', props, props.translations.required);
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

  const input = (
    <input
      id={props.id}
      ref={mergedRef}
      disabled={field.disabled}
      name={props.name}
      value={props.value}
      type="radio"
      required={props.required}
      checked={props.value === props.result}
      onChange={(e) => {
        props.onChange?.(e);
        props.onValueChange?.(e.target.value);
      }}
      onBlur={field.handleBlur}
      onFocus={field.handleFocus}
      tabIndex={0}
    />
  );

  return (
    <div className={clsx('radio-input', field.validationClass, props.className)} ref={field.containerRef}>
      {props.label ? (
        <label>
          {input}
          {props.label}
        </label>
      ) : (
        input
      )}
    </div>
  );
});

export default Radio;
