import * as React from 'react';
import clsx from 'clsx';
import {
  BookingCalendar,
  type BookingCalendarItemT,
  BookingCalendarRenderItem,
  type BookingCalendarRenderItemProps,
  dayjs,
  stepMs,
} from '../src';
import './overlappingSchedule.scss';

type TItem = BookingCalendarItemT & { overlapping?: boolean };

const generateBookingItemsBetweenDates = (from: Date, till: Date): TItem[] => {
  const width = till.getTime() - from.getTime();
  const startMs = from.getTime();
  const nonOverlappingCount = 10;
  const laneCount = 6;
  let i = 0;
  return new Array(laneCount)
    .fill(0)
    .map((_, laneIndex) => [
      ...new Array(nonOverlappingCount).fill(0).map((_, index) => {
        const itemFrom = startMs + index * (width / nonOverlappingCount);
        const itemWidth = width / (nonOverlappingCount + 1);
        return {
          id: i++,
          from: new Date(itemFrom),
          till: new Date(itemFrom + itemWidth),
          laneKey: laneIndex,
        };
      }),
      ...(laneIndex === 0
        ? [
            {
              id: i++,
              from: new Date(from),
              till: new Date(till),
              laneKey: laneIndex,
              overlapping: true,
            },
          ]
        : laneIndex === 1
          ? [
              {
                id: i++,
                from: new Date(startMs - width / 2),
                till: new Date(till.getTime() + width / 2),
                laneKey: laneIndex,
                overlapping: true,
              },
              {
                id: i++,
                from: new Date(startMs - width / 2),
                till: new Date(till.getTime() + width / 2),
                laneKey: laneIndex,
                overlapping: true,
              },
            ]
          : laneIndex === 2
            ? [
                {
                  id: i++,
                  from: new Date(till.getTime() - width / 2),
                  till: new Date(till),
                  laneKey: laneIndex,
                  overlapping: true,
                },
              ]
            : laneIndex === 3
              ? [
                  {
                    id: i++,
                    from: new Date(startMs + width / (nonOverlappingCount * 2)),
                    till: new Date(till.getTime() - width / (nonOverlappingCount * 2)),
                    laneKey: laneIndex,
                    overlapping: true,
                  },
                ]
              : laneIndex === 4
                ? [
                    {
                      id: i++,
                      from: new Date(startMs + width / (nonOverlappingCount * 2)),
                      till: new Date(till.getTime() - width / (nonOverlappingCount * 2)),
                      laneKey: laneIndex,
                      overlapping: true,
                    },
                    {
                      id: i++,
                      from: new Date(startMs + width / (nonOverlappingCount * 2)),
                      till: new Date(till.getTime() - width / (nonOverlappingCount * 2)),
                      laneKey: laneIndex,
                      overlapping: true,
                    },
                  ]
                : []),
    ])
    .reduce((acc, val) => acc.concat(val), []);
};

export const OverlappingSchedule = () => {
  const [{ from, till }, setRange] = React.useState({
    from: dayjs().startOf('day').toDate(),
    till: dayjs().startOf('day').add(7, 'days').toDate(),
  });

  const bookings = React.useMemo(
    () => generateBookingItemsBetweenDates(from, till),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- legacy story keeps a fixed dataset per mount
    []
  );

  const onSelection = React.useCallback(
    (_items: TItem[], selectionFrom: Date, selectionTill: Date, e: React.MouseEvent<HTMLElement>) => {
      if (e.ctrlKey) {
        setRange({ from: selectionFrom, till: selectionTill });
      }
    },
    []
  );

  const RenderItem: React.FC<BookingCalendarRenderItemProps<TItem>> = React.useCallback((props) => {
    return (
      <BookingCalendarRenderItem
        className={clsx({ overlapping__item: props.item.overlapping })}
        {...props}
        alwaysShowContent
      >
        <div />
      </BookingCalendarRenderItem>
    );
  }, []);

  return (
    <div className="container">
      <BookingCalendar
        bookings={bookings}
        from={from}
        till={till}
        step={stepMs(1, 'day')}
        onRangeChange={setRange}
        onSelection={onSelection}
        selectionContent="Hold CTRL to zoom"
        lanesSource={new Array(6).fill(0).map((_, index) => ({
          laneKey: index,
          data: { data: 'test' },
          rowClassName: 'test',
        }))}
        zoomLevels={[
          { step: stepMs(1, 'day'), label: 'Day' },
          { step: stepMs(1, 'week'), label: 'Week' },
        ]}
        BookingCalendarRenderItem={RenderItem}
        headersClickEnabled={false}
      />
    </div>
  );
};

export default OverlappingSchedule;
