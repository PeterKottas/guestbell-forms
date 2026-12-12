import clsx from 'clsx';
import * as React from 'react';
import { BookingCalendarDateRange, BookingCalendarItemT, ZoomLevel } from '../common';
import { BookingCalendarControlsClasses, bookingCalendarControlsDefaultClasses } from './classes';
import { Button } from '../../button/Button';
import {
  ArrowBackIcon,
  ArrowForwardIcon,
  DateRangeIcon,
  KeyboardArrowLeftIcon,
  KeyboardArrowRightIcon,
  TodayIcon,
  UnfoldLessIcon,
} from '../../../icons';
import { Menu, MenuItem } from '@mui/material';
import dayjs, { stepMs, type StepMs } from '../../../utils/dayjs';
import { useStableCallback } from '../../../utils/hooks';

export interface BookingCalendarControlsProps<T extends BookingCalendarItemT> extends BookingCalendarControlsClasses {
  getMoment: () => Date;
  items: T[];
  step: StepMs;
  from: Date;
  till: Date;
  zoomLevels?: ZoomLevel[];
  onRangeChange?: (range: BookingCalendarDateRange) => void;
  filterBookingsToZoom?: (booking: T) => boolean;
  bookingCalendarDatePicker?: React.ReactNode;
  filteringButton?: React.ReactNode;
  showZoomAllButton?: boolean;
}

const shiftRange = (from: Date, till: Date, deltaMs: number): BookingCalendarDateRange => ({
  from: new Date(from.getTime() + deltaMs),
  till: new Date(till.getTime() + deltaMs),
});

export function BookingCalendarControls<T extends BookingCalendarItemT>(props: BookingCalendarControlsProps<T>) {
  if (!props.step || !props.from || !props.till) return null;
  return <Controls {...props} />;
}

function Controls<T extends BookingCalendarItemT>(props: BookingCalendarControlsProps<T>) {
  const {
    getMoment,
    className,
    monthLabelClassName,
    buttonsContainerClassName,
    zoomBookingsButtonClassName,
    zoomLevelsButtonClassName,
    zoomLevelsButtonLabelClassName,
    zoomLevels,
    step,
    from,
    till,
    onRangeChange,
    items,
    filterBookingsToZoom = () => true,
    bookingCalendarDatePicker,
    filteringButton,
    showZoomAllButton,
  } = props;
  const rangeMs = till.getTime() - from.getTime();
  const selectedLevel = React.useMemo(() => zoomLevels?.find((level) => rangeMs === level.step), [zoomLevels, rangeMs]);
  const onStep = useStableCallback((deltaMs: StepMs) => {
    onRangeChange?.(shiftRange(from, till, deltaMs));
  });
  const onBigStepLeftClick = useStableCallback(() => onStep(stepMs(-7, 'day')));
  const onSmallStepLeftClick = useStableCallback(() => onStep(stepMs(-1, 'day')));
  const onBigStepRightClick = useStableCallback(() => onStep(stepMs(7, 'day')));
  const onSmallStepRightClick = useStableCallback(() => onStep(stepMs(1, 'day')));
  const onTodayClick = useStableCallback(() => {
    const start = dayjs(getMoment()).startOf('day');
    const stepLength = selectedLevel?.step ?? step;
    onRangeChange?.({
      from: start.toDate(),
      till: start.add(stepLength, 'millisecond').toDate(),
    });
  });
  const isTodayVisible = React.useMemo(() => {
    const now = dayjs();
    return dayjs(from).isBefore(now) && dayjs(from).add(1, 'day').isAfter(now);
  }, [from]);
  const filteredItems = React.useMemo(() => items?.filter(filterBookingsToZoom), [filterBookingsToZoom, items]);
  const onZoomBookingsClick = useStableCallback(() => {
    const minFromMs =
      Math.min(...(filteredItems?.filter(filterBookingsToZoom).map((a) => a.from.getTime()) ?? [from?.getTime()])) ??
      from?.getTime();
    const minFrom = new Date(from.getTime() - (from.getTime() - minFromMs));
    const maxTillMs =
      Math.max(...(filteredItems?.filter(filterBookingsToZoom).map((a) => a.till.getTime()) ?? [till?.getTime()])) ??
      till?.getTime();
    const maxTill = new Date(till.getTime() - (till.getTime() - maxTillMs));
    onRangeChange?.({
      from: minFrom,
      till: maxTill,
    });
  });
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <div className={clsx(bookingCalendarControlsDefaultClasses.className, className)}>
      {bookingCalendarDatePicker && (
        <div className={clsx(bookingCalendarControlsDefaultClasses.monthLabelClassName, monthLabelClassName)}>
          {bookingCalendarDatePicker}
        </div>
      )}
      <div className={clsx(bookingCalendarControlsDefaultClasses.buttonsContainerClassName, buttonsContainerClassName)}>
        {zoomLevels && zoomLevels.length > 0 && (
          <>
            <Button
              className={clsx(
                bookingCalendarControlsDefaultClasses.zoomLevelsButtonClassName,
                zoomLevelsButtonClassName
              )}
              aria-haspopup="true"
              aria-expanded={open ? 'true' : undefined}
              onClick={handleClick}
              noShadow={true}
            >
              <DateRangeIcon />
              {selectedLevel ? (
                <span
                  className={clsx(
                    bookingCalendarControlsDefaultClasses.zoomLevelsButtonLabelClassName,
                    zoomLevelsButtonLabelClassName
                  )}
                >{` ${selectedLevel.label}`}</span>
              ) : (
                ''
              )}
            </Button>
            <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
              {zoomLevels.map((level, index) => (
                <MenuItem
                  data-level={index}
                  key={index}
                  onClick={() => {
                    const start = dayjs(from).startOf('day');
                    onRangeChange?.({
                      from: start.toDate(),
                      till: start.add(level.step, 'millisecond').toDate(),
                    });
                    setAnchorEl(null);
                  }}
                  selected={rangeMs === level.step}
                >
                  {level.label}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
        <Button noShadow={true} onClick={onBigStepLeftClick}>
          <ArrowBackIcon />
        </Button>
        <Button noShadow={true} onClick={onSmallStepLeftClick}>
          <KeyboardArrowLeftIcon />
        </Button>
        <Button disabled={isTodayVisible} noShadow={true} onClick={onTodayClick}>
          <TodayIcon />
        </Button>
        <Button noShadow={true} onClick={onSmallStepRightClick}>
          <KeyboardArrowRightIcon />
        </Button>
        <Button noShadow={true} onClick={onBigStepRightClick}>
          <ArrowForwardIcon />
        </Button>
        {showZoomAllButton && (
          <Button
            className={clsx(
              bookingCalendarControlsDefaultClasses.zoomBookingsButtonClassName,
              zoomBookingsButtonClassName
            )}
            noShadow={true}
            disabled={!filteredItems?.length}
            onClick={onZoomBookingsClick}
          >
            <UnfoldLessIcon />
          </Button>
        )}
        {filteringButton}
      </div>
    </div>
  );
}
