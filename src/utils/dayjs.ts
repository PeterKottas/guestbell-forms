import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration.js';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import advancedFormat from 'dayjs/plugin/advancedFormat.js';
import utc from 'dayjs/plugin/utc.js';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore.js';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter.js';
import isBetween from 'dayjs/plugin/isBetween.js';

dayjs.extend(duration);
dayjs.extend(customParseFormat);
dayjs.extend(advancedFormat);
dayjs.extend(utc);
dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);
dayjs.extend(isBetween);

export default dayjs;
export type { Duration } from 'dayjs/plugin/duration.js';

/** Step length in milliseconds (replaces moment.Duration in the public API). */
export type StepMs = number;

import type { DurationUnitType } from 'dayjs/plugin/duration.js';

export function stepMs(amount: number, unit: DurationUnitType = 'millisecond'): StepMs {
  return dayjs.duration(amount, unit).asMilliseconds();
}
