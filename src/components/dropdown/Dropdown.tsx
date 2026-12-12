import * as React from 'react';
import clsx from 'clsx';
import { ClickAwayListener, Collapse, type CollapseProps } from '@mui/material';
import { useThemeProps } from '../../theme/useThemeProps';

export interface DropdownProps {
  id?: string;
  header?: React.ReactNode;
  className?: string;
  submenuClassName?: string;
  headerClassName?: string;
  notificationCount?: React.ReactNode;
  WrapperTag?: React.ElementType;
  shouldHandleClick?: boolean;
  showArrow?: boolean;
  onClick?: (e: React.MouseEvent, isVisible: boolean) => void;
  onShow?: () => void;
  onHide?: () => void;
  disabled?: boolean;
  inline?: boolean;
  collapseProps?: Partial<CollapseProps>;
  children?: React.ReactNode;
}

export function Dropdown(inProps: DropdownProps) {
  const props = useThemeProps('dropdown', inProps, {
    shouldHandleClick: true,
    WrapperTag: 'div' as React.ElementType,
    notificationCount: 0 as React.ReactNode,
    showArrow: true,
    inline: true,
  });
  const { WrapperTag, disabled } = props;
  const [isVisible, setIsVisible] = React.useState(false);

  const hide = () => {
    setIsVisible(false);
    props.onHide?.();
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!props.shouldHandleClick || disabled) return;
    if (isVisible) hide();
    else {
      setIsVisible(true);
      props.onShow?.();
    }
    props.onClick?.(e, isVisible);
  };

  return (
    <ClickAwayListener
      onClickAway={(e) => {
        hide();
        e.stopPropagation();
        e.preventDefault();
      }}
      mouseEvent={isVisible ? 'onMouseDown' : false}
      touchEvent={isVisible ? 'onTouchStart' : false}
    >
      <WrapperTag
        id={props.id}
        className={clsx(
          'guestbell__dropdown',
          isVisible ? 'guestbell__dropdown--opened' : 'guestbell__dropdown--closed',
          { 'guestbell__dropdown--disabled': disabled, 'guestbell__dropdown--inline': props.inline },
          props.className
        )}
      >
        <div
          role="button"
          aria-expanded={isVisible}
          aria-disabled={disabled || undefined}
          className={clsx(
            'guestbell__dropdown-toggle',
            {
              'guestbell__dropdown-toggle__arrow--hidden': !props.showArrow,
              'guestbell__dropdown-toggle--disabled': disabled,
            },
            props.headerClassName
          )}
          onClick={handleClick}
        >
          {props.header}
          {Boolean(props.notificationCount) && (
            <span className="guestbell__label-count">{props.notificationCount}</span>
          )}
        </div>
        <div className="guestbell__dropdown-menu__container">
          <Collapse {...props.collapseProps} in={isVisible}>
            <ul className={clsx('guestbell__dropdown-menu', props.submenuClassName)}>{props.children}</ul>
          </Collapse>
        </div>
      </WrapperTag>
    </ClickAwayListener>
  );
}

export default Dropdown;
