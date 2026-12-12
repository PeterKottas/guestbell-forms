import * as React from 'react';
import { bookingCalendarSelectionDefaultClasses } from './classes';
import { useStableCallback } from '../../../utils/hooks';

export type BookingCalendarSelectionCoordinates = [number, number];
export interface BookingCalendarSelectionData {
  origin: BookingCalendarSelectionCoordinates;
  target: BookingCalendarSelectionCoordinates;
}
export interface BookingCalendarSelectionProps {
  disabled?: boolean;
  onSelecting?: (data: BookingCalendarSelectionData) => void;
  onSelected?: (data: BookingCalendarSelectionData, e: React.MouseEvent<HTMLElement>) => void;
  dataRowsCount: number;
  firstDataRowIndex: number;
  minSelectionSize: number;
  children?: React.ReactNode;
  width: number;
}

export function BookingCalendarSelection(props: BookingCalendarSelectionProps) {
  const { width, dataRowsCount, firstDataRowIndex, minSelectionSize, children } = props;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const animationTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hold, setHold] = React.useState(false);
  const [selectionBox, setSelectionBox] = React.useState(false);
  const [selectionBoxOrigin, setSelectionBoxOrigin] = React.useState<BookingCalendarSelectionCoordinates>([0, 0]);
  const [selectionBoxTarget, setSelectionBoxTarget] = React.useState<BookingCalendarSelectionCoordinates>([0, 0]);
  const [animation, setAnimation] = React.useState('');

  React.useEffect(() => {
    return () => {
      if (animationTimerRef.current != null) {
        clearTimeout(animationTimerRef.current);
      }
    };
  }, []);

  const onSelectedStable = useStableCallback(props.onSelected ?? (() => {}));
  const onSelectingStable = useStableCallback(props.onSelecting ?? (() => {}));

  const handleMouseLeave = () => {
    /* v3 keeps commented-out leave handling */
  };

  const handleMouseUp = (evt: React.MouseEvent<HTMLElement>) => {
    if (hold) {
      const distance = Math.sqrt(
        Math.pow(selectionBoxTarget[1] - selectionBoxOrigin[1], 2) +
          Math.pow(selectionBoxTarget[0] - selectionBoxOrigin[0], 2)
      );
      setHold(false);
      setAnimation('bookingCalendar__selection--fadeout');
      animationTimerRef.current = setTimeout(() => {
        setSelectionBox(false);
        setAnimation('');
        setSelectionBoxOrigin([0, 0]);
        setSelectionBoxTarget([0, 0]);
        animationTimerRef.current = null;
      }, 300);
      if (distance < minSelectionSize) {
        return;
      }
      onSelectedStable(
        {
          origin: selectionBoxOrigin,
          target: selectionBoxTarget,
        },
        evt
      );
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (props.disabled || e.nativeEvent.button !== 0) {
      return;
    }
    if (animationTimerRef.current != null) {
      clearTimeout(animationTimerRef.current);
      animationTimerRef.current = null;
    }
    setSelectionBox(false);
    setAnimation('');

    const bb = containerRef.current?.getBoundingClientRect();
    if (!bb) {
      return;
    }
    const origin: BookingCalendarSelectionCoordinates = [e.nativeEvent.pageX - bb.x, e.nativeEvent.pageY - bb.y];
    setHold(true);
    setSelectionBoxOrigin(origin);
    setSelectionBoxTarget(origin);
  };

  const handleMouseMove = (evt: React.MouseEvent<HTMLDivElement>) => {
    if (hold && !selectionBox) {
      setSelectionBox(true);
    }
    if (selectionBox && animationTimerRef.current == null) {
      const bb = containerRef.current?.getBoundingClientRect();
      const target: BookingCalendarSelectionCoordinates = [
        evt.nativeEvent.pageX - (bb?.x ?? 0),
        evt.nativeEvent.pageY - (bb?.y ?? 0),
      ];
      setSelectionBoxTarget(target);
      onSelectingStable({
        origin: selectionBoxOrigin,
        target,
      });
    }
  };

  const baseStyle: React.CSSProperties = {
    zIndex: 10,
    left: Math.min(selectionBoxOrigin[0] - window.scrollX, selectionBoxTarget[0] - window.scrollX),
    top: Math.min(selectionBoxOrigin[1] - window.scrollY, selectionBoxTarget[1] - window.scrollY),
    height: Math.abs(selectionBoxTarget[1] - selectionBoxOrigin[1] - 1),
    width: Math.abs(selectionBoxTarget[0] - selectionBoxOrigin[0] - 1),
    userSelect: 'none',
  };
  const boxVisible =
    Math.sqrt(
      Math.pow(selectionBoxTarget[1] - selectionBoxOrigin[1], 2) +
        Math.pow(selectionBoxTarget[0] - selectionBoxOrigin[0], 2)
    ) > minSelectionSize;

  return (
    <div
      ref={containerRef}
      className={bookingCalendarSelectionDefaultClasses.root}
      style={{
        zIndex: selectionBox ? 99999 : undefined,
        gridRowEnd: `span ${dataRowsCount}`,
        gridRowStart: firstDataRowIndex,
        ...(width ? { width: `${width}px` } : {}),
      }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {boxVisible && selectionBox && (
        <div className={`${bookingCalendarSelectionDefaultClasses.selection} ${animation}`} style={baseStyle}>
          {children}
        </div>
      )}
    </div>
  );
}
