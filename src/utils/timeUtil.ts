import type { Duration } from './dayjs';

const startOfDurationDay = (start: Duration) =>
  start
    .clone()
    .subtract(start.hours(), 'hours')
    .subtract(start.minutes(), 'minutes')
    .subtract(start.seconds(), 'seconds')
    .subtract(start.milliseconds(), 'milliseconds');

/** Calendar days between the anchor duration’s midnight and `end`. */
export function dayDiff(start: Duration, end: Duration) {
  const startOfDay = startOfDurationDay(start);
  const timeDiff = Math.abs(end.asMilliseconds() - startOfDay.asMilliseconds());
  return Math.floor(timeDiff / (1000 * 3600 * 24));
}
