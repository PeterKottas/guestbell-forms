import type * as React from 'react';
import dayjs, { type StepMs } from '../../utils/dayjs';
import type { BookingCalendarItemProps } from './bookingCalendarItem';
import type { BookingCalendarLaneProps } from './bookingCalendarLane';
import type { BookingCalendarLaneHeaderProps } from './bookingCalendarLaneHeader';
import type { BookingCalendarRenderItemProps } from './bookingCalendarRenderItem';
import { BookingCalendarItemT, BookingCalendarItemWithOriginalIndexT } from './common';

const d = (date: Date) => dayjs(date);

export function groupBy<T>(items: T[], iterator: (item: T) => number | string): { [key: string | number]: T[] } {
  return items.reduce(
    (obj, item) => {
      const key = iterator(item);
      if (!Object.prototype.hasOwnProperty.call(obj, key)) {
        obj[key] = [];
      }
      obj[key].push(item);
      return obj;
    },
    {} as { [key: string | number]: T[] }
  );
}

export interface LaneSourceData<T extends BookingCalendarItemT, TLaneData> {
  laneKey: number;
  data?: TLaneData;
  rowClassName?: string;
  BookingCalendarItem?: React.ComponentType<BookingCalendarItemProps<T>>;
  BookingCalendarRenderItem?: React.ComponentType<BookingCalendarRenderItemProps<T>>;
  BookingCalendarLaneHeader?: React.ComponentType<BookingCalendarLaneHeaderProps<TLaneData>>;
  BookingCalendarLane?: React.ComponentType<BookingCalendarLaneProps<T>>;
}

export interface LaneData<T extends BookingCalendarItemT, TLaneData> extends LaneSourceData<T, TLaneData> {
  items: (T & Partial<BookingCalendarItemWithOriginalIndexT>)[];
}

export function splitBookingsToLanes<T extends BookingCalendarItemT, TLaneData>(
  bookings: T[],
  from: Date,
  till: Date,
  minLanesCount: number,
  lanesSource: LaneSourceData<T, TLaneData>[] = [],
  unmatchedToFront = true
) {
  if (!bookings) {
    return [];
  }
  let lanes: LaneData<T, TLaneData>[] = [];
  if (lanesSource?.length) {
    lanes = lanesSource.map((source) => ({
      ...source,
      items: [],
    }));
  }
  const bookingsWithoutLaneKey = bookings.filter((a) => a.laneKey === undefined);
  const bookingsWithLaneKey = bookings.filter((a) => a.laneKey !== undefined);
  if (bookingsWithLaneKey.length) {
    const grouped = groupBy(
      bookingsWithLaneKey.map((booking, originalIndex) => ({
        ...booking,
        originalIndex,
      })),
      (a) => a.laneKey!
    );
    lanes = Object.keys(grouped).map((key) => ({
      laneKey: Number(key),
      items: grouped[key],
      ...lanesSource?.find((a) => a.laneKey === Number(key)),
    }));
    const missingLanes = lanesSource?.filter((a) => !lanes.some((l) => l.laneKey === a.laneKey));
    lanes = lanes.concat(missingLanes.map((a) => ({ ...a, items: [] })));
  }
  if (bookingsWithoutLaneKey.length) {
    const remainingBookings: (T & BookingCalendarItemWithOriginalIndexT)[] = bookingsWithoutLaneKey
      .map((booking, originalIndex) => ({ ...booking, originalIndex }))
      .sort((a, b) => a.from.getTime() - b.from.getTime());
    while (remainingBookings.length > 0) {
      let min = 99999999999999;
      let bookingIndex = -1;
      let laneIndex = -1;
      lanes.forEach((lane, index) => {
        if (lanesSource?.some((l) => l.laneKey === lane.laneKey)) {
          return;
        }
        const lastTill = lane.items[lane.items.length - 1]?.till ?? from;
        const distances = remainingBookings.map((booking) => {
          const dist = d(booking.from).diff(d(lastTill));
          if (lane.items.length === 0) {
            return Math.abs(dist);
          }
          return dist;
        });
        const nonNegative = distances.filter((a) => a >= 0);
        if (nonNegative.length === 0) {
          return;
        }
        const _min = Math.min(...nonNegative);
        if (_min < min) {
          min = _min;
          bookingIndex = distances.indexOf(_min);
          laneIndex = index;
        }
      });
      if (bookingIndex >= 0 && laneIndex >= 0) {
        lanes[laneIndex].items = lanes[laneIndex].items.concat({
          ...remainingBookings[bookingIndex],
        });
        remainingBookings.splice(bookingIndex, 1);
      } else {
        lanes = lanes.concat({
          items: [{ ...remainingBookings[0] }],
          laneKey: lanes.length,
          data: undefined,
        });
        remainingBookings.shift();
      }
    }
  }
  for (let index = 0; index < lanes.length; index++) {
    const laneItems = lanes[index].items;
    const tillMs = till.getTime();
    const normal = laneItems.filter((a) => a.till.getTime() < tillMs);
    normal.sort((a, b) => a.from.getTime() - b.from.getTime());
    const atEnd = laneItems.filter((a) => a.till.getTime() >= tillMs);
    atEnd.sort((a, b) => a.from.getTime() - b.from.getTime());
    lanes[index].items = [...normal, ...atEnd];
  }
  if (lanes.length < minLanesCount) {
    lanes = lanes.concat(
      new Array<LaneData<T, TLaneData>>(minLanesCount - lanes.length)
        .fill(null as unknown as LaneData<T, TLaneData>)
        .map((_, index) => ({
          items: [],
          laneKey: index + lanes.length,
          data: null as TLaneData,
        }))
    );
  }
  const findIndex = (
    arr: (LaneData<T, TLaneData> | LaneSourceData<T, TLaneData>)[],
    laneKey: string | undefined | number
  ): number => {
    const unmatchedVal = unmatchedToFront ? Number.MIN_SAFE_INTEGER : Number.MAX_SAFE_INTEGER;
    if (laneKey === undefined || laneKey === null) {
      return unmatchedVal;
    }
    const index = arr.findIndex((item) => item.laneKey === laneKey);
    return index === -1 ? unmatchedVal : index;
  };

  const sortArrayByLaneKeys = (
    referenceArray: LaneSourceData<T, TLaneData>[],
    arrayToSort: LaneData<T, TLaneData>[]
  ): LaneData<T, TLaneData>[] => {
    return [...arrayToSort].sort((a, b) => {
      const indexA = findIndex(referenceArray, a.laneKey);
      const indexB = findIndex(referenceArray, b.laneKey);
      return indexA - indexB;
    });
  };
  lanes = sortArrayByLaneKeys(lanesSource, lanes);
  return lanes;
}

type Picked = Pick<BookingCalendarItemT, 'from' | 'till'>;

/** Adjacent bookings (end === next start) do not overlap. */
export function itemsOverlap(a: Picked, b: Picked) {
  if (!a?.from || !a?.till || !b?.from || !b?.till) {
    return false;
  }
  const aFrom = a.from.getTime();
  const aTill = a.till.getTime();
  const bFrom = b.from.getTime();
  const bTill = b.till.getTime();
  if (bTill <= aFrom || bFrom >= aTill) {
    return false;
  }
  return true;
}

export const getItemPositionStyle = (marginStart: number, width: number) =>
  ({
    marginLeft: `${marginStart * 100}%`,
    width: `${width * 100}%`,
  }) as React.CSSProperties;

export function calculateItemsDimensions<T extends BookingCalendarItemT>(items: T[], from: Date, till: Date) {
  let lastEnd = 0;
  const widthMs = till.getTime() - from.getTime();
  const startMs = from.getTime();
  const endMs = till.getTime();
  return widthMs > 0
    ? items?.map((item) => {
        const itemFromMs = item.from.getTime();
        const itemTillMs = item.till.getTime();
        const startIsCut = itemFromMs < startMs;
        const realStart = (itemFromMs - startMs) / widthMs;
        const realFrom = startIsCut ? new Date(startMs) : item.from;
        const start = startIsCut ? 0 : realStart;
        const endIsCut = itemTillMs > endMs;
        const realEnd = (itemTillMs - startMs) / widthMs;
        const end = endIsCut ? (endMs - startMs) / widthMs : realEnd;
        const realTill = endIsCut ? new Date(endMs) : item.till;
        const marginStart = start - lastEnd;
        const width = end - start;
        if (end > 0 && start < 1) {
          lastEnd = Math.max(Math.min(realEnd, 1), 0);
        }
        return {
          item,
          start,
          realStart,
          realFrom,
          startIsCut,
          width,
          end,
          realEnd,
          realTill,
          endIsCut,
          marginStart,
        };
      })
    : [];
}

export const generateControlItems = (from: Date, till: Date, step: StepMs, startOfStep: Date) => {
  if (!from || !till || step == null) {
    return [];
  }
  const fromMs = from.getTime();
  const tillMs = till.getTime();
  let steps = Math.max(Math.ceil((tillMs - fromMs) / step), 2);
  let subtract = (startOfStep.getTime() - fromMs) % step;
  if (subtract > 0) {
    subtract -= step;
  }
  if (tillMs - fromMs > step) {
    steps += 1;
  }
  return new Array(steps).fill(0).map((_, index) => ({
    from: new Date(fromMs + subtract + step * index),
    till: new Date(fromMs + subtract + step * (index + 1)),
    id: index,
  }));
};

export interface GridItem {
  left: number;
  date: Date;
  stepProportion: number;
  opacity: number;
}

export const generateGridItems = (
  from: Date,
  till: Date,
  step: StepMs,
  containerWidthPx: number,
  availableSteps: StepMs[],
  goalGridWidthPx: number,
  startOfStep: Date
): { items: GridItem[]; bestStep: StepMs } => {
  if (
    !from ||
    !till ||
    !containerWidthPx ||
    !availableSteps?.length ||
    !goalGridWidthPx ||
    step == null ||
    !startOfStep
  ) {
    return { bestStep: availableSteps?.[0], items: [] };
  }
  const stepMs = step;
  const fromMs = from.getTime();
  const tillMs = till.getTime();
  const timeLengthMs = tillMs - fromMs;
  const approximateStepsCount = containerWidthPx / goalGridWidthPx;
  const approximateStepMs = timeLengthMs / approximateStepsCount;
  const availableStepsDistancesMs = availableSteps.map((a) => Math.abs(a - approximateStepMs));
  const smallestDistance = Math.min(...availableStepsDistancesMs);
  const bestStepIndex = availableStepsDistancesMs.findIndex((a) => a === smallestDistance);
  const bestStep = availableSteps[bestStepIndex];
  const fromOffsetMs = d(from).utcOffset() * 60 * 1000;
  const subtract = (fromMs + fromOffsetMs) % bestStep;
  let startMs = fromMs - subtract;
  const stepDates: Date[] = [];
  while (startMs <= tillMs) {
    stepDates.push(new Date(startMs));
    startMs += bestStep;
  }
  return {
    items: stepDates
      .filter((date) => date.getTime() > fromMs && date.getTime() < tillMs)
      .map((date) => {
        const dateMs = date.getTime();
        const stepProportion = ((dateMs + fromOffsetMs) % stepMs) / stepMs;
        let numberOfRoots = 0;
        let current = stepProportion;
        let currentTop = 1;
        const tolerance = 0.001;
        while (current > tolerance && current < currentTop - tolerance) {
          numberOfRoots += 1;
          currentTop = 1 / Math.pow(2, numberOfRoots);
          if (current > currentTop) {
            current -= currentTop;
          }
        }
        return {
          left: (dateMs - fromMs) / timeLengthMs,
          date,
          stepProportion,
          opacity: 1 / (numberOfRoots || 1),
        };
      }),
    bestStep,
  };
};
