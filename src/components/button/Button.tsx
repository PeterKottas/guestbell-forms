import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { Tooltip, type TooltipProps } from '../../tooltip/Tooltip';
import { Ripple } from './Ripple';

export type ButtonTypes = 'primary' | 'success' | 'error' | 'warning' | 'info' | 'gray' | 'white' | 'black' | 'none';

export type ButtonComponentProps = React.HTMLAttributes<HTMLElement> & {
  id?: string;
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  className: string;
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
  children: React.ReactNode;
  style?: React.CSSProperties;
};

export interface ButtonProps {
  id?: string;
  /** Typed for the default `<button>`; a custom `Component` may render another element. */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  style?: React.CSSProperties;
  className?: string;
  disabled?: boolean;
  type?: ButtonTypes;
  circular?: boolean;
  noRipples?: boolean;
  small?: boolean;
  icon?: boolean;
  outlined?: boolean;
  /** Clicks within this many ms of the last one are ignored. 0 turns it off. */
  disableAfterClickMs?: number;
  /** Also show the button as disabled during `disableAfterClickMs`. */
  disableAfterClick?: boolean;
  buttonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
  text?: boolean;
  hero?: boolean;
  noShadow?: boolean;
  blank?: boolean;
  unobtrusive?: boolean;
  dropdown?: boolean;
  /** Renders the element; receives a ref and must pass it, and unknown props, to the DOM. */
  Component?: React.ElementType<ButtonComponentProps>;
  tooltip?: React.ReactNode;
  disableTooltip?: boolean;
  tooltipProps?: TooltipProps;
  preventsDefault?: boolean;
  children?: React.ReactNode;
}

const DefaultButtonComponent = React.forwardRef<HTMLElement, ButtonComponentProps>(function DefaultButtonComponent(
  { buttonProps, ...rest },
  ref
) {
  // Never natively disabled: a disabled button gets no pointer events, so its tooltip couldn't open.
  const { disabled: _disabled, ...nativeProps } = buttonProps ?? {};
  return <button ref={ref as React.Ref<HTMLButtonElement>} {...nativeProps} {...rest} />;
});

// Wrappers often spread their own props into Button, so only what a Tooltip injects reaches the DOM.
const forwardedProp =
  /^(aria-|data-)|^(title|onMouseOver|onMouseLeave|onMouseEnter|onMouseMove|onFocus|onBlur|onTouchStart|onTouchEnd)$/;

const pickForwarded = (rest: Record<string, unknown>) => {
  const picked: Record<string, unknown> = {};
  for (const key in rest) if (forwardedProp.test(key)) picked[key] = rest[key];
  return picked;
};

const defaultButtonProps: React.ButtonHTMLAttributes<HTMLButtonElement> = {
  type: 'button',
  role: 'button',
  tabIndex: 0,
};

export const Button = React.forwardRef<HTMLElement, ButtonProps>(function Button(inProps, ref) {
  const props = useThemeProps('button', inProps, {
    disableAfterClickMs: 100,
    type: 'none' as ButtonTypes,
    preventsDefault: true,
    Component: DefaultButtonComponent as React.ElementType<ButtonComponentProps>,
    buttonProps: defaultButtonProps,
  });
  const {
    id,
    onClick,
    style,
    className,
    disabled: disabledProp,
    type,
    disableAfterClickMs,
    disableAfterClick,
    buttonProps,
    Component,
    tooltip,
    disableTooltip,
    tooltipProps,
    preventsDefault,
    noRipples,
    children,
    // Remaining props are inherited by Tooltip's injected handlers.
    circular: _circular,
    small: _small,
    icon: _icon,
    outlined: _outlined,
    text: _text,
    hero: _hero,
    noShadow: _noShadow,
    blank: _blank,
    unobtrusive: _unobtrusive,
    dropdown: _dropdown,
    ...injected
  } = props;
  const [coolingDown, setCoolingDown] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const disabled = Boolean(disabledProp || (disableAfterClick && coolingDown));

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (preventsDefault) e.preventDefault();
    if (coolingDown || disabledProp) return;
    onClick?.(e as React.MouseEvent<HTMLButtonElement>);
    if (disableAfterClickMs) {
      setCoolingDown(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCoolingDown(false), disableAfterClickMs);
    }
  };

  const Element = Component as React.ComponentType<ButtonComponentProps & React.RefAttributes<HTMLElement>>;
  const button = (
    <Element
      {...pickForwarded(injected)}
      ref={ref}
      {...(id && { id })}
      onClick={handleClick}
      buttonProps={{
        ...defaultButtonProps,
        ...buttonProps,
        disabled: disabledProp,
        tabIndex: disabled ? -1 : buttonProps?.tabIndex,
        ...(disabled && { 'aria-disabled': true }),
      }}
      className={clsx('guestbell-btn', type && `guestbell-btn-${type}`, className, {
        'guestbell-btn--disabled': disabled,
        'guestbell-btn--circular': props.circular,
        'guestbell-btn--small': props.small,
        'guestbell-btn--no-shadow': props.noShadow,
        'guestbell-btn--blank': props.blank,
        'guestbell-btn--unobtrusive': props.unobtrusive,
        'guestbell-btn--outlined': props.outlined,
        'guestbell-btn--dropdown': props.dropdown,
        'guestbell-btn--icon': props.icon,
        'guestbell-btn--hero': props.hero,
        'guestbell-btn--text': props.text,
      })}
      style={style}
    >
      {!noRipples && !disabled && <Ripple />}
      {children}
    </Element>
  );

  if (!tooltip || disableTooltip) return button;
  return (
    <Tooltip content={tooltip} {...tooltipProps}>
      {button}
    </Tooltip>
  );
});
