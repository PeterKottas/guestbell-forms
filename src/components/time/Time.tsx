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
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { InputGroup } from '../inputGroup/InputGroup';
import { KeyboardArrowDownIcon } from '../../icons';
import { useMergedRefs } from '../../utils/hooks';
import dayjs, { type Duration } from '../../utils/dayjs';
import { dayDiff } from '../../utils/timeUtil';

export type { Duration };

export interface TimeHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface TimeProps extends FieldProps<BaseTranslations> {
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  timeChange: (time: Duration) => void;
  onValueChange?: (time: Duration, isValid: boolean) => void;
  time: Duration;
  min?: Duration;
  max?: Duration;
  showDateDiff?: boolean;
  placeholder?: string;
}

export const Time = React.forwardRef<TimeHandle, TimeProps>(function Time(inProps, ref) {
  const props = useThemeProps('time', inProps, {
    placeholder: '',
    translations: defaultBaseTranslations,
  });

  const hoursInputRef = React.useRef<HTMLInputElement>(null);
  const mergedHoursRef = useMergedRefs(hoursInputRef);
  const [hoursText, setHoursText] = React.useState<string | undefined>(undefined);
  const [minutesText, setMinutesText] = React.useState<string | undefined>(undefined);
  const requiredMessage = props.translations.required;

  const validation = useValueValidation(String(props.time?.asMilliseconds() ?? 0), props, requiredMessage);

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
    focusRef: hoursInputRef,
  });

  React.useImperativeHandle(
    ref,
    () => ({
      ...field.api,
      get input() {
        return hoursInputRef.current;
      },
    }),
    [field.api]
  );

  const handleLimits = (time: Duration) => {
    if (props.min && time.asMilliseconds() - props.min.asMilliseconds() <= 0) {
      props.timeChange(props.min);
      props.onValueChange?.(props.min, validation.isValid);
      return;
    }
    if (props.max && props.max.asMilliseconds() - time.asMilliseconds() <= 0) {
      props.timeChange(props.max);
      props.onValueChange?.(props.max, validation.isValid);
      return;
    }
    props.timeChange(time);
    props.onValueChange?.(time, validation.isValid);
  };

  const handleHoursChange = (hoursString: string) => {
    let num = Number(hoursString);
    if (hoursString === '') num = 0;
    if (!Number.isNaN(num)) {
      const base = props.time?.asMilliseconds() ?? 0;
      const newTime = dayjs
        .duration(base, 'milliseconds')
        .subtract(props.time?.hours() ?? 0, 'hours')
        .add(num, 'hours');
      handleLimits(newTime);
    }
  };

  const handleMinutesChange = (minutesString: string) => {
    let num = Number(minutesString);
    if (minutesString === '') num = 0;
    if (!Number.isNaN(num)) {
      const base = props.time?.asMilliseconds() ?? 0;
      const newTime = dayjs
        .duration(base, 'milliseconds')
        .subtract(props.time?.minutes() ?? 0, 'minutes')
        .add(num, 'minutes');
      handleLimits(newTime);
    }
  };

  const onBlur = () => {
    if (hoursText !== undefined) handleHoursChange(hoursText);
    if (minutesText !== undefined) handleMinutesChange(minutesText);
    setHoursText(undefined);
    setMinutesText(undefined);
    field.handleBlur();
  };

  let hours = props.time?.hours() ?? 0;
  let minutes = props.time?.minutes() ?? 0;
  if (minutes < 0) hours--;
  minutes = (minutes + 60) % 60;
  hours = (hours + 24) % 24;
  let mid = 'AM';
  if (hours % 24 >= 12) {
    hours = hours % 12;
    mid = 'PM';
  }
  if (hours % 12 === 0) hours = 12;

  if (props.showDateDiff && props.min) {
    const diffDays = dayDiff(props.min, props.time);
    if (diffDays > 0) mid += ' +' + diffDays.toString();
  }

  const filledClass = '';

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        {...(props.id && { id: props.id })}
        className={clsx('input__base time-input', field.validationClass, props.className)}
        ref={field.containerRef}
      >
        <div className="">
          <div className="time-input__arrows__container">
            <button
              className="plus"
              onClick={(e) => {
                e.preventDefault();
                handleHoursChange(((props.time?.hours() ?? 0) + 1).toString());
              }}
              {...(props.id && { id: props.id + '-add-hours-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
            <div className="input-padding">
              <input
                {...(props.id && { id: props.id + '-hours-input' })}
                ref={mergedHoursRef}
                disabled={field.disabled}
                required={props.required}
                className={'time-input__time ' + filledClass}
                onChange={(e) => {
                  props.onChange?.(e);
                  setHoursText(e.target.value);
                }}
                value={hoursText !== undefined ? hoursText : hours}
                onBlur={onBlur}
                onFocus={field.handleFocus}
                type="number"
              />
              <span className="highlight" />
            </div>
            <button
              className="minus"
              onClick={(e) => {
                e.preventDefault();
                handleHoursChange(((props.time?.hours() ?? 0) - 1).toString());
              }}
              {...(props.id && { id: props.id + '-subtract-hours-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
          </div>
        </div>
        <span className="">:</span>
        <div className="">
          <div className="time-input__arrows__container">
            <button
              className="plus"
              onClick={(e) => {
                e.preventDefault();
                handleMinutesChange(((props.time?.minutes() ?? 0) + 1).toString());
              }}
              {...(props.id && { id: props.id + '-add-minutes-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
            <div className="input-padding">
              <input
                {...(props.id && { id: props.id + '-minutes-input' })}
                disabled={field.disabled}
                required={props.required}
                className={'time-input__time ' + filledClass}
                onChange={(e) => {
                  props.onChange?.(e);
                  setMinutesText(e.target.value);
                }}
                value={
                  minutesText !== undefined ? minutesText : minutes < 10 ? '0' + minutes.toString() : minutes.toString()
                }
                onBlur={onBlur}
                onFocus={field.handleFocus}
                type="number"
              />
              <span className="highlight" />
            </div>
            <button
              className="minus"
              onClick={(e) => {
                e.preventDefault();
                handleMinutesChange(((props.time?.minutes() ?? 0) - 1).toString());
              }}
              {...(props.id && { id: props.id + '-subtract-minutes-button' })}
              tabIndex={0}
              type="button"
            >
              <KeyboardArrowDownIcon />
            </button>
          </div>
        </div>
        <FieldMessages
          errors={field.shownErrors}
          infoText={props.infoText}
          isValid={validation.isValid}
          hidden={props.disabled || props.showValidation === false}
        />
        <span className="time-input__am-pm">{mid}</span>
        <span className="highlight" />
        <span className={clsx('bar', { focused: field.focused })} />
        {props.label && (
          <label className={clsx('time-input__label label--focused')}>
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
