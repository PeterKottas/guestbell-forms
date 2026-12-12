import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import Form from '../../src/form';
import Submit from '../../src/components/submit';
import Select, { SelectValue } from '../../src/components/select';
import Checkbox from '../../src/components/checkbox';
import Button from '../../src/components/button';

const values: SelectValue[] = [
  { value: 'a', label: 'Apple' },
  { value: 'b', label: 'Banana' },
  { value: 3, label: 'Three' },
];

describe('Select', () => {
  it('renders options with an empty placeholder option by default', () => {
    const { container } = render(<Select label="Fruit" values={values} value="" onChange={() => {}} />);
    const options = container.querySelectorAll('option');
    expect(options).toHaveLength(4);
    expect(options[0]).toHaveValue('');
    expect(options[1]).toHaveTextContent('Apple');
    expect(container.querySelector('.input__base')).toHaveClass('select-input');
  });

  it('calls onValueChange with the value and validity, and onChange with the event', async () => {
    const spy = vi.fn();
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Select
        label="Fruit"
        values={values}
        value=""
        onChange={(e) => onChange(e.target.value)}
        onValueChange={(v, isValid) => spy(v, isValid)}
      />
    );
    await user.selectOptions(screen.getByRole('combobox'), 'b');
    expect(spy).toHaveBeenCalledWith('b', true);
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('a controlled select always shows the value prop', async () => {
    const user = userEvent.setup();
    render(<Select label="Fruit" values={values} value="" onChange={() => {}} />);
    await user.selectOptions(screen.getByRole('combobox'), 'a');
    expect(screen.getByRole('combobox')).toHaveValue('');
  });

  it('an uncontrolled select keeps the picked value', async () => {
    const user = userEvent.setup();
    render(<Select label="Fruit" values={values} />);
    await user.selectOptions(screen.getByRole('combobox'), 'a');
    expect(screen.getByRole('combobox')).toHaveValue('a');
  });

  it('follows the value prop', () => {
    const { rerender } = render(<Select label="Fruit" values={values} value="a" onChange={() => {}} />);
    expect(screen.getByRole('combobox')).toHaveValue('a');
    rerender(<Select label="Fruit" values={values} value="b" onChange={() => {}} />);
    expect(screen.getByRole('combobox')).toHaveValue('b');
  });

  it('blocks a form while required and empty', async () => {
    const Harness = () => {
      const [v, setV] = React.useState('');
      return (
        <Form>
          <Select label="Fruit" required values={values} value={v} onChange={(e) => setV(e.target.value)} />
          <Submit>Save</Submit>
        </Form>
      );
    };
    const user = userEvent.setup();
    render(<Harness />);
    expectButtonDisabled(screen.getByRole('button', { name: 'Save' }));
    await user.selectOptions(screen.getByRole('combobox'), 'a');
    expectButtonEnabled(screen.getByRole('button', { name: 'Save' }));
  });

  it('readOnly single select shows the label as text', () => {
    const { container } = render(<Select label="Fruit" values={values} value="b" readOnly onChange={() => {}} />);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(container.querySelector('span.select-input__select')).toHaveTextContent('Banana');
  });

  it('multiple mode adds and removes selected values', async () => {
    const Harness = ({ spy }: { spy: (v: SelectValue[]) => void }) => {
      const [selected, setSelected] = React.useState<SelectValue[]>([values[0]]);
      return (
        <Select
          label="Fruit"
          multiple
          values={values}
          selectedValues={selected}
          onSelectedValuesChange={(v) => {
            setSelected(v);
            spy(v);
          }}
        />
      );
    };
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<Harness spy={spy} />);
    expect(container.querySelectorAll('.select-input__selectedValue')).toHaveLength(1);
    expect(container.querySelectorAll('option:not([value=""])')).toHaveLength(2);

    await user.selectOptions(screen.getByRole('combobox'), '3');
    expect(spy).toHaveBeenLastCalledWith([values[0], values[2]]);
    expect(container.querySelectorAll('.select-input__selectedValue')).toHaveLength(2);

    await user.click(container.querySelector('.select-input__selectedValue button')!);
    expect(spy).toHaveBeenLastCalledWith([values[2]]);
  });

  it('renders a placeholder until a value is picked', () => {
    const { container, rerender } = render(<Select values={values} value="" placeholder="Pick" onChange={() => {}} />);
    expect(container.querySelector('.select-input__placeholder')).toHaveTextContent('Pick');
    rerender(<Select values={values} value="a" placeholder="Pick" onChange={() => {}} />);
    expect(container.querySelector('.select-input__placeholder')).toBeNull();
  });
});

describe('Checkbox', () => {
  it('reflects checked and reports clicks through onChecked', async () => {
    const spy = vi.fn();
    const Harness = () => {
      const [checked, setChecked] = React.useState(false);
      return (
        <Checkbox
          label="Agree"
          checked={checked}
          onChecked={(e) => {
            setChecked(e.target.checked);
            spy(e.target.checked);
          }}
        />
      );
    };
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const box = screen.getByRole('checkbox');
    expect(box).not.toBeChecked();
    expect(container.querySelector('.input__base')).toHaveClass('checkbox-input', 'checkbox-input--with-label');
    await user.click(screen.getByText('Agree'));
    expect(spy).toHaveBeenLastCalledWith(true);
    expect(box).toBeChecked();
  });

  it('a required checkbox blocks the form until checked', async () => {
    const Harness = () => {
      const [checked, setChecked] = React.useState(false);
      return (
        <Form>
          <Checkbox label="Agree" required checked={checked} onChecked={(e) => setChecked(e.target.checked)} />
          <Submit>Save</Submit>
        </Form>
      );
    };
    const user = userEvent.setup();
    render(<Harness />);
    expectButtonDisabled(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('checkbox'));
    expectButtonEnabled(screen.getByRole('button', { name: 'Save' }));
  });

  it('follows the checked prop', () => {
    const { rerender } = render(<Checkbox label="A" checked={false} />);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    rerender(<Checkbox label="A" checked />);
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('does not report clicks while disabled', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="A" checked={false} disabled onChecked={spy} />);
    await user.click(screen.getByRole('checkbox'));
    expect(spy).not.toHaveBeenCalled();
    expect(container.querySelector('.input__base')).toHaveClass('checkbox-input--disabled');
  });

  it('onClick can stop a click from reaching a clickable parent, and the box still toggles', async () => {
    const rowClick = vi.fn();
    const onChecked = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={rowClick}>
        <Checkbox checked={false} onChecked={onChecked} onClick={(e) => e.stopPropagation()} />
      </div>
    );
    await user.click(screen.getByRole('checkbox'));
    expect(onChecked).toHaveBeenCalledTimes(1);
    expect(rowClick).not.toHaveBeenCalled();
  });
});

describe('Button', () => {
  it('keeps props a wrapper spreads into it off the DOM, but passes aria and data attributes', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const wrapperProps = { menuChildren: 'x', menuProps: {}, 'aria-label': 'More', 'data-testid': 'more' };
    render(<Button {...wrapperProps}>Go</Button>);
    const btn = screen.getByTestId('more');
    expect(btn).toHaveAttribute('aria-label', 'More');
    expect(btn).not.toHaveAttribute('menuchildren');
    expect(btn).not.toHaveAttribute('menuprops');
    expect(errors).not.toHaveBeenCalled();
  });

  it('renders the variant classes', () => {
    render(
      <Button type="primary" small outlined circular noShadow blank hero className="x">
        Go
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Go' });
    expect(btn).toHaveClass(
      'guestbell-btn',
      'guestbell-btn-primary',
      'guestbell-btn--small',
      'guestbell-btn--outlined',
      'guestbell-btn--circular',
      'guestbell-btn--no-shadow',
      'guestbell-btn--blank',
      'guestbell-btn--hero',
      'x'
    );
    expect(btn).toHaveAttribute('type', 'button');
  });

  it('calls onClick and ignores a second click within disableAfterClickMs', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Go</Button>);
    await user.dblClick(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('allows rapid clicks with disableAfterClickMs={0}', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button onClick={onClick} disableAfterClickMs={0}>
        Go
      </Button>
    );
    await user.dblClick(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('does not call onClick while disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button onClick={onClick} disabled>
        Go
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Go' });
    expectButtonDisabled(btn);
    expect(btn).toHaveAttribute('tabindex', '-1');
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('passes buttonProps to the button element', () => {
    render(
      <Button buttonProps={{ type: 'submit', 'aria-label': 'Send it' }} id="b1">
        Go
      </Button>
    );
    const btn = screen.getByRole('button', { name: 'Send it' });
    expect(btn).toHaveAttribute('type', 'submit');
    expect(btn).toHaveAttribute('id', 'b1');
  });
});
