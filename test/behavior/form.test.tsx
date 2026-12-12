import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import Form from '../../src/form';
import Text, { type TextHandle, type TextProps } from '../../src/components/text';
import Submit from '../../src/components/submit';
import ExternalValidationComponent from '../../src/components/externalValidationComponent';
import { IBaseValidator } from '../../src/validators';

const submitButton = () => screen.getByRole('button', { name: 'Save' });

const ControlledText = (
  props: Omit<TextProps, 'value' | 'onValueChange'> & {
    initial?: string;
    onChangeSpy?: (value: string, isValid: boolean) => void;
  }
) => {
  const { initial = '', onChangeSpy, ...rest } = props;
  const [value, setValue] = React.useState(initial);
  return (
    <Text
      {...rest}
      value={value}
      onValueChange={(next, isValid) => {
        setValue(next);
        onChangeSpy?.(next, isValid);
      }}
    />
  );
};

describe('Form validation', () => {
  it('disables Submit while a required field is empty and enables it once filled', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledText label="Name" required />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    await user.type(screen.getByRole('textbox'), 'Peter');
    expectButtonEnabled(submitButton());
    await user.clear(screen.getByRole('textbox'));
    expectButtonDisabled(submitButton());
  });

  it('considers every registered field', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledText label="First" required />
        <ControlledText label="Second" required />
        <Submit>Save</Submit>
      </Form>
    );
    const [first, second] = screen.getAllByRole('textbox');
    await user.type(first, 'a');
    expectButtonDisabled(submitButton());
    await user.type(second, 'b');
    expectButtonEnabled(submitButton());
  });

  it('forgets a field when it unmounts', async () => {
    const Toggle = () => {
      const [shown, setShown] = React.useState(true);
      return (
        <Form>
          {shown && <ControlledText label="Name" required />}
          <button type="button" onClick={() => setShown(false)}>
            hide
          </button>
          <Submit>Save</Submit>
        </Form>
      );
    };
    const user = userEvent.setup();
    render(<Toggle />);
    expectButtonDisabled(submitButton());
    await user.click(screen.getByRole('button', { name: 'hide' }));
    expectButtonEnabled(submitButton());
  });

  it('ignores fields with ignoreContext', () => {
    render(
      <Form>
        <ControlledText label="Name" required ignoreContext />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('re-validates when the value prop changes from outside', () => {
    const { rerender } = render(
      <Form>
        <Text label="Name" required value="" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    rerender(
      <Form>
        <Text label="Name" required value="filled" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('re-validates when required changes', () => {
    const { rerender } = render(
      <Form>
        <Text label="Name" value="" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
    rerender(
      <Form>
        <Text label="Name" required value="" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
  });

  it('lets ExternalValidationComponent block the form', () => {
    const { rerender } = render(
      <Form>
        <ExternalValidationComponent isValid={false} validationName="Thing" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    rerender(
      <Form>
        <ExternalValidationComponent isValid validationName="Thing" />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('lets extraComponents block the form', () => {
    const api = { focus: vi.fn(), scrollTo: vi.fn() };
    const extra = (isValid: boolean) => ({
      dropzone: { api, isValid, errors: [], name: 'Photo' },
    });
    const { rerender } = render(
      <Form extraComponents={extra(false)}>
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    rerender(
      <Form extraComponents={extra(true)}>
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('Submit with validateForm={false} ignores validation', () => {
    render(
      <Form>
        <ControlledText label="Name" required />
        <Submit validateForm={false}>Save</Submit>
      </Form>
    );
    expectButtonEnabled(submitButton());
  });

  it('Submit calls onClick and does not submit the form element', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(
      <Form onSubmit={onSubmit}>
        <Submit onClick={onClick}>Save</Submit>
      </Form>
    );
    expect(submitButton()).toHaveAttribute('type', 'submit');
    await user.click(submitButton());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('renders a form element with the expected class and role', () => {
    const { container } = render(
      <Form className="extra">
        <span />
      </Form>
    );
    const form = container.querySelector('form')!;
    expect(form).toHaveClass('input__form', 'validation-form', 'extra');
    expect(form).toHaveAttribute('role', 'form');
    expect(form).toHaveAttribute('novalidate');
  });

  it('renders a different element through component', () => {
    const { container } = render(
      <Form component="div">
        <span />
      </Form>
    );
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('div.input__form')).not.toBeNull();
  });

  it('fires onSubmit for a native submit event', () => {
    const onSubmit = vi.fn();
    const { container } = render(
      <Form onSubmit={onSubmit}>
        <span />
      </Form>
    );
    act(() => {
      container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('Text', () => {
  it('renders label, value and base classes', () => {
    const { container } = render(<Text label="Name" value="Peter" className="m-0" onChange={() => {}} />);
    const base = container.querySelector('.input__base')!;
    expect(base).toHaveClass('text-input', 'validation__success', 'm-0');
    expect(screen.getByRole('textbox')).toHaveValue('Peter');
    expect(screen.getByRole('textbox')).toHaveClass('filled');
    expect(container.querySelector('label')).toHaveTextContent('Name');
  });

  it('shows a required error only after the field is touched by focus', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Name" required />);
    const base = container.querySelector('.input__base')!;
    expect(base).toHaveClass('validation__success');
    await user.click(screen.getByRole('textbox'));
    expect(base).toHaveClass('validation__error');
    expect(container.querySelector('.validation__item')).toHaveTextContent('Required');
  });

  it('touchOn="blur" waits for blur before showing errors', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <ControlledText label="Name" required touchOn="blur" />
        <button type="button">elsewhere</button>
      </>
    );
    const base = container.querySelector('.input__base')!;
    await user.click(screen.getByRole('textbox'));
    expect(base).toHaveClass('validation__success');
    await user.click(screen.getByRole('button', { name: 'elsewhere' }));
    expect(base).toHaveClass('validation__error');
  });

  it('defaultTouched shows errors immediately', () => {
    const { container } = render(<ControlledText label="Name" required defaultTouched />);
    expect(container.querySelector('.input__base')).toHaveClass('validation__error');
  });

  it('calls onValueChange with the value and the validity', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledText label="Email" validators={['email']} onChangeSpy={spy} />);
    await user.type(screen.getByRole('textbox'), 'a@b.co');
    expect(spy).toHaveBeenLastCalledWith('a@b.co', true);
    expect(spy).toHaveBeenCalledWith('a@b', false);
  });

  it('runs built-in validators and shows their messages', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Email" validators={['email']} />);
    await user.type(screen.getByRole('textbox'), 'nope');
    expect(container.querySelector('.input__base')).toHaveClass('validation__error');
    expect(container.querySelector('.validation__item')).toHaveTextContent('Invalid email');
  });

  it('does not run validators on an empty optional field', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Email" validators={['email']} />);
    await user.click(screen.getByRole('textbox'));
    expect(container.querySelector('.input__base')).toHaveClass('validation__success');
  });

  it('runs custom validators with addError', async () => {
    const noBob: IBaseValidator = {
      Validate: (value, _required, addError) => {
        if (value === 'bob') {
          addError('No Bobs');
          return false;
        }
        return true;
      },
    };
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Name" customValidators={[noBob]} />);
    await user.type(screen.getByRole('textbox'), 'bob');
    expect(container.querySelector('.validation__item')).toHaveTextContent('No Bobs');
  });

  it('shows errors passed through the errors prop once touched', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Name" errors={['Server says no']} />);
    await user.click(screen.getByRole('textbox'));
    expect(container.querySelector('.input__base')).toHaveClass('validation__error');
    expect(container.querySelector('.validation__item')).toHaveTextContent('Server says no');
  });

  it('uses translations for the required message', async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Name" required translations={{ required: 'Povinné' }} />);
    await user.click(screen.getByRole('textbox'));
    expect(container.querySelector('.validation__item')).toHaveTextContent('Povinné');
  });

  it('respects onTheFlightValidate by rejecting keystrokes', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledText label="Digits" onTheFlightValidate={(v) => /^\d*$/.test(v)} onChangeSpy={spy} />);
    await user.type(screen.getByRole('textbox'), '1a2');
    expect(screen.getByRole('textbox')).toHaveValue('12');
  });

  it('passes disabled, readOnly, placeholder, maxLength and id to the input', () => {
    const { container } = render(
      <Text id="name" label="Name" value="" disabled readOnly placeholder="Type" maxLength={5} onChange={() => {}} />
    );
    const input = screen.getByRole('textbox');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveAttribute('placeholder', 'Type');
    expect(input).toHaveAttribute('maxlength', '5');
    expect(input).toHaveAttribute('id', 'name');
    expect(container.querySelector('.input__base')).toHaveClass('text-input--readOnly', 'text-input--hasPlaceholder');
  });

  it('renders before, after and children slots', () => {
    render(
      <Text label="Name" value="" onChange={() => {}} before={<span>before</span>} after={<span>after</span>}>
        <span>child</span>
      </Text>
    );
    expect(screen.getByText('before')).toBeInTheDocument();
    expect(screen.getByText('after')).toBeInTheDocument();
    expect(screen.getByText('child')).toBeInTheDocument();
  });

  it('wraps itself in an InputGroup with a title', () => {
    const { container } = render(<Text title="Group" value="" onChange={() => {}} inputGroupClassName="ig" />);
    expect(container.querySelector('.ig')).not.toBeNull();
    expect(screen.getByText('Group')).toBeInTheDocument();
  });

  it('clear button empties the field through onValueChange', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<ControlledText label="Name" initial="abc" showClearButton onChangeSpy={spy} />);
    await user.click(container.querySelector('.text-input__clearButton')!);
    expect(spy).toHaveBeenLastCalledWith('', true);
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('number mode reports numbers through onNumberChange', async () => {
    const NumberHarness = ({ spy }: { spy: (n: number | undefined) => void }) => {
      const [n, setN] = React.useState<number | undefined>(5);
      return (
        <Text
          label="Count"
          type="number"
          number={n}
          onNumberChange={(num) => {
            setN(num);
            spy(num);
          }}
        />
      );
    };
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<NumberHarness spy={spy} />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveValue(5);
    await user.clear(input);
    expect(spy).toHaveBeenLastCalledWith(undefined);
    await user.type(input, '42');
    expect(spy).toHaveBeenLastCalledWith(42);
  });

  it('number mode follows number prop changes', () => {
    const { rerender } = render(<Text type="number" number={1} onNumberChange={() => {}} />);
    expect(screen.getByRole('spinbutton')).toHaveValue(1);
    rerender(<Text type="number" number={7} onNumberChange={() => {}} />);
    expect(screen.getByRole('spinbutton')).toHaveValue(7);
  });

  it('exposes focus and the input through a ref', () => {
    const ref = React.createRef<TextHandle>();
    render(<Text ref={ref} label="Name" value="" onChange={() => {}} />);
    act(() => ref.current!.focus());
    expect(screen.getByRole('textbox')).toHaveFocus();
    expect(ref.current!.input).toBe(screen.getByRole('textbox'));
  });

  it('still passes the native change event to onChange', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Text label="Name" onChange={onChange} />);
    await user.type(screen.getByRole('textbox'), 'a');
    expect(onChange.mock.calls[0][0].target.value).toBe('a');
  });
});
