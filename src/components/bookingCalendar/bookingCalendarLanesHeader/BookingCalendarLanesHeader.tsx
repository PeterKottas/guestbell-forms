import clsx from 'clsx';
import * as React from 'react';
import { BookingCalendarDateRange } from '../common';
import { BookingCalendarLanesHeaderClasses, bookingCalendarLanesHeaderDefaultClasses } from './classes';
import { generateControlItems } from '../utils';
import { BookingCalendarLane } from '../bookingCalendarLane';
import { BookingCalendarLanesHeaderRenderItemFactory } from './BookingCalendarLanesHeaderRenderItem';
import type { StepMs } from '../../../utils/dayjs';
import dayjs from '../../../utils/dayjs';

export interface BookingCalendarLanesHeaderProps extends BookingCalendarLanesHeaderClasses {
  step: StepMs;
  from: Date;
  till: Date;
  onRangeChange?: (range: BookingCalendarDateRange) => void;
}

export function BookingCalendarLanesHeader(props: BookingCalendarLanesHeaderProps) {
  if (!props.step || !props.from || !props.till) return null;
  return <LanesHeader {...props} />;
}

function LanesHeader({ className, laneClassName, step, from, till, onRangeChange }: BookingCalendarLanesHeaderProps) {
  const items = React.useMemo(
    () => generateControlItems(from, till, step, dayjs(from).startOf('day').toDate()),
    [from, till, step]
  );
  const BookingCalendarLanesHeaderRenderItem = React.useMemo(
    () => BookingCalendarLanesHeaderRenderItemFactory(onRangeChange),
    [onRangeChange]
  );
  return (
    <div className={clsx(bookingCalendarLanesHeaderDefaultClasses.className, className)}>
      <BookingCalendarLane
        className={clsx(bookingCalendarLanesHeaderDefaultClasses.laneClassName, laneClassName)}
        items={items}
        from={from}
        till={till}
        laneIndex={-1}
        BookingCalendarRenderItem={BookingCalendarLanesHeaderRenderItem}
        step={step}
      />
    </div>
  );
}
