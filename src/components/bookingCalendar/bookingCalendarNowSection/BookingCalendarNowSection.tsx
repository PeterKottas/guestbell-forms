import * as React from 'react';
import { BookingCalendarNowSectionClasses, bookingCalendarNowSectionDefaultClasses } from './classes';
import clsx from 'clsx';
import dayjs from '../../../utils/dayjs';

export interface BookingCalendarNowSectionProps extends BookingCalendarNowSectionClasses {
  dataRowsCount: number;
  firstDataRowIndex: number;
  width: number;
  from: Date;
  till: Date;
  alwaysShowSections?: boolean;
}

export function BookingCalendarNowSection(props: BookingCalendarNowSectionProps) {
  const {
    className,
    areaAfter,
    areaBefore,
    now,
    dataRowsCount,
    firstDataRowIndex,
    width,
    from,
    till,
    alwaysShowSections,
  } = props;
  const style = React.useMemo(
    () => ({
      gridRowStart: firstDataRowIndex,
      gridRowEnd: `span ${dataRowsCount}`,
      ...(width ? { width: `${width}px` } : {}),
    }),
    [dataRowsCount, width, firstDataRowIndex]
  );
  const widthMs = till.getTime() - from.getTime();
  const startMs = from.getTime();
  const endMs = till.getTime();
  const onePxMs = Math.max(widthMs / (width || 1), 5000);
  const [nowMs, setNowMs] = React.useState(() => dayjs().valueOf());
  const renderBefore = nowMs > startMs;
  const renderAfter = nowMs < endMs;
  React.useEffect(() => {
    if (renderBefore && renderAfter) {
      const interval = window.setInterval(() => {
        setNowMs(dayjs().valueOf());
      }, onePxMs);
      return () => window.clearInterval(interval);
    }
  }, [onePxMs, renderBefore, renderAfter]);

  return (
    <div className={clsx(className, bookingCalendarNowSectionDefaultClasses.className)} style={style}>
      {renderBefore && (alwaysShowSections || renderAfter) && (
        <div
          className={clsx(areaBefore, bookingCalendarNowSectionDefaultClasses.areaBefore)}
          style={{
            width: `${((nowMs - startMs) / widthMs) * 100}%`,
          }}
        />
      )}
      {renderBefore && renderAfter && <div className={clsx(now, bookingCalendarNowSectionDefaultClasses.now)} />}
      {renderAfter && (alwaysShowSections || renderBefore) && (
        <div
          className={clsx(areaAfter, bookingCalendarNowSectionDefaultClasses.areaAfter)}
          style={{
            width: `${((endMs - nowMs) / widthMs) * 100}%`,
          }}
        />
      )}
    </div>
  );
}
