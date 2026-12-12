import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import Form from '../../src/form';
import Submit from '../../src/components/submit';
import { TextArea } from '../../src/components/textArea';

const submitButton = () => screen.getByRole('button', { name: 'Save' });

const ControlledTextArea = (
  props: Omit<React.ComponentProps<typeof TextArea>, 'value' | 'onChange' | 'onValueChange'> & {
    initial?: string;
    onChangeSpy?: (value: string, isValid: boolean) => void;
  }
) => {
  const { initial = '', onChangeSpy, ...rest } = props;
  const [value, setValue] = React.useState(initial);
  return (
    <TextArea
      {...rest}
      value={value}
      onValueChange={(next, isValid) => {
        setValue(next);
        onChangeSpy?.(next, isValid);
      }}
    />
  );
};

describe('TextArea', () => {
  it('calls onValueChange with the value and validity', async () => {
    const spy = vi.fn();
    const user = userEvent.setup();
    render(<ControlledTextArea label="Note" onChangeSpy={spy} />);
    await user.type(screen.getByRole('textbox'), 'hi');
    expect(spy).toHaveBeenLastCalledWith('hi', true);
  });

  it('blocks a form while required and empty', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledTextArea label="Note" required />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(submitButton());
    await user.type(screen.getByRole('textbox'), 'x');
    expectButtonEnabled(submitButton());
  });

  it('passes maxLength and applies textArea-input classes', () => {
    const { container } = render(
      <TextArea
        label="Note"
        value=""
        placeholder="Type here"
        maxLength={120}
        minRows={3}
        maxRows={8}
        className="extra"
        onChange={() => {}}
      />
    );
    const textarea = container.querySelector('textarea')!;
    expect(textarea).toHaveAttribute('maxlength', '120');
    expect(container.querySelector('.input__base')).toHaveClass(
      'textArea-input',
      'textArea-input--withPlaceholder',
      'extra'
    );
  });
});
