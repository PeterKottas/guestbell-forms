import * as React from 'react';
import clsx from 'clsx';
import { Popover } from '@mui/material';
import { type BookingCalendarDatePickerClasses, bookingCalendarDatePickerDefaultClasses } from './classes';
import { type BookingCalendarDateRange, type GetNewMomentFunctionType, defaultGetNewMomentFunction } from '../common';
import { Button } from '../../button/Button';
import { EventIcon } from '../../../icons';
import dayjs from '../../../utils/dayjs';

export interface BookingCalendarDatePickerBaseProps {
  from: Date;
  till: Date;
  onRangeChange?: (range: BookingCalendarDateRange) => void;
  getNewMomentFunction?: GetNewMomentFunctionType;
  translations?: { from?: React.ReactNode; till?: React.ReactNode };
}

export interface BookingCalendarDatePickerProps
  extends BookingCalendarDatePickerClasses, BookingCalendarDatePickerBaseProps {}

const toInputValue = (date: Date) => dayjs(date).format('YYYY-MM-DD');
const fromInputValue = (value: string) => (value ? dayjs(value, 'YYYY-MM-DD').toDate() : null);

export function BookingCalendarDatePicker({
  className,
  buttonClassName,
  from,
  till,
  onRangeChange,
  getNewMomentFunction = defaultGetNewMomentFunction,
  translations,
}: BookingCalendarDatePickerProps) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const id = React.useId();

  const changeFrom = (value: string) => {
    const picked = fromInputValue(value);
    if (!picked) return;
    const newFrom = getNewMomentFunction(picked);
    const newTill = dayjs(newFrom).isAfter(till) ? dayjs(newFrom).add(1, 'day').toDate() : till;
    onRangeChange?.({ from: newFrom, till: newTill });
  };

  const changeTill = (value: string) => {
    const picked = fromInputValue(value);
    if (!picked) return;
    // The range ends after the whole picked day.
    const newTill = dayjs(getNewMomentFunction(picked)).startOf('day').add(1, 'day').toDate();
    const newFrom = dayjs(newTill).isBefore(from) ? dayjs(newTill).add(-1, 'day').toDate() : from;
    onRangeChange?.({ from: newFrom, till: newTill });
  };

  return (
    <div className={clsx(bookingCalendarDatePickerDefaultClasses.className, className)}>
      <Button
        className={clsx(bookingCalendarDatePickerDefaultClasses.buttonClassName, buttonClassName)}
        noShadow
        onClick={(e) => setAnchor(e.currentTarget)}
        buttonProps={{ 'aria-haspopup': 'dialog', 'aria-expanded': Boolean(anchor) }}
      >
        <EventIcon /> {from ? dayjs(from).format('MMMM, YYYY') : null}
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { className: 'bookingCalendar__datePicker__popover' } }}
      >
        <label htmlFor={`${id}-from`}>{translations?.from ?? 'From'}</label>
        <input id={`${id}-from`} type="date" value={toInputValue(from)} onChange={(e) => changeFrom(e.target.value)} />
        <label htmlFor={`${id}-till`}>{translations?.till ?? 'Till'}</label>
        <input
          id={`${id}-till`}
          type="date"
          // `till` is exclusive; show the last day it covers.
          value={toInputValue(dayjs(till).subtract(1, 'millisecond').toDate())}
          onChange={(e) => changeTill(e.target.value)}
        />
      </Popover>
    </div>
  );
}
