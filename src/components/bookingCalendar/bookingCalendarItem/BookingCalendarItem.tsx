import * as React from 'react';
import {
  BookingCalendarRenderItem as DefaultBookingCalendarRenderItem,
  BookingCalendarRenderItemProps,
} from '../bookingCalendarRenderItem/BookingCalendarRenderItem';
import { BookingCalendarItemT } from '../common';
import clsx from 'clsx';
import { getItemPositionStyle } from '../utils';
import { BookingCalendarItemClasses, bookingCalendarItemDefaultClasses } from './classes';
import type { StepMs } from '../../../utils/dayjs';

export interface BookingCalendarItemBaseProps<T extends BookingCalendarItemT> {
  item: T;
  itemIndex: number;
  laneIndex: number;
  from: Date;
  till: Date;
  step: StepMs;
  marginStart: number;
  start: number;
  realStart: number;
  realFrom: Date;
  startIsCut: boolean;
  width: number;
  end: number;
  realEnd: number;
  realTill: Date;
  endIsCut: boolean;
  BookingCalendarRenderItem?: React.ComponentType<BookingCalendarRenderItemProps<T>>;
}

export interface BookingCalendarItemProps<T extends BookingCalendarItemT>
  extends BookingCalendarItemClasses, BookingCalendarItemBaseProps<T> {}

export function BookingCalendarItem<T extends BookingCalendarItemT>(props: BookingCalendarItemProps<T>) {
  const { className, marginStart, width, BookingCalendarRenderItem = DefaultBookingCalendarRenderItem } = props;
  const style = React.useMemo(() => getItemPositionStyle(marginStart, width), [marginStart, width]);
  return (
    <div className={clsx(bookingCalendarItemDefaultClasses.className, className)} style={style} data-id={props.item.id}>
      <BookingCalendarRenderItem {...props} />
    </div>
  );
}
