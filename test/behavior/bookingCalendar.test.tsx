import * as React from 'react';
import dayjs, { stepMs } from '../../src/utils/dayjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { BookingCalendar } from '../../src/components/bookingCalendar/BookingCalendar';
import {
  defaultGetMomentFormatFunction,
  defaultGetNewMomentFunction,
  defaultGridAvailableSteps,
  type BookingCalendarItemT,
} from '../../src/components/bookingCalendar/common';
import {
  calculateItemsDimensions,
  generateControlItems,
  generateGridItems,
  getItemPositionStyle,
  groupBy,
  itemsOverlap,
  splitBookingsToLanes,
} from '../../src/components/bookingCalendar/utils';
import { dayDiff } from '../../src/utils/timeUtil';
import { ThemeProvider } from '../../src/theme';
import { BookingCalendarNowSection } from '../../src/components/bookingCalendar/bookingCalendarNowSection/BookingCalendarNowSection';
import { BookingCalendarSelection } from '../../src/components/bookingCalendar/bookingCalendarSelection/BookingCalendarSelection';

const SCROLL_WIDTH = 1200;

vi.mock('../../src/utils/useElementSize', () => ({
  useElementSize: () => ({
    observe: vi.fn(),
    scrollWidth: SCROLL_WIDTH,
  }),
}));

class ResizeObserverStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

type Item = BookingCalendarItemT & { label?: string };

function d(iso: string): Date {
  return dayjs(iso).toDate();
}

function booking(id: string | number, from: string, till: string, laneKey?: number): Item {
  return {
    id,
    from: d(from),
    till: d(till),
    ...(laneKey !== undefined ? { laneKey } : {}),
  };
}

describe('groupBy', () => {
  it.each([
    [
      [
        { id: 'a', laneKey: 1 },
        { id: 'b', laneKey: 2 },
        { id: 'c', laneKey: 1 },
      ],
      (i: { laneKey: number }) => i.laneKey,
      {
        1: [
          { id: 'a', laneKey: 1 },
          { id: 'c', laneKey: 1 },
        ],
        2: [{ id: 'b', laneKey: 2 }],
      },
    ],
    [[], (i: { k: string }) => i.k, {}],
  ] as const)('groups items by key', (items, iterator, expected) => {
    expect(groupBy([...items], iterator as (item: (typeof items)[number]) => string | number)).toEqual(expected);
  });
});

describe('itemsOverlap', () => {
  const a = { from: d('2024-03-10T10:00:00'), till: d('2024-03-10T12:00:00') };

  it.each([
    ['fully inside', d('2024-03-10T10:30:00'), d('2024-03-10T11:30:00'), true],
    ['before', d('2024-03-10T08:00:00'), d('2024-03-10T09:00:00'), false],
    ['after', d('2024-03-10T13:00:00'), d('2024-03-10T14:00:00'), false],
    ['adjacent after end', d('2024-03-10T12:00:00'), d('2024-03-10T13:00:00'), false],
    ['adjacent before start', d('2024-03-10T09:00:00'), d('2024-03-10T10:00:00'), false],
  ] as const)('%s', (_label, from, till, expected) => {
    expect(itemsOverlap(a, { from, till })).toBe(expected);
  });

  it.each([
    [null, a.till, a.from, a.till],
    [a.from, null, a.from, a.till],
  ] as const)('returns false when a bound is missing', (from, till, _f, _t) => {
    expect(itemsOverlap({ from, till } as { from: Date; till: Date }, a)).toBe(false);
  });
});

describe('getItemPositionStyle', () => {
  it.each([
    [0, 0.5, { marginLeft: '0%', width: '50%' }],
    [0.25, 0.25, { marginLeft: '25%', width: '25%' }],
  ] as const)('marginStart=%s width=%s', (marginStart, width, expected) => {
    expect(getItemPositionStyle(marginStart, width)).toEqual(expected);
  });
});

describe('calculateItemsDimensions', () => {
  const from = d('2024-03-10T08:00:00');
  const till = d('2024-03-11T08:00:00');

  it('maps a fully visible item to proportional start, width, and margin', () => {
    const items = [booking('1', '2024-03-10T10:00:00', '2024-03-10T14:00:00')];
    const [dim] = calculateItemsDimensions(items, from, till);
    expect(dim.start).toBeCloseTo(2 / 24);
    expect(dim.width).toBeCloseTo(4 / 24);
    expect(dim.marginStart).toBeCloseTo(2 / 24);
    expect(dim.startIsCut).toBe(false);
    expect(dim.endIsCut).toBe(false);
    expect(dim.realFrom.getTime()).toBe(d('2024-03-10T10:00:00').getTime());
    expect(dim.realTill.getTime()).toBe(d('2024-03-10T14:00:00').getTime());
  });

  it('clips items that extend before from or after till', () => {
    const items = [
      booking('early', '2024-03-10T06:00:00', '2024-03-10T09:00:00'),
      booking('late', '2024-03-11T06:00:00', '2024-03-11T10:00:00'),
    ];
    const dims = calculateItemsDimensions(items, from, till);
    expect(dims[0].start).toBe(0);
    expect(dims[0].startIsCut).toBe(true);
    expect(dims[0].realFrom.getTime()).toBe(from.getTime());
    expect(dims[1].end).toBe(1);
    expect(dims[1].endIsCut).toBe(true);
    expect(dims[1].realTill.getTime()).toBe(till.getTime());
  });

  it('places sequential non-overlapping items with zero margin after the first', () => {
    const items = [
      booking('a', '2024-03-10T09:00:00', '2024-03-10T10:00:00'),
      booking('b', '2024-03-10T12:00:00', '2024-03-10T13:00:00'),
    ];
    const dims = calculateItemsDimensions(items, from, till);
    expect(dims[0].marginStart).toBeCloseTo(dims[0].start);
    expect(dims[1].marginStart).toBeCloseTo(dims[1].start - dims[0].end);
  });

  it('returns an empty array when the range has zero width', () => {
    const same = d('2024-03-10T08:00:00');
    expect(calculateItemsDimensions([booking('x', '2024-03-10T09:00:00', '2024-03-10T10:00:00')], same, same)).toEqual(
      []
    );
  });

  it('handles a booking spanning local midnight inside the window', () => {
    const dayFrom = d('2024-03-10T18:00:00');
    const dayTill = d('2024-03-11T18:00:00');
    const items = [booking('night', '2024-03-10T22:00:00', '2024-03-11T02:00:00')];
    const [dim] = calculateItemsDimensions(items, dayFrom, dayTill);
    expect(dim.start).toBeCloseTo(4 / 24);
    expect(dim.width).toBeCloseTo(4 / 24);
    expect(dayjs(dim.realFrom).format('YYYY-MM-DD HH:mm')).toBe('2024-03-10 22:00');
    expect(dayjs(dim.realTill).format('YYYY-MM-DD HH:mm')).toBe('2024-03-11 02:00');
  });
});

describe('splitBookingsToLanes', () => {
  const from = d('2024-03-10T00:00:00');
  const till = d('2024-03-11T00:00:00');

  it('returns [] for nullish bookings', () => {
    expect(splitBookingsToLanes(null as unknown as Item[], from, till, 0)).toEqual([]);
    expect(splitBookingsToLanes(undefined as unknown as Item[], from, till, 0)).toEqual([]);
  });

  it('assigns explicit laneKey bookings to their lanes', () => {
    const bookings = [
      booking('a', '2024-03-10T08:00:00', '2024-03-10T09:00:00', 5),
      booking('b', '2024-03-10T10:00:00', '2024-03-10T11:00:00', 2),
    ];
    const lanes = splitBookingsToLanes(bookings, from, till, 0);
    const byKey = Object.fromEntries(lanes.map((l) => [l.laneKey, l.items.map((i) => i.id)]));
    expect(byKey[5]).toEqual(['a']);
    expect(byKey[2]).toEqual(['b']);
  });

  it('packs non-overlapping bookings without laneKey into one lane', () => {
    const bookings = [
      booking('a', '2024-03-10T08:00:00', '2024-03-10T09:00:00'),
      booking('b', '2024-03-10T10:00:00', '2024-03-10T11:00:00'),
    ];
    const lanes = splitBookingsToLanes(bookings, from, till, 0);
    const withItems = lanes.filter((l) => l.items.length > 0);
    expect(withItems).toHaveLength(1);
    expect(withItems[0].items.map((i) => i.id)).toEqual(['a', 'b']);
  });

  it('puts overlapping bookings without laneKey on separate lanes', () => {
    const bookings = [
      booking('a', '2024-03-10T08:00:00', '2024-03-10T10:00:00'),
      booking('b', '2024-03-10T09:00:00', '2024-03-10T11:00:00'),
    ];
    const lanes = splitBookingsToLanes(bookings, from, till, 0);
    const withItems = lanes.filter((l) => l.items.length > 0);
    expect(withItems).toHaveLength(2);
    expect(withItems[0].items[0].id).toBe('a');
    expect(withItems[1].items[0].id).toBe('b');
  });

  it('pads empty lanes up to minLanesCount', () => {
    const lanes = splitBookingsToLanes([], from, till, 3);
    expect(lanes).toHaveLength(3);
    expect(lanes.every((l) => l.items.length === 0)).toBe(true);
    expect(lanes.map((l) => l.laneKey)).toEqual([0, 1, 2]);
  });

  it('sorts lane items with in-range first by from, then items ending at/after till', () => {
    const bookings = [
      booking('late-end', '2024-03-10T20:00:00', '2024-03-11T02:00:00'),
      booking('mid', '2024-03-10T12:00:00', '2024-03-10T13:00:00'),
      booking('early', '2024-03-10T08:00:00', '2024-03-10T09:00:00'),
    ];
    const lanes = splitBookingsToLanes(bookings, from, till, 0);
    const ids = lanes.find((l) => l.items.length === 3)!.items.map((i) => i.id);
    expect(ids[0]).toBe('early');
    expect(ids[1]).toBe('mid');
    expect(ids[2]).toBe('late-end');
  });
});

describe('generateControlItems', () => {
  const from = d('2024-03-10T08:00:00');
  const till = d('2024-03-11T08:00:00');
  const step = stepMs(6, 'hour');
  const startOfStep = d('2024-03-10T00:00:00');

  it('returns [] when required arguments are missing', () => {
    expect(generateControlItems(null as unknown as Date, till, step, startOfStep)).toEqual([]);
  });

  it('produces aligned step boundaries and at least two segments', () => {
    const items = generateControlItems(from, till, step, startOfStep);
    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(items[0].from.getTime()).toBe(d('2024-03-10T06:00:00').getTime());
    expect(items[0].till.getTime() - items[0].from.getTime()).toBe(step);
    expect(items[items.length - 1].till.getTime()).toBeGreaterThan(till.getTime() - step);
  });

  it('uses minimum two steps for a very short range', () => {
    const shortTill = dayjs(from).add(30, 'minute').toDate();
    const hourStep = stepMs(1, 'hour');
    const items = generateControlItems(from, shortTill, hourStep, startOfStep);
    expect(items).toHaveLength(2);
  });

  it('does not mutate the range start date when building segments', () => {
    const rangeFrom = d('2024-03-10T08:00:00');
    const before = rangeFrom.getTime();
    const first = generateControlItems(rangeFrom, till, step, startOfStep);
    expect(rangeFrom.getTime()).toBe(before);
    const second = generateControlItems(rangeFrom, till, step, startOfStep);
    expect(second[0].from.getTime()).toBe(first[0].from.getTime());
    expect(second.map((s) => s.till.getTime())).toEqual(first.map((s) => s.till.getTime()));
  });
});

describe('generateGridItems', () => {
  const from = d('2024-03-10T08:00:00');
  const till = d('2024-03-11T08:00:00');
  const step = stepMs(1, 'day');
  const startOfStep = dayjs(from).startOf('day').toDate();

  it('returns empty items when width or steps are missing', () => {
    const result = generateGridItems(from, till, step, 0, defaultGridAvailableSteps, 60, startOfStep);
    expect(result.items).toEqual([]);
    expect(result.bestStep).toEqual(defaultGridAvailableSteps[0]);
  });

  it('picks a step near goalGridWidthPx and returns interior grid lines only', () => {
    const { items, bestStep } = generateGridItems(
      from,
      till,
      step,
      SCROLL_WIDTH,
      defaultGridAvailableSteps,
      60,
      startOfStep
    );
    expect(bestStep).toBe(stepMs(1, 'hour'));
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((i) => i.date.getTime() > from.getTime() && i.date.getTime() < till.getTime())).toBe(true);
    expect(items.every((i) => i.left >= 0 && i.left <= 1)).toBe(true);
    expect(items.every((i) => i.opacity > 0 && i.opacity <= 1)).toBe(true);
  });

  it('steps forward by bestStep without mutating from', () => {
    const fromFixed = d('2024-03-10T08:00:00');
    const before = fromFixed.getTime();
    generateGridItems(fromFixed, till, step, SCROLL_WIDTH, defaultGridAvailableSteps, 60, startOfStep);
    expect(fromFixed.getTime()).toBe(before);
  });
});

describe('common pure helpers', () => {
  it.each([
    [d('2024-03-10T00:00:00'), stepMs(1, 'hour'), 'MMM Do', 'Mar 10th'],
    [d('2024-03-10T14:30:00'), stepMs(1, 'hour'), 'h:mm a', '2:30 pm'],
  ] as const)('defaultGetMomentFormatFunction(%s)', (date, bestStep, formatToken, formatted) => {
    expect(defaultGetMomentFormatFunction(date, bestStep)).toBe(formatToken);
    expect(dayjs(date).format(formatToken)).toBe(formatted);
  });

  it('defaultGetMomentFormatFunction returns undefined for missing args', () => {
    expect(defaultGetMomentFormatFunction(null as unknown as Date, stepMs(1, 'hour'))).toBeUndefined();
  });

  it('defaultGetNewMomentFunction wraps a Date', () => {
    const dt = d('2024-03-10T08:00:00');
    const out = defaultGetNewMomentFunction(dt);
    expect(dayjs(out).format('YYYY-MM-DD HH:mm')).toBe('2024-03-10 08:00');
  });
});

describe('dayDiff (timeUtil)', () => {
  const dur = (hours: number, minutes = 0) => dayjs.duration({ hours, minutes });

  it.each([
    [dur(8), dur(17), 0],
    [dur(8), dur(32), 1],
    [dur(22), dur(2), 0],
  ] as const)('dayDiff from %s to %s', (start, end, expected) => {
    expect(dayDiff(start, end)).toBe(expected);
  });

  it('treats end before start-of-day anchor as same calendar day distance', () => {
    expect(dayDiff(dur(10), dur(8))).toBe(0);
  });
});

function renderCalendar(ui: React.ReactElement) {
  return render(<ThemeProvider theme={{}}>{ui}</ThemeProvider>);
}

function navButtons(container: HTMLElement) {
  const bar = container.querySelector('.bookingCalendar__controls__buttonsContainer');
  expect(bar).toBeTruthy();
  return within(bar as HTMLElement).getAllByRole('button');
}

function expectRange(call: { from: Date; till: Date }, from: Date, till: Date) {
  expect(call.from.getTime()).toBe(from.getTime());
  expect(call.till.getTime()).toBe(till.getTime());
}

describe('BookingCalendar render', () => {
  const rangeFrom = d('2024-03-10T00:00:00');
  const rangeTill = d('2024-03-11T00:00:00');

  it('renders lane headers and booking items with position styles', () => {
    const bookings = [
      booking('one', '2024-03-10T09:00:00', '2024-03-10T12:00:00'),
      booking('two', '2024-03-10T14:00:00', '2024-03-10T16:00:00'),
    ];
    const { container } = renderCalendar(
      <BookingCalendar
        bookings={bookings}
        from={rangeFrom}
        till={rangeTill}
        showNowSection={false}
        showSelection={false}
      />
    );
    const lanes = container.querySelectorAll('.bookingCalendar__lane');
    expect(lanes.length).toBeGreaterThanOrEqual(1);
    const items = container.querySelectorAll('.bookingCalendar__laneContainer .bookingCalendar__item');
    expect(items).toHaveLength(2);
    const [first, second] = Array.from(items);
    expect(first).toHaveAttribute('data-id', 'one');
    expect(first).toHaveStyle({ marginLeft: '37.5%', width: '12.5%' });
    expect(second).toHaveAttribute('data-id', 'two');
    const secondEl = second as HTMLElement;
    expect(secondEl.style.width).toBe('8.333333333333325%');
    expect(parseFloat(secondEl.style.marginLeft)).toBeCloseTo(8.3333, 2);
    expect(container.querySelectorAll('.bookingCalendar__laneHeaderContainer').length).toBeGreaterThanOrEqual(1);
  });

  it('calls onRangeChange when stepping with navigation buttons', async () => {
    const onRangeChange = vi.fn();
    const user = userEvent.setup();
    const { container } = renderCalendar(
      <BookingCalendar
        bookings={[]}
        from={rangeFrom}
        till={rangeTill}
        onRangeChange={onRangeChange}
        BookingCalendarDatePicker={null}
        showNowSection={false}
        showSelection={false}
      />
    );
    const buttons = navButtons(container);
    expect(buttons).toHaveLength(6);
    await user.click(buttons[1]);
    expectRange(
      onRangeChange.mock.calls[0][0],
      dayjs(rangeFrom).subtract(1, 'day').toDate(),
      dayjs(rangeTill).subtract(1, 'day').toDate()
    );
    await user.click(buttons[3]);
    expectRange(
      onRangeChange.mock.calls[1][0],
      dayjs(rangeFrom).add(1, 'day').toDate(),
      dayjs(rangeTill).add(1, 'day').toDate()
    );
    await user.click(buttons[0]);
    expectRange(
      onRangeChange.mock.calls[2][0],
      dayjs(rangeFrom).subtract(7, 'days').toDate(),
      dayjs(rangeTill).subtract(7, 'days').toDate()
    );
    await user.click(buttons[4]);
    expectRange(
      onRangeChange.mock.calls[3][0],
      dayjs(rangeFrom).add(7, 'days').toDate(),
      dayjs(rangeTill).add(7, 'days').toDate()
    );
  });

  it('today button jumps to the current day window', () => {
    vi.useFakeTimers({ now: new Date('2024-03-15T14:30:00') });
    const onRangeChange = vi.fn();
    const { container } = renderCalendar(
      <BookingCalendar
        bookings={[]}
        from={rangeFrom}
        till={rangeTill}
        onRangeChange={onRangeChange}
        BookingCalendarDatePicker={null}
        showNowSection={false}
        showSelection={false}
      />
    );
    const todayButton = navButtons(container)[2];
    expect(todayButton).not.toBeDisabled();
    fireEvent.click(todayButton);
    expectRange(onRangeChange.mock.calls[0][0], d('2024-03-15T00:00:00'), d('2024-03-16T00:00:00'));
  });

  it('zoom level menu sets range from start of day', async () => {
    const onRangeChange = vi.fn();
    const user = userEvent.setup();
    const zoomLevels = [
      { step: stepMs(1, 'day'), label: '1d' },
      { step: stepMs(7, 'days'), label: '1w' },
    ];
    const { container } = renderCalendar(
      <BookingCalendar
        bookings={[]}
        from={rangeFrom}
        till={rangeTill}
        onRangeChange={onRangeChange}
        zoomLevels={zoomLevels}
        BookingCalendarDatePicker={null}
        showNowSection={false}
        showSelection={false}
      />
    );
    await user.click(container.querySelector('.bookingCalendar__controls__zoomLevelsButton')!);
    const weekItem = await screen.findByRole('menuitem', { name: '1w' });
    await user.click(weekItem);
    expectRange(
      onRangeChange.mock.calls[0][0],
      dayjs(rangeFrom).startOf('day').toDate(),
      dayjs(rangeFrom).startOf('day').add(7, 'days').toDate()
    );
  });

  it('renders now section proportion when now falls inside the range', () => {
    vi.useFakeTimers({ now: new Date('2024-03-10T12:00:00') });
    const { container } = renderCalendar(
      <BookingCalendar
        bookings={[booking('x', '2024-03-10T08:00:00', '2024-03-10T09:00:00')]}
        from={rangeFrom}
        till={rangeTill}
        showSelection={false}
        minLanesCount={1}
      />
    );
    const nowRoot = container.querySelector('.bookingCalendar__nowSection');
    expect(nowRoot).toBeTruthy();
    const before = nowRoot!.querySelector('.bookingCalendar__nowSection__before') as HTMLElement;
    expect(before).toHaveStyle({ width: '50%' });
  });
});

describe('v4 cleanup', () => {
  it('clears the now-line interval on unmount', () => {
    vi.useFakeTimers({ now: new Date('2024-03-10T12:00:00') });
    const clearSpy = vi.spyOn(window, 'clearInterval');
    const { unmount } = render(
      <BookingCalendarNowSection
        from={d('2024-03-10T00:00:00')}
        till={d('2024-03-11T00:00:00')}
        width={1200}
        dataRowsCount={1}
        firstDataRowIndex={1}
      />
    );
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });

  it('clears fade-out timeout on unmount', () => {
    vi.useFakeTimers();
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { container, unmount } = render(
      <BookingCalendarSelection width={100} dataRowsCount={1} firstDataRowIndex={1} minSelectionSize={1} />
    );
    const root = container.querySelector('.bookingCalendar__selection__container') as HTMLElement;
    fireEvent.mouseDown(root, {
      clientX: 10,
      clientY: 10,
      pageX: 10,
      pageY: 10,
      button: 0,
    });
    fireEvent.mouseMove(root, {
      clientX: 40,
      clientY: 40,
      pageX: 40,
      pageY: 40,
    });
    fireEvent.mouseUp(root, {
      clientX: 40,
      clientY: 40,
      pageX: 40,
      pageY: 40,
      button: 0,
    });
    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
