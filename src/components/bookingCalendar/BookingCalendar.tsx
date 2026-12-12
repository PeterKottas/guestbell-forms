import * as React from 'react';
import { BookingCalendarClasses, bookingCalendarDefaultClasses } from './classes';
import clsx from 'clsx';
import {
  BookingCalendarDateRange,
  BookingCalendarItemT,
  defaultGetMomentFormatFunction,
  GetNewMomentFunctionType,
  defaultGetNewMomentFunction,
  defaultGridAvailableSteps,
  GetMomentFormatFunctionType,
  ZoomLevel,
  defaultStepMs,
} from './common';
import {
  BookingCalendarControls as DefaultBookingCalendarControls,
  BookingCalendarControlsProps,
} from './bookingCalendarControls/BookingCalendarControls';
import { generateGridItems, LaneSourceData, splitBookingsToLanes } from './utils';
import {
  BookingCalendarLane as DefaultBookingCalendarLane,
  BookingCalendarLaneProps,
} from './bookingCalendarLane/BookingCalendarLane';
import { BookingCalendarItemProps, bookingCalendarItemDefaultClasses } from './bookingCalendarItem';
import { BookingCalendarRenderItemProps } from './bookingCalendarRenderItem';
import {
  BookingCalendarGrid as DefaultBookingCalendarGrid,
  BookingCalendarGridProps,
} from './bookingCalendarGrid/BookingCalendarGrid';
import {
  BookingCalendarLaneHeader as DefaultBookingCalendarLaneHeader,
  BookingCalendarLaneHeaderProps,
} from './bookingCalendarLaneHeader';
import {
  BookingCalendarLanesHeader as DefaultBookingCalendarLanesHeader,
  BookingCalendarLanesHeaderProps,
  bookingCalendarLanesHeaderDefaultClasses,
} from './bookingCalendarLanesHeader';
import {
  BookingCalendarDatePicker as DefaultBookingCalendarDatePicker,
  BookingCalendarDatePickerProps,
} from './bookingCalendarDatePicker';
import { BookingCalendarTimeAxis } from './bookingCalendarTimeAxis/BookingCalendarTimeAxis';
import { useElementSize } from '../../utils/useElementSize';
import {
  BookingCalendarSelection,
  BookingCalendarSelectionData,
} from './bookingCalendarSelection/BookingCalendarSelection';
import { bookingCalendarLaneDefaultClasses } from './bookingCalendarLane';
import { bookingCalendarSelectionDefaultClasses } from './bookingCalendarSelection/classes';
import {
  BookingCalendarNowSectionProps,
  BookingCalendarNowSection as DefaultBookingCalendarNowSection,
} from './bookingCalendarNowSection';
import dayjs from '../../utils/dayjs';
import type { StepMs } from '../../utils/dayjs';
import { useStableCallback } from '../../utils/hooks';

export interface BookingCalendarProps<T extends BookingCalendarItemT, TLaneData> extends BookingCalendarClasses {
  getMoment?: () => Date;

  bookings: T[];
  from: Date;
  till: Date;
  getMomentFormatFunction?: GetMomentFormatFunctionType;
  getNewMomentFunction?: GetNewMomentFunctionType;
  onRangeChange?: (range: BookingCalendarDateRange) => void;
  step?: StepMs;
  showZoomAllButton?: boolean;
  showGrid?: boolean;
  gridAvailableSteps?: StepMs[];
  goalGridWidthPx?: number;
  minLanesCount?: number;
  lanesSource?: LaneSourceData<T, TLaneData>[];
  unmatchedLanesToFront?: boolean;
  children?: React.ReactNode;
  bookingCalendarTopLeftHeader?: React.ReactNode;
  filteringButton?: React.ReactNode;

  zoomLevels?: ZoomLevel[];
  filterBookingsToZoom?: (booking: T) => boolean;

  showSelection?: boolean;
  minSelectionSize?: number;
  onSelection?: (items: T[], from: Date, till: Date, e: React.MouseEvent<HTMLElement>) => void;
  selectionContent?: React.ReactNode;

  showHeader?: boolean;
  showTimeAxis?: boolean;
  showNowSection?: boolean;
  alwaysShowNowSections?: boolean;

  headersClickEnabled?: boolean;
  onHeaderClick?: (range: BookingCalendarDateRange) => void;

  BookingCalendarItem?: React.ComponentType<BookingCalendarItemProps<T>>;
  BookingCalendarRenderItem?: React.ComponentType<BookingCalendarRenderItemProps<T>>;
  BookingCalendarLane?: React.ComponentType<BookingCalendarLaneProps<T>>;
  BookingCalendarControls?: React.ComponentType<BookingCalendarControlsProps<T>>;
  BookingCalendarGrid?: React.ComponentType<BookingCalendarGridProps>;
  BookingCalendarLaneHeader?: React.ComponentType<BookingCalendarLaneHeaderProps<TLaneData>>;
  BookingCalendarLanesHeader?: React.ComponentType<BookingCalendarLanesHeaderProps>;
  BookingCalendarDatePicker?: React.ComponentType<BookingCalendarDatePickerProps> | React.ReactNode;
  BookingCalendarNowSection?: React.ComponentType<BookingCalendarNowSectionProps>;
}

export function BookingCalendar<T extends BookingCalendarItemT, TLaneData>(props: BookingCalendarProps<T, TLaneData>) {
  const {
    getMoment = () => new Date(),
    bookings,
    className,
    laneContainerClassName,
    laneHeaderContainerClassName,
    lanesHeaderContainerClassName,
    lanesHeaderHeaderContainerClassName,
    controlsClasses,
    tableClassName,
    from,
    till,
    onRangeChange,
    step = defaultStepMs,
    showGrid = true,
    showHeader = true,
    showSelection = true,
    showNowSection = true,
    alwaysShowNowSections = false,
    onSelection,
    minSelectionSize = 10,
    selectionContent,
    showZoomAllButton = true,
    gridAvailableSteps = defaultGridAvailableSteps,
    getMomentFormatFunction = defaultGetMomentFormatFunction,
    getNewMomentFunction = defaultGetNewMomentFunction,
    goalGridWidthPx = 60,
    minLanesCount,
    lanesSource,
    unmatchedLanesToFront = true,
    filterBookingsToZoom,
    zoomLevels,
    BookingCalendarControls = DefaultBookingCalendarControls,
    BookingCalendarItem,
    BookingCalendarLane = DefaultBookingCalendarLane,
    BookingCalendarRenderItem,
    BookingCalendarGrid = DefaultBookingCalendarGrid,
    BookingCalendarLaneHeader = DefaultBookingCalendarLaneHeader,
    BookingCalendarLanesHeader = DefaultBookingCalendarLanesHeader,
    BookingCalendarDatePicker = DefaultBookingCalendarDatePicker,
    BookingCalendarNowSection = DefaultBookingCalendarNowSection,
    bookingCalendarTopLeftHeader,
    filteringButton,
    headersClickEnabled = true,
    onHeaderClick,
    children,
  } = props;
  const { showTimeAxis = Boolean(bookings?.length) || Boolean(lanesSource?.length) } = props;
  const lanes = React.useMemo(
    () =>
      splitBookingsToLanes<T, TLaneData>(bookings, from, till, minLanesCount ?? 0, lanesSource, unmatchedLanesToFront),
    [bookings, from, till, minLanesCount, lanesSource, unmatchedLanesToFront]
  );
  const { observe, scrollWidth: width } = useElementSize<HTMLDivElement>();
  const startOfStep = React.useMemo(() => dayjs(from).startOf('day').toDate(), [from]);
  const { items: gridItems, bestStep } = React.useMemo(
    () => generateGridItems(from, till, step, width, gridAvailableSteps, goalGridWidthPx, startOfStep),
    [from, till, step, width, gridAvailableSteps, goalGridWidthPx, startOfStep]
  );
  const containerRef = React.useRef<HTMLDivElement>(null);
  const onSelected = useStableCallback((data: BookingCalendarSelectionData, e: React.MouseEvent<HTMLElement>) => {
    if (!from || !till || !width || !onRangeChange) {
      return;
    }
    const selectionLeft = Math.min(data.origin[0] - window.scrollX, data.target[0] - window.scrollX);
    const selectionRight = Math.max(data.origin[0] - window.scrollX, data.target[0] - window.scrollX);
    const selectionTop = Math.min(data.origin[1] - window.scrollY, data.target[1] - window.scrollY);
    const selectionBottom = Math.max(data.origin[1] - window.scrollY, data.target[1] - window.scrollY);
    const durationMs = till.getTime() - from.getTime();
    const toTimeSpace = (num: number) => (num / (width || 1)) * durationMs;
    const timeSpaceStart = new Date(from.getTime() + toTimeSpace(selectionLeft));
    const timeSpaceEnd = new Date(from.getTime() + toTimeSpace(selectionRight));
    if (onSelection) {
      const itemSelector = `.${bookingCalendarLaneDefaultClasses.className}:not(.${bookingCalendarLanesHeaderDefaultClasses.laneClassName}) > .${bookingCalendarItemDefaultClasses.className}`;
      const allItems = Array.from(containerRef.current?.querySelectorAll(itemSelector) ?? []);
      const selectionAreaBB = containerRef.current
        ?.querySelector(`.${bookingCalendarSelectionDefaultClasses.root}`)
        ?.getBoundingClientRect();
      if (!selectionAreaBB) {
        return;
      }
      const selectedItems = allItems.filter((item) => {
        const itemBB = item.getBoundingClientRect();
        const itemLeft = itemBB.left - selectionAreaBB.left;
        const itemTop = itemBB.top - selectionAreaBB.top;
        const itemRight = itemBB.right - selectionAreaBB.left;
        const itemBottom = itemBB.bottom - selectionAreaBB.top;
        return (
          itemLeft < selectionRight &&
          itemRight > selectionLeft &&
          itemTop < selectionBottom &&
          itemBottom > selectionTop
        );
      });
      const selectedIds = selectedItems.map((item) => item.getAttribute('data-id'));
      onSelection(
        bookings?.filter((b) => selectedIds.includes(b.id?.toString())),
        timeSpaceStart,
        timeSpaceEnd,
        e
      );
    }
  });
  const firstDataRowIndex = showHeader ? 2 : 1;
  return (
    <div className={clsx(bookingCalendarDefaultClasses.className, className)} ref={containerRef}>
      <BookingCalendarControls<T>
        {...controlsClasses}
        getMoment={getMoment}
        items={bookings}
        from={from}
        till={till}
        onRangeChange={onRangeChange}
        step={step}
        filterBookingsToZoom={filterBookingsToZoom}
        zoomLevels={zoomLevels}
        filteringButton={filteringButton}
        showZoomAllButton={showZoomAllButton}
        bookingCalendarDatePicker={
          <>
            {typeof BookingCalendarDatePicker === 'function' ? (
              <BookingCalendarDatePicker
                from={from}
                till={till}
                onRangeChange={onRangeChange}
                getNewMomentFunction={getNewMomentFunction}
              />
            ) : (
              BookingCalendarDatePicker
            )}
          </>
        }
      />
      <div className={clsx(bookingCalendarDefaultClasses.tableClassName, tableClassName)}>
        {showGrid && (
          <BookingCalendarGrid
            firstDataRowIndex={firstDataRowIndex}
            items={gridItems}
            dataRowsCount={lanes.length}
            width={width}
            containerRef={showHeader ? undefined : observe}
          />
        )}
        {showNowSection && (
          <BookingCalendarNowSection
            firstDataRowIndex={firstDataRowIndex}
            from={from}
            till={till}
            dataRowsCount={lanes.length}
            width={width}
            alwaysShowSections={alwaysShowNowSections}
          />
        )}
        {showSelection && (
          <BookingCalendarSelection
            firstDataRowIndex={firstDataRowIndex}
            dataRowsCount={lanes.length + (showTimeAxis ? 1 : 0)}
            onSelected={onSelected}
            width={width}
            minSelectionSize={minSelectionSize}
          >
            {selectionContent}
          </BookingCalendarSelection>
        )}
        {showHeader && (
          <>
            <div
              className={clsx(
                bookingCalendarDefaultClasses.lanesHeaderHeaderContainerClassName,
                lanesHeaderHeaderContainerClassName
              )}
            >
              {bookingCalendarTopLeftHeader}
            </div>
            <div
              className={clsx(
                bookingCalendarDefaultClasses.lanesHeaderContainerClassName,
                lanesHeaderContainerClassName
              )}
              ref={observe}
            >
              <BookingCalendarLanesHeader
                {...controlsClasses}
                from={from}
                till={till}
                onRangeChange={headersClickEnabled ? (onHeaderClick ?? onRangeChange) : undefined}
                step={step}
              />
            </div>
          </>
        )}

        {lanes.map((lane, laneIndex) => {
          const LaneBookingCalendarLaneHeader = lane.BookingCalendarLaneHeader ?? BookingCalendarLaneHeader;
          const LaneBookingCalendarLane = lane.BookingCalendarLane ?? BookingCalendarLane;
          return (
            <React.Fragment key={laneIndex}>
              <div
                className={clsx(
                  bookingCalendarDefaultClasses.laneHeaderContainerClassName,
                  laneHeaderContainerClassName,
                  lane.rowClassName,
                  {
                    [`${bookingCalendarDefaultClasses.laneHeaderContainerClassName}--last`]:
                      laneIndex === lanes.length - 1,
                    [`${bookingCalendarDefaultClasses.laneHeaderContainerClassName}--first`]: laneIndex === 0,
                  }
                )}
              >
                <LaneBookingCalendarLaneHeader<TLaneData>
                  laneKey={lane.laneKey ?? laneIndex}
                  data={lane.data as TLaneData}
                />
              </div>
              <div
                className={clsx(
                  bookingCalendarDefaultClasses.laneContainerClassName,
                  laneContainerClassName,
                  lane.rowClassName,
                  {
                    [`${bookingCalendarDefaultClasses.laneContainerClassName}--last`]: laneIndex === lanes.length - 1,
                    [`${bookingCalendarDefaultClasses.laneContainerClassName}--first`]: laneIndex === 0,
                  }
                )}
              >
                <LaneBookingCalendarLane
                  laneIndex={laneIndex}
                  items={lane.items}
                  from={from}
                  till={till}
                  BookingCalendarItem={lane.BookingCalendarItem ?? BookingCalendarItem}
                  BookingCalendarRenderItem={lane.BookingCalendarRenderItem ?? BookingCalendarRenderItem}
                  step={step}
                />
              </div>
            </React.Fragment>
          );
        })}
        <div />
        {showTimeAxis && (
          <div ref={showGrid || showGrid ? undefined : observe}>
            <BookingCalendarTimeAxis
              items={gridItems}
              bestStep={bestStep}
              getMomentFormatFunction={getMomentFormatFunction}
            />
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
