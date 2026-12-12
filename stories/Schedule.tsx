import * as React from 'react';
import { BookingCalendar, type BookingCalendarItemT, dayjs, itemsOverlap, stepMs } from '../src';

function randomIntFromInterval(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1) + min);
}

const generateBookingItemsBetweenDates = (from: Date, till: Date, count = 50): BookingCalendarItemT[] => {
  const width = till.getTime() - from.getTime();
  const startMs = from.getTime();
  return new Array(count).fill(0).map((_, index) => {
    const itemFrom = randomIntFromInterval(0, till.getTime() - startMs) + startMs;
    const itemWidth = randomIntFromInterval(width / 100, width / 50);
    return {
      id: index,
      from: new Date(itemFrom),
      till: new Date(itemFrom + itemWidth),
      laneKey: randomIntFromInterval(1, 3) === 1 ? undefined : randomIntFromInterval(1, 3),
    };
  });
};

export const Schedule = () => {
  const [{ from, till }, setRange] = React.useState({
    from: dayjs().startOf('day').subtract(1, 'day').toDate(),
    till: dayjs().startOf('day').add(7, 'days').toDate(),
  });

  const bookings = React.useMemo(
    () =>
      generateBookingItemsBetweenDates(dayjs(from).subtract(10, 'day').toDate(), dayjs(till).add(10, 'day').toDate()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable seed data like the legacy story
    []
  );

  const items = React.useMemo(() => bookings.filter((b) => itemsOverlap(b, { from, till })), [from, till, bookings]);

  const onSelection = React.useCallback(
    (_items: BookingCalendarItemT[], selectionFrom: Date, selectionTill: Date, e: React.MouseEvent<HTMLElement>) => {
      if (e.ctrlKey) {
        setRange({ from: selectionFrom, till: selectionTill });
      }
    },
    []
  );

  return (
    <div className="container">
      <BookingCalendar
        bookings={items}
        from={from}
        till={till}
        step={stepMs(1, 'day')}
        onRangeChange={setRange}
        onSelection={onSelection}
        selectionContent="Hold CTRL to zoom"
        lanesSource={new Array(3).fill(0).map((_, index) => ({
          laneKey: index,
          data: { data: 'test' },
          rowClassName: 'test',
        }))}
        zoomLevels={[
          { step: stepMs(1, 'day'), label: 'Day' },
          { step: stepMs(1, 'week'), label: 'Week' },
        ]}
      />
    </div>
  );
};

export default Schedule;
