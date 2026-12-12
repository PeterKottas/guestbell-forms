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
import { runValidation, type ValidationResult } from '../../validators/runValidation';
import type { ValidationError } from '../../validators';
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';
import { Button } from '../button/Button';
import { AddCircleOutlineIcon } from '../../icons';
import { useMergedRefs } from '../../utils/hooks';

export interface SelectValue {
  value: number | string;
  label?: string;
  /** In multiple mode, the value can't be removed. */
  forceSelected?: boolean;
}

export interface SelectHandle extends FieldApi {
  select: HTMLSelectElement | null;
}

export interface SelectProps extends FieldProps<BaseTranslations> {
  values?: readonly SelectValue[];
  /** When controlled, the select always shows this value. */
  value?: string | number;
  /** The native change event. */
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onValueChange?: (value: string, isValid: boolean) => void;
  /** Start with nothing selected (an empty hidden option) rather than the first value. */
  defaultEmpty?: boolean;
  multiple?: boolean;
  selectedValues?: readonly SelectValue[];
  onSelectedValuesChange?: (newValues: SelectValue[]) => void;
  inputRef?: React.Ref<HTMLSelectElement>;
  readOnly?: boolean;
  readonlyEmptyPlaceholder?: string;
  after?: React.ReactNode;
  before?: React.ReactNode;
  placeholder?: string;
  /** Multiple mode: which values are still offered. Defaults to those not selected yet. */
  filterExisting?: (existing: readonly SelectValue[], selected: readonly SelectValue[]) => readonly SelectValue[];
  children?: React.ReactNode;
}

const noValues: SelectValue[] = [];

const findValue = (values: readonly SelectValue[], raw: string) =>
  values.find((item) => item.value === raw) ??
  (raw !== '' && !Number.isNaN(Number(raw)) ? values.find((item) => item.value === Number(raw)) : undefined);

function validateSelection(
  selected: readonly SelectValue[],
  { required, customValidators }: Pick<SelectProps, 'required' | 'customValidators'>,
  requiredMessage: ValidationError
): ValidationResult {
  if (required && selected.length === 0) return { isValid: false, errors: [requiredMessage] };
  return runValidation(selected.map((item) => item.value).join(','), { customValidators, requiredMessage });
}

export const Select = React.forwardRef<SelectHandle, SelectProps>(function Select(inProps, ref) {
  const props = useThemeProps('select', inProps, {
    defaultEmpty: true,
    readonlyEmptyPlaceholder: 'N/A',
    translations: defaultBaseTranslations,
  });
  const values = props.values ?? noValues;
  const selectedValues = props.selectedValues ?? noValues;
  const { multiple, readOnly } = props;
  const requiredMessage = props.translations.required;

  const [localValue, setLocalValue] = React.useState(() => (props.defaultEmpty ? '' : String(values[0]?.value ?? '')));
  const controlled = props.value !== undefined && props.value !== null && !multiple;
  const value = multiple ? '' : controlled ? String(props.value) : localValue;

  const singleValidation = useValueValidation(value, props, requiredMessage);
  const multipleValidation = React.useMemo(
    () => validateSelection(selectedValues, props, requiredMessage),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedValues, props.required, props.customValidators, requiredMessage]
  );
  const validation = multiple ? multipleValidation : singleValidation;

  const generatedId = React.useId();
  const selectId = props.id ?? generatedId;
  const selectRef = React.useRef<HTMLSelectElement>(null);
  const mergedRef = useMergedRefs(selectRef, props.inputRef);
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
    focusRef: selectRef,
  });

  React.useImperativeHandle(
    ref,
    () => ({
      ...field.api,
      get select() {
        return selectRef.current;
      },
    }),
    [field.api]
  );

  const offered = multiple
    ? props.filterExisting
      ? props.filterExisting(values, selectedValues)
      : values.filter((item) => !selectedValues.some((selected) => selected.value === item.value))
    : values;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    if (multiple) {
      const picked = findValue(values, next);
      if (picked) props.onSelectedValuesChange?.([...selectedValues, picked]);
      return;
    }
    if (!controlled) setLocalValue(next);
    props.onChange?.(e);
    props.onValueChange?.(next, runValidation(next, { ...props, requiredMessage }).isValid);
  };

  const removeAt = (index: number) => () =>
    props.onSelectedValuesChange?.(selectedValues.filter((_, i) => i !== index));

  const filled = value !== '' || selectedValues.length > 0;
  const showPlaceholder = props.placeholder && (multiple ? offered.length > 0 : value === '');
  const readonlyLabel = () => {
    const match = values.find((item) => item.value.toString() === value);
    return match ? (match.label ?? match.value) : '';
  };

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        className={clsx('input__base select-input', field.validationClass, props.className, {
          readonly: readOnly,
          multiple,
          'select-input--hasPlaceholder': props.placeholder,
        })}
        ref={field.containerRef}
      >
        {props.children}
        {multiple && selectedValues.length > 0 && (
          <div className="select-input__selectedValue__wrapper">
            {selectedValues.map((item, index) => (
              <div className="select-input__selectedValue" key={`${item.value}-${index}`}>
                {item.label ?? item.value}
                {!readOnly && (
                  <Button
                    disabled={item.forceSelected}
                    circular
                    blank
                    onClick={removeAt(index)}
                    className="ml-1 transform-rotate--45 line-height--0 p-0"
                  >
                    <AddCircleOutlineIcon />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
        {multiple && selectedValues.length === 0 && readOnly && (
          <div className="select-input__selectedValue__wrapper">
            <div className="select-input__selectedValue">{props.readonlyEmptyPlaceholder}</div>
          </div>
        )}
        {offered.length > 0 && !(multiple && readOnly) && (
          <div className="select-input__select__wrapper">
            {props.before}
            {multiple || !readOnly ? (
              <select
                id={selectId}
                ref={mergedRef}
                disabled={field.disabled}
                required={props.required}
                onChange={handleChange}
                value={value}
                className={clsx('select-input__select', { filled })}
                onBlur={field.handleBlur}
                onFocus={field.handleFocus}
                tabIndex={0}
              >
                {props.defaultEmpty && <option disabled value="" style={{ display: 'none' }} />}
                {offered.map((item, index) => (
                  <option key={`${item.value}-${index}`} value={item.value}>
                    {item.label ?? item.value}
                  </option>
                ))}
              </select>
            ) : (
              <span className={clsx('select-input__select', { filled })}>{readonlyLabel()}</span>
            )}
            {showPlaceholder && <span className="select-input__placeholder">{props.placeholder}</span>}
            <span className="highlight" />
            <span className="bar" />
            <FieldMessages
              errors={field.shownErrors}
              infoText={props.infoText}
              isValid={validation.isValid}
              hidden={props.disabled || props.showValidation === false}
            />
            {props.after}
          </div>
        )}
        {props.label && (multiple || offered.length > 0) && (
          <label
            htmlFor={multiple || !readOnly ? selectId : undefined}
            className={
              props.placeholder || (!multiple && value !== '') || (multiple && offered.length === 0)
                ? 'label--focused'
                : ''
            }
          >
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
