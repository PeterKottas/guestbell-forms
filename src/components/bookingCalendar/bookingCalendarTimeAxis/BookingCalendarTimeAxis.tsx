import * as React from 'react';
import { BookingCalendarTimeAxisClasses, bookingCalendarTimeAxisDefaultClasses } from './classes';
import clsx from 'clsx';
import { GridItem } from '../utils';
import { GetMomentFormatFunctionType } from '../common';
import type { StepMs } from '../../../utils/dayjs';
import dayjs from '../../../utils/dayjs';

export interface BookingCalendarTimeAxisProps extends BookingCalendarTimeAxisClasses {
  items: GridItem[];
  bestStep: StepMs;
  getMomentFormatFunction: GetMomentFormatFunctionType;
}

export function BookingCalendarTimeAxis(props: BookingCalendarTimeAxisProps) {
  const { className, timeAxisItemClassName, items, getMomentFormatFunction, bestStep } = props;
  const svgRef = React.useRef<SVGSVGElement>(null);
  return (
    <svg className={clsx(bookingCalendarTimeAxisDefaultClasses.className, className)} ref={svgRef} height="100">
      <g>
        {items.map((item, key) => (
          <svg key={key} x={`${item.left * 100}%`}>
            <text
              transform="translate(-7) rotate(90)"
              className={clsx(bookingCalendarTimeAxisDefaultClasses.timeAxisItemClassName, timeAxisItemClassName)}
            >
              {item.date && dayjs(item.date).format(getMomentFormatFunction?.(item.date, bestStep))}
            </text>
          </svg>
        ))}
      </g>
    </svg>
  );
}
