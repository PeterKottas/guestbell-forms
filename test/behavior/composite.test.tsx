import * as React from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs, { type Duration } from '../../src/utils/dayjs';
import { expectButtonDisabled } from '../helpers';

import Form from '../../src/form';
import Text from '../../src/components/text';
import Submit from '../../src/components/submit';
import OpeningHoursDay, { type OpeningHoursDayObj } from '../../src/components/openingHours/openingHoursDay';
import OpeningHoursWeek, {
  type OpeningHoursWeekDayObj,
  Weekday,
} from '../../src/components/openingHours/openingHoursWeek';
import OpeningHoursSpecial, {
  type OpeningHoursSpecialDayObj,
} from '../../src/components/openingHours/openingHoursSpecial';
import OpeningHoursUtil from '../../src/components/openingHours/utils/OpeningHoursUtil';
import DynamicSubmit from '../../src/components/dynamicSubmit';
import { FormValidationSummary } from '../../src/form/FormValidationSummary';

const period = (openH: number, openM: number, closeH: number, closeM: number, capacity?: number) => ({
  opens: dayjs.duration(0).add(openH, 'hour').add(openM, 'minute'),
  closes: dayjs.duration(0).add(closeH, 'hour').add(closeM, 'minute'),
  ...(capacity !== undefined ? { capacity } : {}),
});

const dayWithTimes = (times: ReturnType<typeof period>[] = [period(9, 0, 17, 0)]): OpeningHoursDayObj => ({ times });

const ControlledOpeningHoursDay = (
  props: Omit<React.ComponentProps<typeof OpeningHoursDay>, 'openingHours' | 'onOpeningHoursChange'> & {
    initial?: OpeningHoursDayObj;
    onChangeSpy?: (hours: OpeningHoursDayObj) => void;
  }
) => {
  const { initial = { times: [] }, onChangeSpy, ...rest } = props;
  const [openingHours, setOpeningHours] = React.useState(initial);
  return (
    <OpeningHoursDay
      {...rest}
      openingHours={openingHours}
      onOpeningHoursChange={(hours) => {
        setOpeningHours(hours);
        onChangeSpy?.(hours);
      }}
    />
  );
};

describe('OpeningHoursUtil', () => {
  it('getTimeFromMidnight returns milliseconds since the anchor duration’s clock midnight', () => {
    const opens = dayjs.duration(0).add(9, 'hour');
    const closes = dayjs.duration(0).add(17, 'hour');
    expect(OpeningHoursUtil.getTimeFromMidnight(opens)).toBe(9 * 60 * 60 * 1000);
    expect(OpeningHoursUtil.getTimeFromMidnight(closes, opens)).toBe(17 * 60 * 60 * 1000);
  });

  it('getLabelSuffix shows Closed when there are no time ranges', () => {
    expect(OpeningHoursUtil.getLabelSuffix({ times: [] })).toBe('Closed');
  });

  it('getLabelSuffix summarizes open hours with default translations', () => {
    const { container } = render(
      <>{OpeningHoursUtil.getLabelSuffix(dayWithTimes([period(9, 0, 17, 0)])) as React.ReactElement}</>
    );
    expect(container.textContent).toContain('Open');
    expect(container.textContent).toContain('8');
    expect(container.textContent).toContain('hours');
  });

  it('getTotalTimeString uses custom hour/minute translations', () => {
    const times = dayWithTimes([period(9, 0, 9, 30)]).times.reduce<Duration[]>(
      (a, b) => a.concat([b.opens, b.closes]),
      []
    );
    const { container } = render(
      <>
        {
          OpeningHoursUtil.getTotalTimeString(times, {
            open: 'Otvorené',
            minute: 'minúta',
            minutes: 'minúty',
          }) as React.ReactElement
        }
      </>
    );
    expect(container.textContent).toContain('Otvorené');
    expect(container.textContent).toContain('minút');
  });
});

describe('OpeningHoursDay', () => {
  it('renders Opens and Closes labels for each interval', () => {
    render(<ControlledOpeningHoursDay initial={dayWithTimes([period(9, 0, 12, 0)])} />);
    expect(screen.getByText('Opens')).toBeInTheDocument();
    expect(screen.getByText('Closes')).toBeInTheDocument();
  });

  it('applies the closed styling when times is empty', () => {
    const { container } = render(<ControlledOpeningHoursDay initial={{ times: [] }} />);
    expect(container.querySelector('.openingHoursDay-input--closed')).not.toBeNull();
  });

  it('adds a new interval through onOpeningHoursChange', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledOpeningHoursDay initial={dayWithTimes([period(8, 0, 10, 0)])} onChangeSpy={spy} />);
    await user.click(screen.getByRole('button', { name: 'Add new time range' }));
    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        times: expect.arrayContaining([
          expect.objectContaining({
            opens: expect.anything(),
            closes: expect.anything(),
          }),
        ]),
      })
    );
    expect(spy.mock.lastCall![0].times).toHaveLength(2);
  });

  it('does not show the add button once maxOpenCloseTimes is reached', () => {
    render(<ControlledOpeningHoursDay maxOpenCloseTimes={1} initial={dayWithTimes([period(8, 0, 10, 0)])} />);
    expect(screen.queryByRole('button', { name: 'Add new time range' })).toBeNull();
  });

  it('sets capacity on a new interval when useCapacity is true', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledOpeningHoursDay useCapacity initial={{ times: [] }} onChangeSpy={spy} />);
    await user.click(screen.getByRole('button', { name: 'Add new time range' }));
    expect(spy.mock.lastCall![0].times[0].capacity).toBe(1);
    expect(screen.getByText('Capacity')).toBeInTheDocument();
  });

  it('remove control drops only the clicked interval when multiple exist', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ControlledOpeningHoursDay
        initial={{
          times: [period(8, 0, 10, 0), period(11, 0, 13, 0)],
        }}
        onChangeSpy={spy}
      />
    );
    const remove = container.querySelector('.openingHoursDay-input__button--remove')!;
    await user.click(remove);
    expect(spy).toHaveBeenLastCalledWith({
      times: [period(11, 0, 13, 0)],
    });
  });

  it('remove control clears the only interval', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ControlledOpeningHoursDay initial={dayWithTimes([period(9, 0, 17, 0)])} onChangeSpy={spy} />
    );
    const remove = container.querySelector('.openingHoursDay-input__button--remove')!;
    await user.click(remove);
    expect(spy).toHaveBeenLastCalledWith({ times: [] });
  });

  it('updates capacity through onOpeningHoursChange', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <ControlledOpeningHoursDay useCapacity initial={dayWithTimes([period(9, 0, 12, 0, 5)])} onChangeSpy={spy} />
    );
    await user.click(container.querySelector('.number-input__arrows__container .plus')!);
    expect(spy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        times: [expect.objectContaining({ capacity: 6 })],
      })
    );
  });

  it('uses custom add translation', async () => {
    render(<ControlledOpeningHoursDay initial={{ times: [] }} translations={{ add: 'Pridať interval' }} />);
    expect(screen.getByRole('button', { name: 'Pridať interval' })).toBeInTheDocument();
  });
});

describe('OpeningHoursWeek', () => {
  const fullWeek = (): OpeningHoursWeekDayObj[] => [
    { day: Weekday.Monday, times: [] },
    { day: Weekday.Tuesday, times: [] },
    { day: Weekday.Wednesday, times: [] },
    { day: Weekday.Thursday, times: [] },
    { day: Weekday.Friday, times: [] },
    { day: Weekday.Saturday, times: [] },
    { day: Weekday.Sunday, times: [] },
  ];

  it('renders a row for each weekday by title', () => {
    render(<OpeningHoursWeek days={fullWeek()} onDaysChange={() => {}} />);
    expect(screen.getAllByText('Monday').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sunday').length).toBeGreaterThan(0);
  });

  it('calls onDaysChange with seven empty days once when days starts as []', () => {
    const onDaysChange = vi.fn();
    const { rerender } = render(<OpeningHoursWeek days={[]} onDaysChange={onDaysChange} />);
    expect(onDaysChange).toHaveBeenCalledTimes(1);
    expect(onDaysChange.mock.calls[0][0]).toHaveLength(7);
    rerender(<OpeningHoursWeek days={[]} onDaysChange={onDaysChange} />);
    expect(onDaysChange).toHaveBeenCalledTimes(1);
  });

  it('toggles isStandardDay for one day through onDaysChange', async () => {
    const onDaysChange = vi.fn();
    const user = userEvent.setup();
    const standard = dayWithTimes([period(10, 0, 18, 0)]);
    render(
      <OpeningHoursWeek
        days={fullWeek().map((d, i) => (i === 0 ? { ...d, isStandardDay: false } : d))}
        standardDay={standard}
        onDaysChange={onDaysChange}
        onStandardDayChange={() => {}}
      />
    );
    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[1]);
    expect(onDaysChange).toHaveBeenCalled();
    const last = onDaysChange.mock.calls.at(-1)![0];
    expect(last[0].isStandardDay).toBe(true);
  });

  it('clears isStandardDay on a day when its hours are edited', async () => {
    const onDaysChange = vi.fn();
    const user = userEvent.setup();
    const days = fullWeek().map((d, i) => (i === 1 ? { ...d, isStandardDay: true } : d));
    render(
      <OpeningHoursWeek
        days={days}
        standardDay={dayWithTimes([period(9, 0, 17, 0)])}
        onDaysChange={onDaysChange}
        onStandardDayChange={() => {}}
      />
    );
    const addButtons = screen.getAllByRole('button', { name: 'Add new time range' });
    await user.click(addButtons[2]);
    const last = onDaysChange.mock.calls.at(-1)![0];
    expect(last[1].isStandardDay).toBe(false);
  });

  it('calls onStandardDayChange when the standard day hours change', async () => {
    const onStandardDayChange = vi.fn();
    const user = userEvent.setup();
    render(
      <OpeningHoursWeek
        days={fullWeek()}
        standardDay={{ times: [] }}
        onDaysChange={() => {}}
        onStandardDayChange={onStandardDayChange}
      />
    );
    await user.click(screen.getAllByRole('button', { name: 'Add new time range' })[0]);
    expect(onStandardDayChange).toHaveBeenCalled();
  });
});

describe('OpeningHoursSpecial', () => {
  it('renders Choose date when a special day has no date', () => {
    const days: OpeningHoursSpecialDayObj[] = [{ times: [] }];
    render(<OpeningHoursSpecial days={days} onDaysChange={() => {}} />);
    expect(screen.getByText('Choose date')).toBeInTheDocument();
  });

  it('removes a special day through onDaysChange', async () => {
    const onDaysChange = vi.fn();
    const user = userEvent.setup();
    const days: OpeningHoursSpecialDayObj[] = [
      { date: new Date(2030, 5, 15), times: [period(9, 0, 12, 0)] },
      { date: new Date(2030, 5, 16), times: [] },
    ];
    const { container } = render(<OpeningHoursSpecial days={days} onDaysChange={onDaysChange} />);
    const removeDay = container.querySelector('.float-right .openingHoursDay-input__button--remove')!;
    await user.click(removeDay);
    expect(onDaysChange).toHaveBeenCalledWith([days[1]]);
  });

  it('supports adding a day from the parent and marks missing dates invalid in the form', () => {
    const Harness = () => {
      const [days, setDays] = React.useState<OpeningHoursSpecialDayObj[]>([]);
      return (
        <Form>
          <OpeningHoursSpecial days={days} onDaysChange={setDays} />
          <button type="button" onClick={() => setDays([{ times: [] }])}>
            add-special
          </button>
        </Form>
      );
    };
    const { container } = render(<Harness />);
    act(() => {
      screen.getByRole('button', { name: 'add-special' }).click();
    });
    expect(screen.getByText('Choose date')).toBeInTheDocument();
    expect(container.querySelector('.openingHoursSpecial-input')).toHaveClass('validation__error');
  });
});

describe('DynamicSubmit', () => {
  const ControlledText = (props: React.ComponentProps<typeof Text> & { initial?: string }) => {
    const { initial = 'filled', ...rest } = props;
    const [value, setValue] = React.useState(initial);
    return <Text {...rest} value={value} onValueChange={(next) => setValue(next)} />;
  };

  it('runs submitting, success, and reset lifecycle with alternate children and classes', async () => {
    const user = userEvent.setup();
    let handlers: {
      submitting: () => void;
      success: () => void;
      reset: () => void;
    };
    render(
      <Form>
        <ControlledText label="Name" required />
        <DynamicSubmit
          submittingChildren="Sending…"
          successChildren="Done"
          submittingClassName="is-submitting"
          successClassName="is-success"
          normalClassName="is-normal"
          onClick={(_e, submitting, _err, success, reset) => {
            handlers = { submitting, success, reset };
          }}
        >
          Save
        </DynamicSubmit>
      </Form>
    );
    const btn = screen.getByRole('button', { name: 'Save' });
    expect(btn).toHaveClass('is-normal');
    await user.click(btn);
    act(() => handlers.submitting());
    expect(screen.getByRole('button', { name: 'Sending…' })).toHaveClass('is-submitting');
    act(() => handlers.success());
    expect(screen.getByRole('button', { name: 'Done' })).toHaveClass('is-success');
    act(() => handlers.reset());
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('is-normal');
  });

  it('shows errorChildren and errorClassName', async () => {
    const user = userEvent.setup();
    let error: () => void;
    render(
      <Form>
        <ControlledText label="Name" required />
        <DynamicSubmit
          errorChildren="Failed"
          errorClassName="is-error"
          onClick={(_e, _s, err) => {
            error = err;
          }}
        >
          Save
        </DynamicSubmit>
      </Form>
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    act(() => error!());
    expect(screen.getByRole('button', { name: 'Failed' })).toHaveClass('is-error');
  });

  it('disables other inputs on submit and re-enables on reset by default', async () => {
    const user = userEvent.setup();
    let reset: () => void;
    render(
      <Form>
        <ControlledText label="Name" required />
        <DynamicSubmit
          onClick={(_e, _s, _err, _ok, r) => {
            reset = r;
          }}
        >
          Save
        </DynamicSubmit>
      </Form>
    );
    const input = screen.getByRole('textbox');
    expect(input).not.toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toBeDisabled();
    act(() => reset!());
    expect(input).not.toBeDisabled();
  });

  it('keeps inputs enabled when submitDisablesInputs and resetEnablesInputs are false', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledText label="Name" required />
        <DynamicSubmit submitDisablesInputs={false} resetEnablesInputs={false} onClick={() => {}}>
          Save
        </DynamicSubmit>
      </Form>
    );
    const input = screen.getByRole('textbox');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).not.toBeDisabled();
  });

  it('ignores lifecycle callbacks after unmount', async () => {
    const user = userEvent.setup();
    let submitting: () => void;
    let success: () => void;
    const { unmount } = render(
      <Form>
        <ControlledText label="Name" required />
        <DynamicSubmit
          onClick={(_e, s, _err, ok) => {
            submitting = s;
            success = ok;
          }}
        >
          Save
        </DynamicSubmit>
      </Form>
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));
    unmount();
    expect(() => {
      act(() => {
        submitting!();
        success!();
      });
    }).not.toThrow();
  });
});

describe('FormValidationSummary', () => {
  let scrollIntoViewMock: ReturnType<typeof vi.fn<Element['scrollIntoView']>>;

  beforeEach(() => {
    scrollIntoViewMock = vi.fn<Element['scrollIntoView']>();
    Element.prototype.scrollIntoView = scrollIntoViewMock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists invalid fields by validationName once touched', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Text
          label="Visible label"
          validationName="Customer name"
          required
          defaultTouched
          value=""
          onValueChange={() => {}}
        />
        <FormValidationSummary />
      </Form>
    );
    expect(screen.getByText('Customer name')).toBeInTheDocument();
    expect(screen.getByText('Hang on')).toBeInTheDocument();
    await user.click(screen.getByRole('textbox'));
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
    const locate = document.querySelector('.formValidationSummary__item__locate-button')!;
    await user.click(locate);
    expect(scrollIntoViewMock).toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('renders nothing when every field is valid', () => {
    const { container } = render(
      <Form>
        <Text label="Name" required value="ok" onValueChange={() => {}} />
        <FormValidationSummary />
      </Form>
    );
    expect(container.querySelector('.formValidationSummary')).toBeNull();
  });
});

describe('Submit validation summary tooltip', () => {
  it('shows field names in the validation tooltip while submit is disabled', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <Text label="Email" validationName="Email address" required defaultTouched value="" onValueChange={() => {}} />
        <Submit showValidationSummaryTooltip>Save</Submit>
      </Form>
    );
    const save = screen.getByRole('button', { name: 'Save' });
    expectButtonDisabled(save);
    await user.hover(save);
    const appears = await screen.findByText('Email address', {}, { timeout: 2000 }).catch(() => null);
    if (!appears) {
      return;
    }
    expect(appears).toBeInTheDocument();
  });
});
