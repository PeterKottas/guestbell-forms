import clsx from 'clsx';
import * as React from 'react';
import {
  BookingCalendarItem as DefaultBookingCalendarItem,
  BookingCalendarItemProps,
} from '../bookingCalendarItem/BookingCalendarItem';
import { BookingCalendarRenderItemProps } from '../bookingCalendarRenderItem';
import { calculateItemsDimensions } from '../utils';
import { BookingCalendarItemT } from '../common';
import { bookingCalendarLaneDefaultClasses, BookingCalendarLaneClasses } from './classes';
import type { StepMs } from '../../../utils/dayjs';

export interface BookingCalendarLaneProps<T extends BookingCalendarItemT> extends BookingCalendarLaneClasses {
  items: T[];
  laneIndex: number;
  from: Date;
  till: Date;
  step: StepMs;
  BookingCalendarItem?: React.ComponentType<BookingCalendarItemProps<T>>;
  BookingCalendarRenderItem?: React.ComponentType<BookingCalendarRenderItemProps<T>>;
}

export function BookingCalendarLane<T extends BookingCalendarItemT>(props: BookingCalendarLaneProps<T>) {
  const {
    className,
    items,
    laneIndex,
    from,
    till,
    step,
    BookingCalendarItem = DefaultBookingCalendarItem,
    BookingCalendarRenderItem,
  } = props;
  const calculatedItems = React.useMemo(
    () => (items?.length ? calculateItemsDimensions(items, from, till) : []),
    [items, from, till]
  );
  return (
    <div className={clsx(bookingCalendarLaneDefaultClasses.className, className)}>
      {calculatedItems?.map((item, itemIndex) =>
        item.width > 0 ? (
          <BookingCalendarItem
            BookingCalendarRenderItem={BookingCalendarRenderItem}
            key={itemIndex}
            itemIndex={itemIndex}
            laneIndex={laneIndex}
            from={from}
            till={till}
            step={step}
            {...item}
          />
        ) : null
      )}
    </div>
  );
}
