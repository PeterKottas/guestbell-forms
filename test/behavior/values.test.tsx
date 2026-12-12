import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import Form, { useFormSnapshot } from '../../src/form';
import Submit from '../../src/components/submit';
import Money, { MoneyWithCurrency, defaultMoneyTranslations } from '../../src/components/money';
import { SelectValue } from '../../src/components/select';
import NumberInput from '../../src/components/numberInput';
import Time from '../../src/components/time';
import TimeSpan, { TimeSpanUnit } from '../../src/components/timeSpan';
import dayjs, { type Duration } from '../../src/utils/dayjs';

const submitButton = () => screen.getByRole('button', { name: 'Save' });

const eur: SelectValue = { value: 'EUR', label: 'Euro' };
const usd: SelectValue = { value: 'USD', label: 'US Dollar' };
const defaultCurrencies: SelectValue[] = [eur, usd];

const ControlledMoney = ({
  spy,
  initialPrices = [{ value: 10, currency: eur }],
  ...rest
}: Omit<React.ComponentProps<typeof Money>, 'prices' | 'onPricesChange' | 'currencies'> & {
  spy?: (prices: MoneyWithCurrency[]) => void;
  initialPrices?: MoneyWithCurrency[];
  currencies?: SelectValue[];
}) => {
  const [prices, setPrices] = React.useState(initialPrices);
  return (
    <Money
      currencies={rest.currencies ?? defaultCurrencies}
      {...rest}
      prices={prices}
      onPricesChange={(p) => {
        setPrices(p);
        spy?.(p);
      }}
    />
  );
};

const FormFieldCount = () => {
  const snapshot = useFormSnapshot();
  return <div data-testid="field-count">{snapshot.fields.length}</div>;
};

describe('Money', () => {
  it('applies money-input class and custom translations on remove title', () => {
    const forced: SelectValue = { value: 'EUR', label: 'Euro', forceSelected: true };
    const { container } = render(
      <ControlledMoney
        label="Price"
        currencies={[forced, usd]}
        initialPrices={[{ value: 1, currency: forced }]}
        translations={{ cannotRemoveDefaultCurrency: 'Nedá sa zmazať' }}
      />
    );
    expect(container.querySelector('.money-input')).toHaveClass('money-input');
    expect(screen.getByTitle('Nedá sa zmazať')).toHaveClass('guestbell-btn--disabled');
  });

  it('calls onPricesChange from the constructor when forced currencies are missing', () => {
    const forced: SelectValue = { value: 'EUR', label: 'Euro', forceSelected: true };
    const spy = vi.fn();
    render(<ControlledMoney spy={spy} currencies={[forced, usd]} initialPrices={[]} allowMultiple />);
    expect(spy).toHaveBeenCalled();
    const last = spy.mock.calls[spy.mock.calls.length - 1][0] as MoneyWithCurrency[];
    expect(last).toEqual(expect.arrayContaining([expect.objectContaining({ currency: forced, value: undefined })]));
  });

  it('changes amount and currency, adds and removes rows', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<ControlledMoney spy={spy} allowMultiple initialPrices={[]} />);
    await user.click(screen.getByTitle(defaultMoneyTranslations.addPrice));
    expect(spy).toHaveBeenLastCalledWith([{ value: undefined, currency: eur }]);

    const amount = screen.getByPlaceholderText('0.00');
    await user.type(amount, '12.5');
    const lastWithAmount = spy.mock.calls[spy.mock.calls.length - 1][0] as MoneyWithCurrency[];
    expect(lastWithAmount[0].value).toBe(12.5);

    await user.selectOptions(screen.getByRole('combobox'), 'USD');
    const afterCurrency = spy.mock.calls[spy.mock.calls.length - 1][0] as MoneyWithCurrency[];
    expect(afterCurrency[0].currency.value).toBe('USD');

    await user.click(screen.getByTitle(defaultMoneyTranslations.addNewCurrency));
    const afterAdd = spy.mock.calls[spy.mock.calls.length - 1][0] as MoneyWithCurrency[];
    expect(afterAdd).toHaveLength(2);
    expect(afterAdd[1].currency.value).toBe('EUR');

    await user.click(screen.getAllByTitle(defaultMoneyTranslations.removePrice)[0]);
    const afterRemove = spy.mock.calls[spy.mock.calls.length - 1][0] as MoneyWithCurrency[];
    expect(afterRemove).toHaveLength(1);
    expect(container.querySelector('.money-input__text')).toBeTruthy();
  });

  it('hides remove buttons when disableDelete is set', () => {
    render(<ControlledMoney disableDelete initialPrices={[{ value: 1, currency: eur }]} />);
    expect(screen.queryByTitle(defaultMoneyTranslations.removePrice)).toBeNull();
  });

  it('shows a currency label instead of a select when only one currency remains', () => {
    const { container } = render(
      <ControlledMoney
        allowMultiple
        initialPrices={[
          { value: 1, currency: eur },
          { value: 2, currency: usd },
        ]}
      />
    );
    const labels = container.querySelectorAll('.money-input__currencyLabel');
    expect(labels).toHaveLength(2);
    expect(labels[0]).toHaveTextContent('Euro');
    expect(labels[1]).toHaveTextContent('US Dollar');
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('blocks a form while required and no price rows exist', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledMoney label="Price" required initialPrices={[]} allowMultiple />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    await user.click(screen.getByTitle(defaultMoneyTranslations.addPrice));
    expectButtonDisabled(submitButton());
    await user.type(screen.getByPlaceholderText('0.00'), '1');
    expectButtonEnabled(submitButton());
  });

  it('registers only Money as a single form field', () => {
    render(
      <Form>
        <ControlledMoney label="Price" initialPrices={[{ value: undefined, currency: eur }]} />
        <FormFieldCount />
        <Submit>Save</Submit>
      </Form>
    );
    expect(screen.getByTestId('field-count')).toHaveTextContent('1');
    expectButtonEnabled(submitButton());
  });

  it('keeps Submit disabled for required Money when the amount is empty but a row exists', () => {
    render(
      <Form>
        <ControlledMoney label="Price" required initialPrices={[{ value: undefined, currency: eur }]} />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
  });

  it('clears the focus timer on unmount', () => {
    vi.useFakeTimers();
    const focusSpy = vi.spyOn(HTMLInputElement.prototype, 'focus');
    const { unmount } = render(<ControlledMoney allowMultiple initialPrices={[]} />);
    fireEvent.click(screen.getByTitle(defaultMoneyTranslations.addPrice));
    unmount();
    vi.runAllTimers();
    expect(focusSpy).not.toHaveBeenCalled();
    focusSpy.mockRestore();
    vi.useRealTimers();
  });
});

describe('NumberInput', () => {
  const NumberHarness = ({
    spy,
    min,
    max,
    initial = 5,
    unit,
  }: {
    spy: (n: number) => void;
    min?: number;
    max?: number;
    initial?: number;
    unit?: string;
  }) => {
    const [n, setN] = React.useState(initial);
    return (
      <NumberInput
        label="Qty"
        number={n}
        min={min}
        max={max}
        unit={unit}
        onNumberChange={(num) => {
          setN(num);
          spy(num);
        }}
      />
    );
  };

  it('calls onNumberChange when typing and blurring', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<NumberHarness spy={spy} />);
    const input = screen.getByRole('spinbutton');
    await user.clear(input);
    await user.type(input, '9');
    await user.tab();
    expect(spy).toHaveBeenLastCalledWith(9);
  });

  it('clamps to min and max via arrow buttons', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<NumberHarness spy={spy} min={2} max={4} initial={3} />);
    const minus = container.querySelector('button.minus')!;
    const plus = container.querySelector('button.plus')!;
    await user.click(minus);
    await user.click(minus);
    expect(spy).toHaveBeenLastCalledWith(2);
    await user.click(plus);
    await user.click(plus);
    expect(spy).toHaveBeenLastCalledWith(4);
  });

  it('renders the unit label and number-input class', () => {
    const { container } = render(<NumberHarness spy={() => {}} unit="kg" />);
    expect(screen.getByText('kg')).toBeInTheDocument();
    expect(container.querySelector('.input__base')).toHaveClass('number-input');
  });
});

describe('Time', () => {
  const TimeHarness = ({
    spy,
    initial,
    min,
    max,
  }: {
    spy: (d: Duration) => void;
    initial: Duration;
    min?: Duration;
    max?: Duration;
  }) => {
    const [time, setTime] = React.useState(initial);
    return (
      <Time
        label="At"
        time={time}
        min={min}
        max={max}
        timeChange={(d) => {
          setTime(d);
          spy(d);
        }}
      />
    );
  };

  it('shows twelve-hour clock values and AM/PM', () => {
    render(<TimeHarness spy={() => {}} initial={dayjs.duration({ hours: 14, minutes: 5 })} />);
    const [hours, minutes] = screen.getAllByRole('spinbutton');
    expect(hours).toHaveValue(2);
    expect(minutes).toHaveValue(5);
    expect(screen.getByText('PM')).toBeInTheDocument();
  });

  it('calls timeChange when hours are edited on blur', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<TimeHarness spy={spy} initial={dayjs.duration({ hours: 9, minutes: 0 })} />);
    const hours = screen.getAllByRole('spinbutton')[0];
    await user.clear(hours);
    await user.type(hours, '10');
    await user.tab();
    expect(spy).toHaveBeenCalled();
    const last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.hours()).toBe(10);
  });

  it('increments hours and minutes with arrow buttons', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<TimeHarness spy={spy} initial={dayjs.duration({ hours: 10, minutes: 30 })} />);
    const plusButtons = container.querySelectorAll('button.plus');
    await user.click(plusButtons[0]);
    let last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.hours()).toBe(11);
    await user.click(plusButtons[1]);
    last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.minutes()).toBe(31);
  });

  it('clamps timeChange to min and max durations', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <TimeHarness
        spy={spy}
        initial={dayjs.duration({ hours: 10, minutes: 0 })}
        min={dayjs.duration({ hours: 9, minutes: 0 })}
        max={dayjs.duration({ hours: 11, minutes: 0 })}
      />
    );
    await user.click(container.querySelector('button.minus')!);
    let last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.hours()).toBe(9);
    await user.click(container.querySelectorAll('button.plus')[0]);
    await user.click(container.querySelectorAll('button.plus')[0]);
    last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.hours()).toBe(11);
  });

  it('applies time-input class', () => {
    const { container } = render(<TimeHarness spy={() => {}} initial={dayjs.duration(0)} />);
    expect(container.querySelector('.input__base')).toHaveClass('time-input');
  });
});

describe('TimeSpan', () => {
  const SpanHarness = ({
    spy,
    initial,
    units,
    validUnits,
    unitToString,
  }: {
    spy: (d: Duration) => void;
    initial: Duration;
    units?: TimeSpanUnit;
    validUnits?: TimeSpanUnit;
    unitToString?: (unit: TimeSpanUnit) => string;
  }) => {
    const [timeSpan, setTimeSpan] = React.useState(initial);
    return (
      <TimeSpan
        label="Length"
        timeSpan={timeSpan}
        units={units}
        validUnits={validUnits}
        unitToString={unitToString}
        timeSpanChange={(d) => {
          setTimeSpan(d);
          spy(d);
        }}
      />
    );
  };

  it('uses unitToString for unit labels', () => {
    render(
      <SpanHarness
        spy={() => {}}
        initial={dayjs.duration(5000)}
        units={TimeSpanUnit.Second | TimeSpanUnit.Minute}
        unitToString={(u) => (u === TimeSpanUnit.Second ? 'sec' : 'min')}
      />
    );
    expect(screen.getByText('sec')).toBeInTheDocument();
    expect(screen.getByText('min')).toBeInTheDocument();
  });

  it('picks visible units dynamically from the duration magnitude', () => {
    const { container } = render(<SpanHarness spy={() => {}} initial={dayjs.duration({ minutes: 90 })} />);
    const inputs = container.querySelectorAll('input[data-unit]');
    const units = [...inputs].map((el) => Number(el.getAttribute('data-unit')));
    expect(units).toEqual(
      expect.arrayContaining([TimeSpanUnit.Hour, TimeSpanUnit.Minute, TimeSpanUnit.Second, TimeSpanUnit.Millisecond])
    );
  });

  it('respects validUnits by hiding disallowed units', () => {
    const { container } = render(
      <SpanHarness
        spy={() => {}}
        initial={dayjs.duration({ hours: 2 })}
        validUnits={TimeSpanUnit.Hour | TimeSpanUnit.Minute}
      />
    );
    const units = [...container.querySelectorAll('input[data-unit]')].map((el) => Number(el.getAttribute('data-unit')));
    expect(units).not.toContain(TimeSpanUnit.Millisecond);
    expect(units).toEqual(expect.arrayContaining([TimeSpanUnit.Hour, TimeSpanUnit.Minute]));
  });

  it('calls timeSpanChange when a unit value is committed on blur', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SpanHarness spy={spy} initial={dayjs.duration({ minutes: 5 })} units={TimeSpanUnit.Minute} />
    );
    const minuteInput = container.querySelector(`input[data-unit="${TimeSpanUnit.Minute}"]`) as HTMLInputElement;
    await user.clear(minuteInput);
    await user.type(minuteInput, '7');
    await user.tab();
    const last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(Math.floor(last.asMinutes())).toBe(7);
  });

  it('adjusts duration with plus and minus arrow buttons', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <SpanHarness spy={spy} initial={dayjs.duration({ seconds: 10 })} units={TimeSpanUnit.Second} />
    );
    const plus = container.querySelector(`button.plus[data-unit="${TimeSpanUnit.Second}"]`)!;
    const minus = container.querySelector(`button.minus[data-unit="${TimeSpanUnit.Second}"]`)!;
    await user.click(plus);
    let last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.seconds()).toBe(11);
    await user.click(minus);
    await user.click(minus);
    last = spy.mock.calls[spy.mock.calls.length - 1][0] as Duration;
    expect(last.seconds()).toBe(9);
  });

  it('applies timeSpan-input class', () => {
    const { container } = render(<SpanHarness spy={() => {}} initial={dayjs.duration(0)} />);
    expect(container.querySelector('.input__base')).toHaveClass('timeSpan-input');
  });
});
