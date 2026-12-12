import type * as React from 'react';
import dayjs, { stepMs, type StepMs } from '../../utils/dayjs';

export interface BookingCalendarItemT {
  from: Date;
  till: Date;
  id: string | number;
  laneKey?: string | number;
}

export interface BookingCalendarItemWithOriginalIndexT {
  originalIndex: number;
}

export interface BookingCalendarDateRange {
  from: Date;
  till: Date;
}

export interface ZoomLevel {
  step: StepMs;
  label: React.ReactNode;
}

export const defaultGetMomentFormatFunction = (date: Date, bestStep: StepMs): string | undefined => {
  if (!date || bestStep == null) {
    return undefined;
  }
  const d = dayjs(date);
  if (d.valueOf() === d.startOf('day').valueOf()) {
    return 'MMM Do';
  }
  return 'h:mm a';
};

export type GetMomentFormatFunctionType = typeof defaultGetMomentFormatFunction;

export const defaultGetNewMomentFunction = (date: Date): Date => {
  return dayjs(date).toDate();
};

export type GetNewMomentFunctionType = typeof defaultGetNewMomentFunction;

export const defaultGridAvailableSteps: StepMs[] = [
  stepMs(1, 'minute'),
  stepMs(5, 'minute'),
  stepMs(10, 'minute'),
  stepMs(15, 'minute'),
  stepMs(20, 'minute'),
  stepMs(30, 'minute'),
  stepMs(1, 'hour'),
  stepMs(2, 'hour'),
  stepMs(4, 'hour'),
  stepMs(6, 'hour'),
  stepMs(8, 'hour'),
  stepMs(12, 'hour'),
  stepMs(1, 'day'),
];

export const defaultStepMs = stepMs(1, 'day');
