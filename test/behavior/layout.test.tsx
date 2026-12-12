import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectButtonDisabled, expectButtonEnabled } from '../helpers';

import { InputHeader, type InputHeaderHandle } from '../../src/components/inputHeader';
import { InputGroup } from '../../src/components/inputGroup';
import { Dropdown } from '../../src/components/dropdown';
import { Radio } from '../../src/components/radio';
import { RadioContainer } from '../../src/components/radioContainer';
import { ThemeProvider } from '../../src/theme';
import Form from '../../src/form';
import Submit from '../../src/components/submit';
import { Text } from '../../src/components/text';
import { Button } from '../../src/components/button';

const collapseRoot = (container: HTMLElement) => container.querySelector('.MuiCollapse-root');

const inputHeaderBody = (container: HTMLElement, text: string) => within(container).queryByText(text);

describe('InputHeader', () => {
  it('renders title, subTitle, and base header classes', () => {
    const { container } = render(
      <InputHeader title="Section" subTitle="Details" type="hero" className="extra">
        <p>inside</p>
      </InputHeader>
    );
    expect(screen.getByText('Section')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(container.querySelector('.input__header')).toHaveClass('input__header', 'input__header--hero', 'extra');
    expect(container.querySelector('.input__header__sub-title')).toHaveTextContent('Details');
  });

  it('renders mainButton inside the button container', () => {
    render(
      <InputHeader title="T" mainButton={<button type="button">Main action</button>}>
        <p>x</p>
      </InputHeader>
    );
    expect(screen.getByRole('button', { name: 'Main action' })).toBeInTheDocument();
    expect(document.querySelector('.input__header__top__button-container')).toBeTruthy();
  });

  it('shows extraButtons in a dropdown menu when the overflow toggle is clicked', async () => {
    const user = userEvent.setup();
    const extraSpy = vi.fn();
    const { container } = render(
      <InputHeader
        title="T"
        extraButtons={[
          <button key="1" type="button" onClick={extraSpy}>
            Extra one
          </button>,
        ]}
      >
        <p>body</p>
      </InputHeader>
    );
    const toggle = container.querySelector('.input__header__top__button-container .guestbell__dropdown-toggle')!;
    expect(toggle).toBeTruthy();
    await user.click(toggle);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Extra one' })).toBeVisible();
    });
    await user.click(screen.getByRole('button', { name: 'Extra one' }));
    expect(extraSpy).toHaveBeenCalled();
  });

  it('forwards extraButtonsButtonProps to the overflow trigger button', () => {
    const { container } = render(
      <InputHeader
        title="T"
        extraButtons={[
          <button key="1" type="button">
            E
          </button>,
        ]}
        extraButtonsButtonProps={{ className: 'overflow-trigger-class' }}
      >
        <p>c</p>
      </InputHeader>
    );
    const overflowBtn = container.querySelector('.guestbell__dropdown-toggle button.overflow-trigger-class');
    expect(overflowBtn).toBeTruthy();
  });

  it('hides collapsible children by default and toggles via the collapse button', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <InputHeader title="T" collapsible collapsedDefault>
        <p>collapsible body</p>
      </InputHeader>
    );
    expect(inputHeaderBody(container, 'collapsible body')).not.toBeVisible();
    const collapseBtn = container.querySelector('.input__header__collapse-button')!;
    expect(collapseBtn).toHaveClass('collapsed');
    await user.click(collapseBtn);
    await waitFor(() => {
      expect(inputHeaderBody(container, 'collapsible body')).toBeVisible();
    });
    expect(collapseBtn).not.toHaveClass('collapsed');
  });

  it('toggles collapse when the header top is clicked and shouldToggleCollapseOnHeaderClick is set', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <InputHeader title="T" collapsible collapsedDefault shouldToggleCollapseOnHeaderClick>
        <p>toggle me</p>
      </InputHeader>
    );
    const top = container.querySelector('.input__header__top')!;
    expect(top).toHaveClass('input__header__top--clickable');
    expect(top).toHaveAttribute('role', 'button');
    expect(top).toHaveAttribute('aria-expanded', 'false');
    await user.click(top);
    await waitFor(() => {
      expect(inputHeaderBody(container, 'toggle me')).toBeVisible();
    });
    expect(top).toHaveAttribute('aria-expanded', 'true');
  });

  it('collapsed=true hides content and collapsed=false shows it', () => {
    const { container, rerender } = render(
      <InputHeader title="T" collapsible collapsed={false}>
        <p>panel</p>
      </InputHeader>
    );
    expect(collapseRoot(container)).toHaveClass('MuiCollapse-entered');
    rerender(
      <InputHeader title="T" collapsible collapsed>
        <p>panel</p>
      </InputHeader>
    );
    expect(collapseRoot(container)).not.toHaveClass('MuiCollapse-entered');
  });

  it('calls onExpanded, onCollapsed, and onCollapsedChange when toggling', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    const onExpanded = vi.fn();
    const onCollapsed = vi.fn();
    const { container } = render(
      <InputHeader
        title="T"
        collapsible
        collapsedDefault
        onCollapsedChange={onCollapsedChange}
        onExpanded={onExpanded}
        onCollapsed={onCollapsed}
      >
        <p>x</p>
      </InputHeader>
    );
    await user.click(container.querySelector('.input__header__collapse-button')!);
    expect(onExpanded).toHaveBeenCalledTimes(1);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
  });

  it('ref expand() expands content and onCollapsedChange receives false', async () => {
    const ref = React.createRef<InputHeaderHandle>();
    const onCollapsedChange = vi.fn();
    const { container } = render(
      <InputHeader ref={ref} title="T" collapsible collapsedDefault onCollapsedChange={onCollapsedChange}>
        <p>api body</p>
      </InputHeader>
    );
    ref.current!.expand();
    await waitFor(() => {
      expect(inputHeaderBody(container, 'api body')).toBeVisible();
    });
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
  });

  it('ref collapse() collapses content and onCollapsedChange receives true', async () => {
    const ref = React.createRef<InputHeaderHandle>();
    const onCollapsedChange = vi.fn();
    const { container } = render(
      <InputHeader ref={ref} title="T" collapsible collapsedDefault={false} onCollapsedChange={onCollapsedChange}>
        <p>api collapse</p>
      </InputHeader>
    );
    ref.current!.collapse();
    await waitFor(() => {
      expect(inputHeaderBody(container, 'api collapse')).not.toBeVisible();
    });
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
  });

  it('ref toggle() flips visibility and fires matching expanded/collapsed callbacks', async () => {
    const ref = React.createRef<InputHeaderHandle>();
    const onExpanded = vi.fn();
    const onCollapsed = vi.fn();
    const { container } = render(
      <InputHeader ref={ref} title="T" collapsible collapsedDefault onExpanded={onExpanded} onCollapsed={onCollapsed}>
        <p>flip</p>
      </InputHeader>
    );
    ref.current!.toggle();
    await waitFor(() => {
      expect(inputHeaderBody(container, 'flip')).toBeVisible();
    });
    expect(onExpanded).toHaveBeenCalledTimes(1);
    ref.current!.toggle();
    await waitFor(() => {
      expect(inputHeaderBody(container, 'flip')).not.toBeVisible();
    });
    expect(onCollapsed).toHaveBeenCalledTimes(1);
  });

  it('uses a custom ButtonsContainer component', () => {
    const ButtonsContainer = ({
      className,
      children,
      onClick,
    }: {
      className: string;
      children: React.ReactNode;
      onClick: (e: React.MouseEvent<HTMLElement>) => void;
    }) => (
      <section data-testid="custom-buttons" className={className} onClick={onClick}>
        {children}
      </section>
    );
    render(
      <InputHeader title="T" collapsible mainButton={<span>m</span>} ButtonsContainer={ButtonsContainer}>
        <p>c</p>
      </InputHeader>
    );
    const custom = screen.getByTestId('custom-buttons');
    expect(custom).toHaveClass('input__header__top__button-container');
  });

  it('renders nested headers with independent titles', () => {
    render(
      <InputHeader title="Outer" type="small">
        <InputHeader title="Inner">
          <p>nested</p>
        </InputHeader>
      </InputHeader>
    );
    expect(screen.getByText('Outer')).toBeInTheDocument();
    expect(screen.getByText('Inner')).toBeInTheDocument();
    expect(document.querySelector('.input__header--small')).toBeTruthy();
  });

  it('shows expand-all controls when nested collapsible children register', () => {
    render(
      <InputHeader title="Parent" showExpandAll collapsible>
        <InputHeader title="Child" collapsible collapsedDefault>
          <p>x</p>
        </InputHeader>
      </InputHeader>
    );
    expect(screen.getByText('Expand all')).toBeInTheDocument();
  });

  it('expand all tracks live child collapse state', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <InputHeader title="Parent" showExpandAll collapsible collapsedDefault={false}>
        <InputHeader title="Child" collapsible collapsedDefault>
          <p>child body</p>
        </InputHeader>
      </InputHeader>
    );
    expect(screen.getByText('Expand all')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Expand all' }));
    await waitFor(() => {
      expect(inputHeaderBody(container, 'child body')).toBeVisible();
    });
    expect(screen.getByText('Collapse all')).toBeInTheDocument();
    const childCollapse = container.querySelectorAll('.input__header__collapse-button')[1];
    await user.click(childCollapse);
    await waitFor(() => {
      expect(screen.getByText('Expand all')).toBeInTheDocument();
    });
  });

  it('applies headerClassName and contentClassName', () => {
    const { container } = render(
      <InputHeader title="T" headerClassName="hdr-x" contentClassName="cnt-y">
        <p>b</p>
      </InputHeader>
    );
    expect(container.querySelector('.input__header__top')).toHaveClass('hdr-x');
    expect(container.querySelector('.input__header__bottom')).toHaveClass('cnt-y');
  });
});

describe('InputGroup', () => {
  it('renders title, header, and body with default group classes', () => {
    const { container } = render(
      <InputGroup title="Group title" className="g-outer" headerClassName="g-hdr" bodyClassName="g-body">
        <span>child</span>
      </InputGroup>
    );
    expect(screen.getByText('Group title')).toBeInTheDocument();
    expect(container.querySelector('.inputGroup')).toHaveClass('inputGroup', 'input__group__border', 'g-outer');
    expect(container.querySelector('.inputGroup__header')).toHaveClass('g-hdr');
    expect(container.querySelector('.inputGroup__body')).toHaveClass('g-body');
  });

  it('renders only children when title is omitted', () => {
    const { container } = render(
      <InputGroup>
        <span data-testid="bare-child">alone</span>
      </InputGroup>
    );
    expect(screen.getByTestId('bare-child')).toBeInTheDocument();
    expect(container.querySelector('.inputGroup')).toBeNull();
  });

  it('renders a plain title without a tooltip help icon when tooltip is absent', () => {
    const { container } = render(<InputGroup title="Plain">x</InputGroup>);
    expect(container.querySelector('.label--help-icon')).toBeNull();
    expect(screen.getByText('Plain')).toBeInTheDocument();
  });
});

describe('Dropdown', () => {
  it('toggles open/closed classes when the header is clicked', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Dropdown header={<span>Menu</span>}>
        <li>Item A</li>
      </Dropdown>
    );
    const root = container.querySelector('.guestbell__dropdown')!;
    expect(root).toHaveClass('guestbell__dropdown--closed');
    await user.click(screen.getByRole('button'));
    await waitFor(() => {
      expect(root).toHaveClass('guestbell__dropdown--opened');
      expect(screen.getByText('Item A')).toBeVisible();
    });
    await user.click(screen.getByRole('button'));
    await waitFor(() => {
      expect(root).toHaveClass('guestbell__dropdown--closed');
    });
  });

  it('calls onShow and onHide when opening and closing', async () => {
    const user = userEvent.setup();
    const onShow = vi.fn();
    const onHide = vi.fn();
    render(
      <Dropdown header={<span>Open</span>} onShow={onShow} onHide={onHide}>
        <li>One</li>
      </Dropdown>
    );
    await user.click(screen.getByRole('button'));
    expect(onShow).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button'));
    expect(onHide).toHaveBeenCalledTimes(1);
  });

  it('closes when clicking away while open', async () => {
    const user = userEvent.setup();
    const onHide = vi.fn();
    const { container } = render(
      <div>
        <Dropdown header={<span>H</span>} onHide={onHide}>
          <li>away</li>
        </Dropdown>
        <button type="button">outside</button>
      </div>
    );
    await user.click(container.querySelector('.guestbell__dropdown-toggle')!);
    await waitFor(() => expect(screen.getByText('away')).toBeVisible());
    fireEvent.mouseDown(screen.getByRole('button', { name: 'outside' }));
    await waitFor(() => {
      expect(onHide).toHaveBeenCalled();
      expect(container.querySelector('.guestbell__dropdown--closed')).toBeTruthy();
    });
  });

  it('shows notificationCount when it is non-zero', () => {
    const { container } = render(
      <Dropdown header={<span>Alerts</span>} notificationCount={3}>
        <li>x</li>
      </Dropdown>
    );
    expect(container.querySelector('.guestbell__label-count')).toHaveTextContent('3');
  });
});

describe('Radio and RadioContainer', () => {
  const ControlledRadios = ({
    initial,
    horizontal,
    required,
  }: {
    initial?: string;
    horizontal?: boolean;
    required?: boolean;
  }) => {
    const [result, setResult] = React.useState(initial);
    return (
      <RadioContainer title="Pick one" horizontal={horizontal}>
        <Radio name="choice" value="a" label="A" result={result} required={required} onValueChange={setResult} />
        <Radio name="choice" value="b" label="B" result={result} required={required} onValueChange={setResult} />
      </RadioContainer>
    );
  };

  it('checks the radio matching result and updates on click', async () => {
    const user = userEvent.setup();
    render(<ControlledRadios initial="a" />);
    const [a, b] = screen.getAllByRole('radio');
    expect(a).toBeChecked();
    expect(b).not.toBeChecked();
    await user.click(b);
    expect(b).toBeChecked();
    expect(a).not.toBeChecked();
  });

  it('adds the horizontal container class when horizontal is true', () => {
    const { container } = render(<ControlledRadios horizontal />);
    expect(container.querySelector('.radio-input__container--horizontal')).toBeTruthy();
  });

  it('sets the native required attribute and invalidates the form when nothing is selected', () => {
    render(
      <Form>
        <RadioContainer title="R">
          <Radio name="n" value="yes" label="Yes" result="" required onValueChange={() => {}} />
        </RadioContainer>
        <Submit>Save</Submit>
      </Form>
    );
    expect(screen.getByRole('radio')).toBeRequired();
    expectButtonDisabled(screen.getByRole('button', { name: 'Save' }));
  });

  it('enables Submit once a required radio group has a selection', async () => {
    const user = userEvent.setup();
    render(
      <Form>
        <ControlledRadios initial="" required />
        <Submit>Save</Submit>
      </Form>
    );
    expectButtonDisabled(screen.getByRole('button', { name: 'Save' }));
    await user.click(screen.getByRole('radio', { name: 'B' }));
    expectButtonEnabled(screen.getByRole('button', { name: 'Save' }));
  });
});

describe('ThemeProvider', () => {
  it('applies theme override props to Text translations', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider
        theme={{
          overrides: {
            text: {
              props: {
                translations: { required: 'Themed required' },
              },
            },
          },
        }}
      >
        <Text label="Name" required value="" showValidation />
      </ThemeProvider>
    );
    await user.click(screen.getByRole('textbox'));
    await user.tab();
    await waitFor(() => {
      expect(screen.getByText('Themed required')).toBeInTheDocument();
    });
  });

  it('lets explicit component props override theme defaults for Button', () => {
    render(
      <ThemeProvider
        theme={{
          overrides: {
            button: { props: { type: 'success' } },
          },
        }}
      >
        <Button type="primary">Themed</Button>
      </ThemeProvider>
    );
    const btn = screen.getByRole('button', { name: 'Themed' });
    expect(btn).toHaveClass('guestbell-btn-primary');
    expect(btn).not.toHaveClass('guestbell-btn-success');
  });
});
