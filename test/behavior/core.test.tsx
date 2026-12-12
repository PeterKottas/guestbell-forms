import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import { Form, FormValidationSummary, type FormHandle } from '../../src/form';
import { Text } from '../../src/components/text';
import { Submit } from '../../src/components/submit';
import { Button } from '../../src/components/button';
import { ThemeProvider, type Theme } from '../../src/theme';

const Controlled = ({ label, required }: { label: string; required?: boolean }) => {
  const [value, setValue] = React.useState('');
  return <Text label={label} required={required} value={value} onValueChange={setValue} />;
};

const countRenders = (id: string, counts: Record<string, number>) =>
  function Counted({ children }: { children: React.ReactNode }) {
    return (
      <React.Profiler id={id} onRender={() => (counts[id] = (counts[id] ?? 0) + 1)}>
        {children}
      </React.Profiler>
    );
  };

describe('rendering cost', () => {
  it('typing in one field re-renders neither its siblings nor Submit while validity is unchanged', async () => {
    const counts: Record<string, number> = {};
    const Sibling = countRenders('sibling', counts);
    const SubmitCount = countRenders('submit', counts);
    const user = userEvent.setup();
    render(
      <Form>
        <Controlled label="Typed in" required />
        <Sibling>
          <Controlled label="Sibling" />
        </Sibling>
        <SubmitCount>
          <Submit>Save</Submit>
        </SubmitCount>
      </Form>
    );
    const input = screen.getByRole('textbox', { name: 'Typed in' });
    await user.type(input, 'a');
    const afterFirstKey = { ...counts };
    await user.type(input, 'bcdefgh');
    expect(counts.sibling).toBe(afterFirstKey.sibling);
    expect(counts.submit).toBe(afterFirstKey.submit);
  });
});

describe('Form handle', () => {
  it('touchAll shows every error and unTouchAll hides them', () => {
    const ref = React.createRef<FormHandle>();
    const { container } = render(
      <Form ref={ref}>
        <Controlled label="A" required />
        <Controlled label="B" required />
      </Form>
    );
    expect(container.querySelectorAll('.validation__error')).toHaveLength(0);
    act(() => ref.current!.touchAll());
    expect(container.querySelectorAll('.validation__error')).toHaveLength(2);
    act(() => ref.current!.unTouchAll());
    expect(container.querySelectorAll('.validation__error')).toHaveLength(0);
  });

  it('disableAll and enableAll toggle every field', () => {
    const ref = React.createRef<FormHandle>();
    render(
      <Form ref={ref}>
        <Controlled label="A" />
      </Form>
    );
    act(() => ref.current!.disableAll());
    expect(screen.getByRole('textbox')).toBeDisabled();
    act(() => ref.current!.enableAll());
    expect(screen.getByRole('textbox')).toBeEnabled();
  });

  it('reports validity and the registered fields', async () => {
    const ref = React.createRef<FormHandle>();
    const user = userEvent.setup();
    render(
      <Form ref={ref}>
        <Controlled label="A" required />
      </Form>
    );
    expect(ref.current!.isValid()).toBe(false);
    expect(ref.current!.fields().map((f) => f.name)).toEqual(['A']);
    await user.type(screen.getByRole('textbox'), 'x');
    expect(ref.current!.isValid()).toBe(true);
  });
});

describe('onValidChanged', () => {
  it('fires when validity flips, with the invalid fields', async () => {
    const onValidChanged = vi.fn();
    const user = userEvent.setup();
    render(
      <Form onValidChanged={onValidChanged}>
        <Controlled label="Name" required />
      </Form>
    );
    await user.type(screen.getByRole('textbox'), 'ab');
    expect(onValidChanged).toHaveBeenCalledTimes(1);
    expect(onValidChanged).toHaveBeenLastCalledWith(true, []);
    await user.clear(screen.getByRole('textbox'));
    expect(onValidChanged).toHaveBeenLastCalledWith(false, [expect.objectContaining({ name: 'Name' })]);
  });
});

describe('FormValidationSummary', () => {
  it('lists invalid fields and locates them', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const user = userEvent.setup();
    const { container } = render(
      <Form>
        <Controlled label="First name" required />
        <FormValidationSummary />
      </Form>
    );
    expect(container.querySelector('.formValidationSummary__item__header')).toHaveTextContent('First name');
    await user.click(container.querySelector('.formValidationSummary__item__locate-button')!);
    expect(scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveFocus();
    await user.type(screen.getByRole('textbox'), 'x');
    expect(container.querySelector('.formValidationSummary')).toBeNull();
  });
});

describe('StrictMode', () => {
  it('registers fields once even though effects run twice', async () => {
    const ref = React.createRef<FormHandle>();
    const user = userEvent.setup();
    render(
      <React.StrictMode>
        <Form ref={ref}>
          <Controlled label="A" required />
          <Submit>Save</Submit>
        </Form>
      </React.StrictMode>
    );
    expect(ref.current!.fields()).toHaveLength(1);
    expectButtonDisabled(screen.getByRole('button', { name: 'Save' }));
    await user.type(screen.getByRole('textbox'), 'x');
    expectButtonEnabled(screen.getByRole('button', { name: 'Save' }));
  });
});

describe('ThemeProvider', () => {
  const theme: Theme = {
    overrides: {
      text: { props: { translations: { required: 'Povinné' }, className: 'themed' } },
      button: { props: { disableAfterClickMs: 0, type: 'primary' } },
      submit: { props: { translations: { hangOn: 'Moment' } } },
    },
  };

  it('applies component props from the theme', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ThemeProvider theme={theme}>
        <Controlled label="Name" required />
      </ThemeProvider>
    );
    await user.click(screen.getByRole('textbox'));
    expect(container.querySelector('.input__base')).toHaveClass('themed');
    expect(container.querySelector('.validation__item')).toHaveTextContent('Povinné');
  });

  it('lets explicit props win, but undefined props keep the theme value', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <Text label="A" className="explicit" />
        <Text label="B" className={undefined} />
      </ThemeProvider>
    );
    const [a, b] = container.querySelectorAll('.input__base');
    expect(a).toHaveClass('explicit');
    expect(a).not.toHaveClass('themed');
    expect(b).toHaveClass('themed');
  });

  it('merges translations key by key', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ThemeProvider theme={theme}>
        <Text label="A" required translations={{}} />
      </ThemeProvider>
    );
    await user.click(screen.getByRole('textbox'));
    expect(container.querySelector('.validation__item')).toHaveTextContent('Povinné');
  });

  it('replaces mutating defaultProps, e.g. for Button', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <ThemeProvider theme={theme}>
        <Button onClick={onClick}>Go</Button>
      </ThemeProvider>
    );
    const btn = screen.getByRole('button', { name: 'Go' });
    expect(btn).toHaveClass('guestbell-btn-primary');
    await user.dblClick(btn);
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe('validation messages', () => {
  it('keep the last errors rendered after they clear so they can animate out', async () => {
    const user = userEvent.setup();
    const { container } = render(<Controlled label="Name" required />);
    await user.click(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'x');
    const base = container.querySelector('.input__base')!;
    expect(base).toHaveClass('validation__success');
    expect(container.querySelector('.validation__item')).toHaveTextContent('Required');
  });
});
