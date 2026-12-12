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
import dayjs, { type Duration } from '../../utils/dayjs';

export type { Duration };

export enum TimeSpanUnit {
  Dynamic = 0,
  Millisecond = 1,
  Second = 2,
  Minute = 4,
  Hour = 8,
  Day = 16,
  Year = 32,
}

export const allTimeSpanUnits: TimeSpanUnit =
  TimeSpanUnit.Day |
  TimeSpanUnit.Hour |
  TimeSpanUnit.Millisecond |
  TimeSpanUnit.Minute |
  TimeSpanUnit.Second |
  TimeSpanUnit.Year;

function getValues<T extends Record<string, number | string>>(enumeration: T): T[keyof T][] {
  const values: T[keyof T][] = [];
  for (const value in enumeration) {
    if (Number.isNaN(Number(value))) {
      values.push(enumeration[value as keyof T]);
    }
  }
  return values;
}

const allUnits = getValues(TimeSpanUnit);

export interface TimeSpanHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export interface TimeSpanProps extends FieldProps<BaseTranslations> {
  onChange?: never;
  timeSpanChange: (time: Duration) => void;
  onValueChange?: (time: Duration, isValid: boolean) => void;
  timeSpan: Duration;
  min?: Duration;
  max?: Duration;
  initialUnits?: TimeSpanUnit;
  units?: TimeSpanUnit;
  validUnits?: TimeSpanUnit;
  unitToString?: (unit: TimeSpanUnit) => string;
  placeholder?: string;
}

const defaultUnitToString = (unit: TimeSpanUnit) => {
  switch (unit) {
    case TimeSpanUnit.Millisecond:
      return 'ms';
    case TimeSpanUnit.Second:
      return 's';
    case TimeSpanUnit.Minute:
      return 'm';
    case TimeSpanUnit.Hour:
      return 'h';
    case TimeSpanUnit.Day:
      return 'd';
    case TimeSpanUnit.Year:
      return 'y';
    default:
      return '';
  }
};

function getUnits(time: Duration | null | undefined, validUnits: TimeSpanUnit, initialUnits: TimeSpanUnit) {
  if (time === null || time === undefined) return initialUnits;
  const ms = time.asMilliseconds();
  let units: TimeSpanUnit = TimeSpanUnit.Millisecond | TimeSpanUnit.Second;
  if (ms >= 1000) units += TimeSpanUnit.Minute;
  if (ms >= 60000) units += TimeSpanUnit.Hour;
  if (ms >= 60 * 60000) units += TimeSpanUnit.Day;
  if (ms >= 24 * 60 * 60000) units += TimeSpanUnit.Year;
  const tagMask = allTimeSpanUnits & ~validUnits;
  units &= ~tagMask;
  return units || initialUnits;
}

function getValue(time: Duration | null | undefined, unit: TimeSpanUnit) {
  if (!time || !unit) return 0;
  switch (unit) {
    case TimeSpanUnit.Millisecond:
      return Math.floor(time.milliseconds());
    case TimeSpanUnit.Second:
      return Math.floor(time.seconds());
    case TimeSpanUnit.Minute:
      return Math.floor(time.minutes());
    case TimeSpanUnit.Hour:
      return Math.floor(time.hours());
    case TimeSpanUnit.Day:
      return Math.floor(time.days());
    case TimeSpanUnit.Year:
      return Math.floor(time.years());
    default:
      return 0;
  }
}

function oneUnitInMs(unit: TimeSpanUnit) {
  switch (unit) {
    case TimeSpanUnit.Millisecond:
      return 1;
    case TimeSpanUnit.Second:
      return 1000;
    case TimeSpanUnit.Minute:
      return 60000;
    case TimeSpanUnit.Hour:
      return 3600000;
    case TimeSpanUnit.Day:
      return 24 * 3600000;
    case TimeSpanUnit.Year:
      return 24 * 365 * 3600000;
    default:
      return 0;
  }
}

function maxOfUnit(unit: TimeSpanUnit) {
  switch (unit) {
    case TimeSpanUnit.Millisecond:
      return 1000;
    case TimeSpanUnit.Second:
      return 60;
    case TimeSpanUnit.Minute:
      return 60;
    case TimeSpanUnit.Hour:
      return 24;
    case TimeSpanUnit.Day:
      return 365;
    case TimeSpanUnit.Year:
      return 9999;
    default:
      return 0;
  }
}

export const TimeSpan = React.forwardRef<TimeSpanHandle, TimeSpanProps>(function TimeSpan(inProps, ref) {
  const props = useThemeProps('timeSpan', inProps, {
    placeholder: '',
    validUnits: allTimeSpanUnits,
    initialUnits: allTimeSpanUnits,
    units: TimeSpanUnit.Dynamic,
    unitToString: defaultUnitToString,
    min: dayjs.duration(0),
    translations: defaultBaseTranslations,
  });

  const inputRef = React.useRef<HTMLInputElement>(null);
  const [currentUnitText, setCurrentUnitText] = React.useState('');
  const [currentUnit, setCurrentUnit] = React.useState<TimeSpanUnit | undefined>(undefined);
  const requiredMessage = props.translations.required;
  const validation = useValueValidation(String(props.timeSpan?.asMilliseconds() ?? 0), props, requiredMessage);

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

  const handleLimits = (time: Duration) => {
    if (props.min && time.asMilliseconds() - props.min.asMilliseconds() <= 0) {
      props.timeSpanChange(props.min);
      props.onValueChange?.(props.min, validation.isValid);
      return;
    }
    if (props.max && props.max.asMilliseconds() - time.asMilliseconds() <= 0) {
      props.timeSpanChange(props.max);
      props.onValueChange?.(props.max, validation.isValid);
      return;
    }
    props.timeSpanChange(time);
    props.onValueChange?.(time, validation.isValid);
  };

  const commitState = () => {
    if (currentUnit) {
      const num = Number(currentUnitText);
      if (!Number.isNaN(num)) {
        const newOfUnitMs = num * oneUnitInMs(currentUnit);
        const oldOfUnitMs = getValue(props.timeSpan, currentUnit) * oneUnitInMs(currentUnit);
        const maxOfUnitMs = maxOfUnit(currentUnit) * oneUnitInMs(currentUnit);
        const moreThanMax = maxOfUnitMs < newOfUnitMs;
        const diff = newOfUnitMs - oldOfUnitMs;
        if (moreThanMax) {
          handleLimits(dayjs.duration(newOfUnitMs, 'millisecond'));
        } else {
          handleLimits(dayjs.duration((props.timeSpan?.asMilliseconds() || 0) + diff, 'millisecond'));
        }
      }
      setCurrentUnit(undefined);
      setCurrentUnitText('');
    }
  };

  const onBlur = () => {
    commitState();
    field.handleBlur();
  };

  const removeUnitClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const unit = Number(e.currentTarget.dataset.unit) as TimeSpanUnit;
    const diff = -1 * oneUnitInMs(unit);
    handleLimits(dayjs.duration((props.timeSpan?.asMilliseconds() || 0) + diff, 'millisecond'));
  };

  const addUnitClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const unit = Number(e.currentTarget.dataset.unit) as TimeSpanUnit;
    const diff = oneUnitInMs(unit);
    handleLimits(dayjs.duration((props.timeSpan?.asMilliseconds() || 0) + diff, 'millisecond'));
  };

  const onUnitChanged = (e: React.ChangeEvent<HTMLInputElement>) => {
    const unit = Number(e.currentTarget.dataset.unit) as TimeSpanUnit;
    setCurrentUnitText(e.target.value);
    setCurrentUnit(unit);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitState();
  };

  const { timeSpan, validUnits, initialUnits } = props;
  const units = props.units || getUnits(timeSpan, validUnits!, initialUnits!);
  const unitsArr = allUnits.filter((u) => (units & u) !== 0).reverse();
  const unitToString = props.unitToString ?? defaultUnitToString;

  return (
    <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
      <div
        {...(props.id && { id: props.id })}
        className={clsx('input__base timeSpan-input', field.validationClass, props.className)}
        ref={field.containerRef}
      >
        {unitsArr.map((unit) => (
          <div className="" key={unit}>
            <div className="timeSpan-input__arrows__container">
              <button
                className="plus"
                onClick={addUnitClick}
                {...(props.id && { id: props.id + '-add-hours-button' })}
                data-unit={unit}
                tabIndex={0}
                type="button"
              >
                <KeyboardArrowDownIcon />
              </button>
              <div className="input-padding">
                <input
                  {...(props.id && { id: props.id + '-' + unit + '-input' })}
                  ref={unit === unitsArr[0] ? inputRef : undefined}
                  disabled={field.disabled}
                  required={props.required}
                  className={clsx('timeSpan-input__time', {
                    filled: !!timeSpan,
                    'timeSpan-input__time--ms': unit === TimeSpanUnit.Millisecond,
                  })}
                  onChange={onUnitChanged}
                  value={currentUnit === unit ? currentUnitText : getValue(timeSpan, unit)}
                  onBlur={onBlur}
                  onFocus={field.handleFocus}
                  type="number"
                  data-unit={unit}
                  onKeyDown={onKeyDown}
                />
                <span className="highlight" />
              </div>
              <button
                className="minus"
                onClick={removeUnitClick}
                {...(props.id && { id: props.id + '-subtract-hours-button' })}
                data-unit={unit}
                tabIndex={0}
                type="button"
              >
                <KeyboardArrowDownIcon />
              </button>
            </div>
            {unitToString(unit)}
          </div>
        ))}
        <FieldMessages
          errors={field.shownErrors}
          infoText={props.infoText}
          isValid={validation.isValid}
          hidden={props.disabled || props.showValidation === false}
        />
        <span className="highlight" />
        <span className={clsx('bar', { focused: field.focused })} />
        {props.label && (
          <label className={clsx('timeSpan-input__label label--focused')}>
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
