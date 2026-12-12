import type { Duration } from '../../../utils/dayjs';
import type { OpeningHoursDayObj } from '../openingHoursDay';

export const defaultTranslations = {
  open: 'Open',
  closed: 'Closed',
  and: 'and',
  hour: 'hour',
  hours: 'hours',
  minute: 'minute',
  minutes: 'minutes',
};

export type OpeningHoursLabelTranslations = Partial<typeof defaultTranslations>;

export class OpeningHoursUtil {
  public getTimeFromMidnight(time: Duration, midnight: Duration = time) {
    midnight = midnight
      .clone()
      .subtract(midnight.hours(), 'hours')
      .subtract(midnight.minutes(), 'minutes')
      .subtract(midnight.seconds(), 'seconds')
      .subtract(midnight.milliseconds(), 'milliseconds');
    return time.asMilliseconds() - midnight.asMilliseconds();
  }

  public getTotalTimeString(times: Duration[], translations?: OpeningHoursLabelTranslations) {
    const resolved = { ...defaultTranslations, ...translations };
    let totalTime = 0;
    let newTimes = times.slice(0).map((item) => this.getTimeFromMidnight(item, times[0]));
    if (times.length % 2 === 1) {
      newTimes = newTimes.concat([86400000 + 60 * 1000]);
    }
    for (let index = 0; index < newTimes.length - 1; index++) {
      if (index % 2 === 0) {
        totalTime += newTimes[index + 1] - newTimes[index];
      }
    }
    const hours = Math.floor(totalTime / 3600000);
    const minutes = Math.floor(totalTime / (60 * 1000)) % 60;
    const hoursFormatted = hours ? hours.toFixed(0) + ' ' + (hours > 1 ? resolved.hours : resolved.hour) : '';
    const minutesFormatted = minutes
      ? minutes.toFixed(0) + ' ' + (minutes > 1 ? resolved.minutes : resolved.minute)
      : '';
    if (hoursFormatted && minutesFormatted) {
      return (
        <span>
          {resolved.open} {hoursFormatted} {resolved.and} {minutesFormatted}
        </span>
      );
    }
    if (hoursFormatted) {
      return (
        <span>
          {resolved.open} {hoursFormatted}
        </span>
      );
    }
    if (minutesFormatted) {
      return (
        <span>
          {resolved.open} {minutesFormatted}
        </span>
      );
    }
    return <span>{resolved.closed}</span>;
  }

  public getLabelSuffix(day: OpeningHoursDayObj, translations?: OpeningHoursLabelTranslations) {
    const resolved = { ...defaultTranslations, ...translations };
    return day && day.times && day.times.length === 0
      ? resolved.closed
      : this.getTotalTimeString(
          (day.times || []).reduce<Duration[]>((a, b) => a.concat([b.opens, b.closes]), []),
          translations
        );
  }
}

const util = new OpeningHoursUtil();
export default util;
