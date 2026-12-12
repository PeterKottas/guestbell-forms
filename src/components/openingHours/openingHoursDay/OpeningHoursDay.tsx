import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../../theme/useThemeProps';
import { useFormField } from '../../../form/useFormField';
import type { FieldApi } from '../../../form/formStore';
import { defaultBaseTranslations, fieldName, type FieldProps } from '../../../form/fieldProps';
import type { ValidationError } from '../../../validators';
import { FieldLabel, FieldMessages } from '../../../form/FieldParts';
import { InputGroup } from '../../inputGroup/InputGroup';
import { Button } from '../../button/Button';
import { AddCircleOutlineIcon } from '../../../icons';
import OpeningHoursUtil from '../utils/OpeningHoursUtil';
import { dayDiff } from '../../../utils/timeUtil';
import dayjs, { type Duration } from '../../../utils/dayjs';
import { Time } from '../../time';
import NumberInput from '../../numberInput';

export interface OpeningHoursPeriodObj {
  opens: Duration;
  closes: Duration;
  capacity?: number;
}

export interface OpeningHoursDayObj {
  times: OpeningHoursPeriodObj[];
}

export const defaultDayTranslations = {
  opens: 'Opens',
  closes: 'Closes',
  capacity: 'Capacity',
  add: 'Add new time range',
  midnight: 'Midnight',
  ...defaultBaseTranslations,
};

export type OpeningHoursDayTranslations = Partial<typeof defaultDayTranslations>;

export type OpeningHoursDayHandle = FieldApi;

export interface OpeningHoursDayProps extends FieldProps<OpeningHoursDayTranslations> {
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpeningHoursChange: (openingHours: OpeningHoursDayObj) => void;
  openingHours: OpeningHoursDayObj;
  maxOpenCloseTimes?: number;
  useCapacity?: boolean;
}

const FULL_DAY_MS = 24 * 60 * 60 * 1000;

const timeAt = (hours: number, minutes: number, nextDay = false): Duration => {
  let time = dayjs.duration(0, 'millisecond').add(hours, 'hours').add(minutes, 'minutes');
  if (nextDay) time = time.add(1, 'day');
  return time;
};

export const OpeningHoursDay = React.forwardRef<OpeningHoursDayHandle, OpeningHoursDayProps>(
  function OpeningHoursDay(inProps, ref) {
    const props = useThemeProps('openingHoursDay', inProps, {
      maxOpenCloseTimes: 10,
      translations: defaultDayTranslations,
    });
    const translations = props.translations;
    const validation = React.useMemo(() => ({ isValid: true, errors: [] as ValidationError[] }), []);
    const containerRef = React.useRef<HTMLDivElement>(null);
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
      focusRef: containerRef,
    });
    React.useImperativeHandle(ref, () => ({ ...field.api }), [field.api]);

    const times = React.useMemo(() => props.openingHours?.times ?? [], [props.openingHours?.times]);
    const isClosed = times.length === 0;

    const isAddTimeClickDisabled = React.useMemo(() => {
      if (!times.length) return false;
      return dayDiff(times[0].opens, times[times.length - 1].closes) > 0;
    }, [times]);

    const addTimeClick = () => {
      let newTime = times.length ? times[times.length - 1].closes.clone() : timeAt(8, 0);
      if (newTime.hours() < 23) {
        newTime = newTime.add(1, 'hour');
      }
      const closeTime = newTime.clone().add(1, 'hour');
      props.onOpeningHoursChange({
        ...props.openingHours,
        times: times.concat({
          opens: newTime,
          closes: closeTime,
          capacity: props.useCapacity ? 1 : undefined,
        }),
      });
    };

    const removeTimeClick = (index: number) => () =>
      props.onOpeningHoursChange({
        ...props.openingHours,
        times: times.filter((_, itemIndex) => itemIndex !== index),
      });

    const timeChanged = (index: number, indexJ: number) => (time: Duration) => {
      const newTimes = times.slice(0);
      if (indexJ === 0) {
        newTimes[index] = { ...newTimes[index], opens: time };
      } else {
        newTimes[index] = { ...newTimes[index], closes: time };
      }
      props.onOpeningHoursChange({ ...props.openingHours, times: newTimes });
    };

    const bottomBorder = React.useMemo(() => {
      const flatTimes = times.reduce<Duration[]>((a, b) => a.concat([b.opens, b.closes]), []);
      let parts: number[];
      let totalTime = FULL_DAY_MS;
      if (!flatTimes.length) {
        parts = [1];
      } else {
        totalTime = Math.max(
          FULL_DAY_MS,
          OpeningHoursUtil.getTimeFromMidnight(flatTimes[flatTimes.length - 1], flatTimes[0])
        );
        parts = [OpeningHoursUtil.getTimeFromMidnight(flatTimes[0]) / totalTime];
        for (let index = 0; index < flatTimes.length - 1; index++) {
          const start = OpeningHoursUtil.getTimeFromMidnight(flatTimes[index], flatTimes[0]);
          const end = OpeningHoursUtil.getTimeFromMidnight(flatTimes[index + 1], flatTimes[0]);
          parts = parts.concat([(end - start) / totalTime]);
        }
        parts = parts.concat([
          (totalTime - OpeningHoursUtil.getTimeFromMidnight(flatTimes[flatTimes.length - 1], flatTimes[0])) / totalTime,
        ]);
      }
      return (
        <div className="openingHoursDay-input__bottom-border__container">
          {parts.map((part, i) => (
            <div
              key={i}
              className={
                'openingHoursDay-input__bottom-border ' +
                (i % 2 === 0
                  ? 'openingHoursDay-input__bottom-border--closed'
                  : 'openingHoursDay-input__bottom-border--open')
              }
              style={{ width: part ? (part * 100).toFixed(2) + '%' : '0' }}
            />
          ))}
          {totalTime > FULL_DAY_MS && (
            <div
              className="openingHoursDay-input__bottom-border--midnight"
              style={{
                left: ((FULL_DAY_MS * 100) / totalTime).toString() + '%',
              }}
              title={translations.midnight}
            />
          )}
        </div>
      );
    }, [times, translations.midnight]);

    return (
      <InputGroup
        title={props.title}
        className={clsx('input__group__openingHoursDay', props.className, props.inputGroupClassName, {
          'input__group__openingHoursDay--closed': isClosed,
        })}
        tooltip={props.tooltip}
        tooltipProps={props.tooltipProps}
      >
        <div
          {...(props.id && { id: props.id })}
          className={clsx('input__base openingHoursDay-input', {
            'openingHoursDay-input--closed': isClosed,
            [field.validationClass]: true,
          })}
          ref={containerRef}
        >
          <div className="openingHoursDay-input__container">
            {times.map((item, index) => {
              const pairTimes = [item.opens, item.closes];
              return (
                <div className="openingHoursDay-input__time__container" key={index}>
                  {pairTimes.map((time, indexJ) => {
                    const localIndex = index * 2 + indexJ;
                    const previousTime =
                      indexJ > 0
                        ? pairTimes[indexJ - 1].clone()
                        : index === 0
                          ? timeAt(0, 0)
                          : times[index - 1].closes.clone();
                    let nextTime =
                      indexJ === 0
                        ? pairTimes[1]
                        : times.length - 1 > index
                          ? times[index + 1].opens.clone()
                          : timeAt(23, 59, true);
                    if (localIndex % 2 === 0) {
                      nextTime = dayjs.duration(
                        Math.min(timeAt(23, 59, false).asMilliseconds(), nextTime.asMilliseconds()),
                        'millisecond'
                      );
                    }
                    return (
                      <Time
                        key={`${index}-${indexJ}`}
                        ignoreContext
                        {...(props.id && {
                          id: `${props.id}-time-${index.toString()}-${indexJ.toString()}`,
                        })}
                        className="openingHoursDay-input__time"
                        timeChange={timeChanged(index, indexJ)}
                        time={time}
                        min={previousTime}
                        max={nextTime}
                        showDateDiff
                        label={indexJ % 2 === 0 ? translations.opens : translations.closes}
                      />
                    );
                  })}
                  {props.useCapacity && (
                    <NumberInput
                      ignoreContext
                      label={translations.capacity}
                      min={0}
                      number={item.capacity ?? 0}
                      onNumberChange={(num) =>
                        props.onOpeningHoursChange({
                          ...props.openingHours,
                          times: times.map((t, i) => (i === index ? { ...t, capacity: num } : t)),
                        })
                      }
                    />
                  )}
                  <Button
                    {...(props.id && {
                      id: props.id + '-remove-button-' + ((index - 1) / 2).toString(),
                    })}
                    onClick={removeTimeClick(index)}
                    className="openingHoursDay-input__button--remove mr-3 line-height--0"
                    circular
                    blank
                    type="error"
                  >
                    <AddCircleOutlineIcon />
                  </Button>
                </div>
              );
            })}
            {props.maxOpenCloseTimes > times.length && (
              <Button
                {...(props.id && { id: props.id + '-add-button' })}
                className="openingHoursDay-input__button-open-close"
                onClick={addTimeClick}
                disabled={isAddTimeClickDisabled}
                type="primary"
                hero
              >
                {translations.add}
              </Button>
            )}
          </div>
          <FieldMessages
            errors={field.shownErrors}
            infoText={props.infoText}
            isValid={validation.isValid}
            hidden={props.disabled || props.showValidation === false}
          />
          {props.openingHours && props.label && (
            <span className={'label-classname ' + (times.length ? 'label--focused' : 'label--focused label--closed')}>
              <FieldLabel
                label={props.label}
                title={props.title}
                tooltip={props.tooltip}
                tooltipProps={props.tooltipProps}
                touchable
              />
            </span>
          )}
        </div>
        {bottomBorder}
      </InputGroup>
    );
  }
);

export default OpeningHoursDay;
