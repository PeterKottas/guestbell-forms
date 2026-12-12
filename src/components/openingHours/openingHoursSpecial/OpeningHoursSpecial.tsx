import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../../theme/useThemeProps';
import { useFormField } from '../../../form/useFormField';
import type { FieldApi } from '../../../form/formStore';
import { defaultBaseTranslations, fieldName, type FieldProps } from '../../../form/fieldProps';
import { FieldMessages } from '../../../form/FieldParts';
import OpeningHoursUtil, { defaultTranslations as defaultLabelTranslations } from '../utils/OpeningHoursUtil';
import { OpeningHoursDay, defaultDayTranslations, type OpeningHoursDayObj } from '../openingHoursDay/OpeningHoursDay';
import { Button } from '../../button/Button';
import { AddCircleOutlineIcon, EventIcon } from '../../../icons';
import { Text } from '../../text/Text';
import dayjs from '../../../utils/dayjs';
import type { ValidationError } from '../../../validators';

export interface OpeningHoursSpecialDayObj extends OpeningHoursDayObj {
  date?: Date;
  children?: React.ReactNode;
}

const DAY_FORMAT = 'dd/M/yyyy';

const defaultSpecialTranslations = {
  chooseDateError: 'Date not selected',
  chooseDate: 'Choose date',
  ...defaultBaseTranslations,
  ...defaultDayTranslations,
  ...defaultLabelTranslations,
};

export type OpeningHoursSpecialTranslations = Partial<typeof defaultSpecialTranslations>;

export type OpeningHoursSpecialHandle = FieldApi;

export interface OpeningHoursSpecialProps extends FieldProps<OpeningHoursSpecialTranslations> {
  days: OpeningHoursSpecialDayObj[];
  onDaysChange: (days: OpeningHoursSpecialDayObj[]) => void;
  placeholder?: string;
  useCapacity?: boolean;
}

const formatDisplayDate = (date: Date) => dayjs(date).format('D/M/YYYY');

const toInputValue = (date?: Date) => (date ? dayjs(date).format('YYYY-MM-DD') : '');

const todayMin = () => dayjs().startOf('day').format('YYYY-MM-DD');

function DateTitleInput({
  id,
  date,
  placeholder,
  chooseDate,
  excludeDates,
  onDateChange,
}: {
  id?: string;
  date?: Date;
  placeholder: string;
  chooseDate: string;
  excludeDates: readonly (Date | undefined)[];
  onDateChange: (date: Date) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    try {
      input.showPicker();
    } catch {
      // Older browsers, or no user activation: let the input take focus instead.
      input.focus();
    }
  };

  const handleValueChange = (value: string) => {
    if (!value) return;
    const picked = dayjs(value, 'YYYY-MM-DD', true).toDate();
    if (excludeDates.some((d) => d && dayjs(d).isSame(picked, 'day'))) return;
    if (dayjs(picked).isBefore(dayjs().startOf('day'))) return;
    onDateChange(picked);
  };

  return (
    <span className="openingHoursSpecial-input__date-title">
      <Button blank type="primary" onClick={openPicker}>
        <div style={{ display: 'flex' }}>
          <EventIcon style={{ marginRight: 4 }} />
          {!date && chooseDate}
          {date && formatDisplayDate(date)}
        </div>
      </Button>
      <Text
        ignoreContext
        type="date"
        id={id}
        inputRef={inputRef}
        className="openingHoursSpecial-input__native-date"
        placeholder={placeholder}
        value={toInputValue(date)}
        onValueChange={handleValueChange}
        showValidation={false}
        stopClickPropagation={false}
        inputProps={{ min: todayMin(), 'aria-label': chooseDate }}
      />
    </span>
  );
}

export const OpeningHoursSpecial = React.forwardRef<OpeningHoursSpecialHandle, OpeningHoursSpecialProps>(
  function OpeningHoursSpecial(inProps, ref) {
    const props = useThemeProps('openingHoursSpecial', inProps, {
      placeholder: DAY_FORMAT,
      translations: defaultSpecialTranslations,
    });
    const translations = props.translations;
    const containerRef = React.useRef<HTMLDivElement>(null);

    const validation = React.useMemo(() => {
      const allDaysHaveDates = !props.days || props.days.every((d) => Boolean(d.date));
      if (allDaysHaveDates) return { isValid: true, errors: [] as ValidationError[] };
      return { isValid: false, errors: [translations.chooseDateError] };
    }, [props.days, translations.chooseDateError]);

    const field = useFormField({
      validation,
      name: fieldName(props),
      errors: props.errors,
      ignoreContext: props.ignoreContext,
      touchOn: props.touchOn,
      defaultTouched: true,
      disabled: props.disabled,
      showValidation: props.showValidation,
      onFocus: props.onFocus,
      onBlur: props.onBlur,
      onErrorsChanged: props.onErrorsChanged,
      focusRef: containerRef,
    });

    React.useImperativeHandle(
      ref,
      () => ({
        ...field.api,
        touch: () => {},
      }),
      [field.api]
    );

    const removeDayClick = (index: number) => () =>
      props.onDaysChange(props.days.filter((_, indexInner) => indexInner !== index));

    const dateChanged = (index: number, day: OpeningHoursSpecialDayObj) => (date: Date) => {
      const days = props.days.slice(0);
      days[index] = { ...day, date };
      props.onDaysChange(days);
    };

    const openingHoursChanged =
      (index: number, day: OpeningHoursSpecialDayObj) => (openingHours: OpeningHoursDayObj) => {
        const days = props.days.slice(0);
        days[index] = { ...day, ...openingHours };
        props.onDaysChange(days);
      };

    const excluded = props.days.map((d) => d.date);

    return (
      <div
        {...(props.id && { id: props.id })}
        className={clsx('input__base openingHoursSpecial-input', field.validationClass, props.className)}
        ref={containerRef}
      >
        {props.days.map((day, index) => (
          <OpeningHoursDay
            ignoreContext
            useCapacity={props.useCapacity}
            {...(props.id && { id: props.id + '-opening-hours-day-' + index.toString() })}
            key={index}
            label={
              <span>
                {OpeningHoursUtil.getLabelSuffix(day, props.translations)}
                <span className="float-right">
                  <Button
                    {...(props.id && { id: props.id + '-remove-button-' + index.toString() })}
                    className="openingHoursDay-input__button--remove line-height--0"
                    circular
                    blank
                    type="error"
                    onClick={removeDayClick(index)}
                  >
                    <AddCircleOutlineIcon />
                  </Button>
                </span>
              </span>
            }
            openingHours={{ times: day.times }}
            onOpeningHoursChange={openingHoursChanged(index, day)}
            title={
              <DateTitleInput
                id={props.id ? props.id + '-date-picker-' + index.toString() : undefined}
                date={day.date}
                placeholder={props.placeholder ?? DAY_FORMAT}
                chooseDate={translations.chooseDate ?? defaultSpecialTranslations.chooseDate}
                excludeDates={excluded.filter((_, i) => i !== index)}
                onDateChange={dateChanged(index, day)}
              />
            }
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
    );
  }
);

export default OpeningHoursSpecial;
