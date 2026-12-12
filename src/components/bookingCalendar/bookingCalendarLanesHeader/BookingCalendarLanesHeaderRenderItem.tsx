import clsx from 'clsx';
import { BookingCalendarRenderItemProps } from '../bookingCalendarRenderItem';
import { bookingCalendarRenderItemDefaultClasses } from '../bookingCalendarRenderItem/classes';
import { BookingCalendarItemT, BookingCalendarDateRange } from '../common';
import { Button } from '../../button/Button';
import dayjs from '../../../utils/dayjs';
import { useStableCallback } from '../../../utils/hooks';
export const BookingCalendarLanesHeaderRenderItemFactory = (
  onRangeChange?: (range: BookingCalendarDateRange) => void
) =>
  function BookingCalendarLanesHeaderRenderItem<T extends BookingCalendarItemT>(
    props: BookingCalendarRenderItemProps<T>
  ) {
    const { item, className, startIsCut, endIsCut, realFrom, realTill } = props;
    const onClick = useStableCallback(() => onRangeChange?.({ from: item.from, till: item.till }));
    const isToday = dayjs(item.from).isSame(dayjs(), 'day') && dayjs(item.till).diff(dayjs(item.from), 'hour') === 24;
    const ButtonComponent = onRangeChange ? Button : 'div';
    return item ? (
      <div className={clsx(bookingCalendarRenderItemDefaultClasses.className, className)}>
        <ButtonComponent
          className={clsx('bookingCalendar__lanesHeader__renderItem__button', {
            'bookingCalendar__lanesHeader__renderItem__button--today': isToday,
          })}
          {...(onRangeChange ? { noShadow: true, onClick: onClick, type: 'primary' as const } : {})}
        >
          {startIsCut || endIsCut ? (
            <>
              {dayjs(item.from).format('ddd, Do')}
              <br />
              <span className="bookingCalendar__lanesHeader__renderItem__button__mutedText bookingCalendar__lanesHeader__renderItem__button__mutedText--split">
                <span>{startIsCut && dayjs(realFrom).format('M/D H:mm')}</span>
                <span>{endIsCut && dayjs(realTill).format('M/D H:mm')}</span>
              </span>
            </>
          ) : (
            <>
              {dayjs(item.from).format('ddd')}
              <br />
              <span className="bookingCalendar__lanesHeader__renderItem__button__mutedText">
                {dayjs(item.from).format('Do')}
              </span>
            </>
          )}
        </ButtonComponent>
      </div>
    ) : null;
  };
