import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../../theme/useThemeProps';
import { useFormField } from '../../../form/useFormField';
import type { FieldApi } from '../../../form/formStore';
import { defaultBaseTranslations, fieldName, type FieldProps } from '../../../form/fieldProps';
import type { ValidationError } from '../../../validators';
import { FieldMessages } from '../../../form/FieldParts';
import OpeningHoursUtil, { defaultTranslations as defaultLabelTranslations } from '../utils/OpeningHoursUtil';
import { OpeningHoursDay, defaultDayTranslations, type OpeningHoursDayObj } from '../openingHoursDay/OpeningHoursDay';
import { Checkbox } from '../../checkbox/Checkbox';

export enum Weekday {
  Monday = 1,
  Tuesday = 2,
  Wednesday = 3,
  Thursday = 4,
  Friday = 5,
  Saturday = 6,
  Sunday = 0,
}

export interface OpeningHoursWeekDayObj extends OpeningHoursDayObj {
  isStandardDay?: boolean;
  day: Weekday;
}

export const defaultWeekTranslations = {
  standardDay: 'Standard day',
  standardDayTooltip: (
    <>
      We recommend to use <b>Standard day</b> if multiple days share the same opening hours. Check &quot;Standard
      day?&quot; checkbox for each of these days to make them share standard opening hours.
    </>
  ),
  standardDayAll: 'Apply to all days?',
  standardDayCheckBox: 'Standard day?',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
  ...defaultBaseTranslations,
  ...defaultDayTranslations,
  ...defaultLabelTranslations,
};

export type OpeningHoursWeekTranslations = Partial<typeof defaultWeekTranslations>;

export type OpeningHoursWeekHandle = FieldApi;

export interface OpeningHoursWeekProps extends FieldProps<OpeningHoursWeekTranslations> {
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  days: OpeningHoursWeekDayObj[];
  onDaysChange: (days: OpeningHoursWeekDayObj[]) => void;
  standardDay?: OpeningHoursDayObj;
  onStandardDayChange?: (day: OpeningHoursDayObj) => void;
  useCapacity?: boolean;
}

const getInitialState = (): OpeningHoursWeekDayObj[] => [
  { day: Weekday.Monday, times: [] },
  { day: Weekday.Tuesday, times: [] },
  { day: Weekday.Wednesday, times: [] },
  { day: Weekday.Thursday, times: [] },
  { day: Weekday.Friday, times: [] },
  { day: Weekday.Saturday, times: [] },
  { day: Weekday.Sunday, times: [] },
];

export const OpeningHoursWeek = React.forwardRef<OpeningHoursWeekHandle, OpeningHoursWeekProps>(
  function OpeningHoursWeek(inProps, ref) {
    const props = useThemeProps('openingHoursWeek', inProps, {
      translations: defaultWeekTranslations,
    });
    const weekTranslations = props.translations;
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

    const initializedEmpty = React.useRef(false);
    React.useEffect(() => {
      if ((!props.days || !props.days.length) && !initializedEmpty.current) {
        initializedEmpty.current = true;
        props.onDaysChange(getInitialState());
      }
    }, [props.days, props.onDaysChange]); // eslint-disable-line react-hooks/exhaustive-deps -- runs once for an empty week

    const toggleStandardForAll = () => {
      const allDaysStandard = props.days.every((d) => d.isStandardDay);
      props.onDaysChange(props.days.map((d) => ({ ...d, isStandardDay: !allDaysStandard })));
    };

    const getDayLabel = (day: Weekday) => {
      switch (day) {
        case Weekday.Monday:
          return weekTranslations.monday;
        case Weekday.Tuesday:
          return weekTranslations.tuesday;
        case Weekday.Wednesday:
          return weekTranslations.wednesday;
        case Weekday.Thursday:
          return weekTranslations.thursday;
        case Weekday.Friday:
          return weekTranslations.friday;
        case Weekday.Saturday:
          return weekTranslations.saturday;
        case Weekday.Sunday:
          return weekTranslations.sunday;
        default:
          return '';
      }
    };

    const onOpeningHoursChange = (index: number, day: OpeningHoursWeekDayObj) => (openingHours: OpeningHoursDayObj) => {
      const days = props.days.slice(0);
      days[index] = { ...day, ...openingHours, isStandardDay: false };
      props.onDaysChange(days);
    };

    const isStandardDayChecked =
      (index: number, day: OpeningHoursWeekDayObj) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const days = props.days.slice(0);
        days[index] = { ...day, isStandardDay: e.target.checked };
        props.onDaysChange(days);
      };

    const standardDayChanged = (openingHours: OpeningHoursDayObj) => {
      props.onStandardDayChange?.(openingHours);
    };

    const allDaysStandard = props.days.every((d) => d.isStandardDay);

    return (
      <div className={clsx('openingHoursWeek-input', field.validationClass, props.className)} ref={containerRef}>
        <div className="">
          {props.standardDay && (
            <OpeningHoursDay
              ignoreContext
              useCapacity={props.useCapacity}
              {...(props.id && { id: props.id + '-standard-day' })}
              className="openingHoursWeek__standard-day"
              label={
                <span>
                  {OpeningHoursUtil.getLabelSuffix(props.standardDay, props.translations)}
                  <span className="float-right openingHoursWeek__is-standard-day">
                    {weekTranslations.standardDayAll}
                    <Checkbox
                      ignoreContext
                      className="label__checkbox"
                      checked={allDaysStandard}
                      onChecked={toggleStandardForAll}
                    />
                  </span>
                </span>
              }
              openingHours={{ times: props.standardDay.times }}
              onOpeningHoursChange={standardDayChanged}
              title={weekTranslations.standardDay}
              tooltip={weekTranslations.standardDayTooltip}
              translations={props.translations}
            />
          )}
          {props.days.map((day, index) => (
            <OpeningHoursDay
              ignoreContext
              useCapacity={props.useCapacity}
              {...(props.id && { id: props.id + '-opening-hours-day-' + index.toString() })}
              className=""
              key={index}
              label={
                props.standardDay ? (
                  <span>
                    {OpeningHoursUtil.getLabelSuffix(
                      props.standardDay && day.isStandardDay ? props.standardDay : day,
                      props.translations
                    )}
                    <span className="float-right openingHoursWeek__is-standard-day">
                      {weekTranslations.standardDayCheckBox}
                      <Checkbox
                        ignoreContext
                        className="label__checkbox"
                        checked={day.isStandardDay}
                        onChecked={isStandardDayChecked(index, day)}
                      />
                    </span>
                  </span>
                ) : (
                  getDayLabel(day.day)
                )
              }
              openingHours={{
                times: props.standardDay && day.isStandardDay ? props.standardDay.times : day.times,
              }}
              onOpeningHoursChange={onOpeningHoursChange(index, day)}
              title={getDayLabel(day.day)}
              translations={props.translations}
            />
          ))}
          <span className="bar" />
          <FieldMessages
            errors={field.shownErrors}
            infoText={props.infoText}
            isValid={validation.isValid}
            hidden={props.disabled || props.showValidation === false}
          />
        </div>
      </div>
    );
  }
);

export default OpeningHoursWeek;
