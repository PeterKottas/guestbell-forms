import clsx from 'clsx';
import { bookingCalendarLaneHeaderDefaultClasses, BookingCalendarLaneHeaderClasses } from './classes';

export interface BookingCalendarLaneHeaderProps<TLaneData> extends BookingCalendarLaneHeaderClasses {
  laneKey: string | number;
  data: TLaneData;
}

export function BookingCalendarLaneHeader<TLaneData>(props: BookingCalendarLaneHeaderProps<TLaneData>) {
  const { className, laneKey } = props;
  return <div className={clsx(bookingCalendarLaneHeaderDefaultClasses.className, className)}>{laneKey}.</div>;
}
