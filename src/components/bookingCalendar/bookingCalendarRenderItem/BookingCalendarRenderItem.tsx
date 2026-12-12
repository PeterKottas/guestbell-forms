import clsx from 'clsx';
import * as React from 'react';
import { BookingCalendarItemProps } from '../bookingCalendarItem';
import { BookingCalendarItemT } from '../common';
import { bookingCalendarRenderItemDefaultClasses, BookingCalendarRenderItemClasses } from './classes';
import dayjs from '../../../utils/dayjs';

export interface BookingCalendarRenderItemProps<T extends BookingCalendarItemT>
  extends BookingCalendarItemProps<T>, BookingCalendarRenderItemClasses {
  alwaysShowContent?: boolean;
  children?: React.ReactNode;
}

export function BookingCalendarRenderItem<T extends BookingCalendarItemT>(props: BookingCalendarRenderItemProps<T>) {
  const {
    item,
    className,
    laneIndex,
    itemIndex,
    width,
    endIsCut,
    startIsCut,
    alwaysShowContent,
    children = (
      <>
        {laneIndex}-{itemIndex}
        <br />
        {item.from ? dayjs(item.from).format('M/D H:mm') : null}
        <br />
        {item.till ? dayjs(item.till).format('M/D H:mm') : null}
      </>
    ),
  } = props;
  return item ? (
    <div
      className={clsx(bookingCalendarRenderItemDefaultClasses.className, className, {
        [bookingCalendarRenderItemDefaultClasses.cutStartClassname!]: startIsCut,
        [bookingCalendarRenderItemDefaultClasses.cutEndClassname!]: endIsCut,
      })}
    >
      {(alwaysShowContent || width > 0.1) && children}
    </div>
  ) : null;
}
