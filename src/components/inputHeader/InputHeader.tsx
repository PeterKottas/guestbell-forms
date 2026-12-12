import * as React from 'react';
import clsx from 'clsx';
import { Collapse } from '@mui/material';
import { useThemeProps } from '../../theme/useThemeProps';
import { Button, type ButtonComponentProps, type ButtonProps } from '../button/Button';
import { Dropdown } from '../dropdown/Dropdown';
import { FieldTooltip } from '../../form/FieldParts';
import type { TooltipProps } from '../../tooltip/Tooltip';
import { KeyboardArrowDownIcon, MoreVertIcon } from '../../icons';
import { useIsomorphicLayoutEffect, useLatest, useStableCallback } from '../../utils/hooks';
import {
  InputHeaderContext,
  type InputHeaderEntry,
  type InputHeaderHandle,
  type InputHeaderRegistry,
} from './InputHeaderContext';

export const defaultInputHeaderTranslations = {
  expandAll: 'Expand all' as React.ReactNode,
  collapseAll: 'Collapse all' as React.ReactNode,
};

export interface InputHeaderProps {
  className?: string;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  subTitle?: React.ReactNode;
  mainButton?: React.ReactNode;
  extraButtons?: React.ReactNode[];
  collapsible?: boolean;
  /** Controlled collapsed state; pair with `onCollapsedChange`. */
  collapsed?: boolean;
  collapsedDefault?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onExpanded?: () => void;
  onCollapsed?: () => void;
  /** Don't register with an enclosing InputHeader's "expand all". */
  ignoreContext?: boolean;
  /** Show "expand all" and "collapse all" for the collapsible headers nested inside. */
  showExpandAll?: boolean;
  type?: 'hero' | 'standard' | 'small';
  noBg?: boolean;
  headerClassName?: string;
  contentClassName?: string;
  extraButtonsButtonProps?: ButtonProps;
  collapseButtonsButtonProps?: ButtonProps;
  shouldToggleCollapseOnHeaderClick?: boolean;
  mountOnEnter?: boolean;
  unmountOnExit?: boolean;
  tooltip?: React.ReactNode;
  tooltipProps?: TooltipProps;
  /** Stop clicks on the buttons from reaching the header. */
  stopsPropagation?: boolean;
  ButtonsContainer?:
    | React.ComponentType<{
        className: string;
        onClick: (e: React.MouseEvent<HTMLElement>) => void;
        children: React.ReactNode;
      }>
    | 'div';
  translations?: Partial<typeof defaultInputHeaderTranslations>;
  children?: React.ReactNode;
}

const LinkButton = React.forwardRef<HTMLAnchorElement, ButtonComponentProps>(function LinkButton(
  { buttonProps: _buttonProps, ...rest },
  ref
) {
  return <a ref={ref} href="#" {...rest} />;
});

const typeClass = { hero: 'input__header--hero', small: 'input__header--small', standard: '' };

/** Tracks the headers nested in this one. Only re-renders on their changes when it shows "expand all". */
function useNestedHeaders(showExpandAll: boolean) {
  const entries = React.useRef(new Map<string, InputHeaderEntry>());
  const [snapshot, setSnapshot] = React.useState<readonly InputHeaderEntry[]>([]);
  const watching = useLatest(showExpandAll);
  const registry = React.useMemo<InputHeaderRegistry>(() => {
    const publish = () => watching.current && setSnapshot([...entries.current.values()]);
    return {
      set: (id, entry) => {
        const previous = entries.current.get(id);
        entries.current.set(id, entry);
        if (!previous || previous.collapsed !== entry.collapsed || previous.collapsible !== entry.collapsible) {
          publish();
        }
      },
      remove: (id) => {
        if (entries.current.delete(id)) publish();
      },
    };
  }, [watching]);
  const forAll = React.useCallback(
    (action: keyof InputHeaderHandle) => entries.current.forEach((entry) => entry.api[action]()),
    []
  );
  return { registry, snapshot, forAll };
}

export const InputHeader = React.forwardRef<InputHeaderHandle, InputHeaderProps>(function InputHeader(inProps, ref) {
  const props = useThemeProps('inputHeader', inProps, {
    collapsedDefault: true,
    type: 'standard' as const,
    stopsPropagation: true,
    ButtonsContainer: 'div' as const,
    translations: defaultInputHeaderTranslations,
  });

  const [localCollapsed, setLocalCollapsed] = React.useState(props.collapsedDefault);
  const collapsed = props.collapsed ?? localCollapsed;
  // Ahead of state between a call and the next commit, so expand() then toggle() in one handler works.
  const collapsedRef = React.useRef(collapsed);
  useIsomorphicLayoutEffect(() => {
    collapsedRef.current = collapsed;
  });

  const setCollapsed = useStableCallback((next: boolean) => {
    if (next === collapsedRef.current) return;
    collapsedRef.current = next;
    setLocalCollapsed(next);
    props.onCollapsedChange?.(next);
    if (next) props.onCollapsed?.();
    else props.onExpanded?.();
  });

  const api = React.useMemo<InputHeaderHandle>(
    () => ({
      expand: () => setCollapsed(false),
      collapse: () => setCollapsed(true),
      toggle: () => setCollapsed(!collapsedRef.current),
    }),
    [setCollapsed]
  );
  React.useImperativeHandle(ref, () => api, [api]);

  const parent = React.useContext(InputHeaderContext);
  const id = React.useId();
  const collapsible = Boolean(props.collapsible);
  useIsomorphicLayoutEffect(() => {
    if (!parent || props.ignoreContext) return;
    parent.set(id, { api, collapsible, collapsed });
  }, [parent, props.ignoreContext, id, api, collapsible, collapsed]);
  useIsomorphicLayoutEffect(() => {
    if (!parent || props.ignoreContext) return;
    return () => parent.remove(id);
  }, [parent, props.ignoreContext, id]);

  const nested = useNestedHeaders(Boolean(props.showExpandAll));

  const toggleOnHeaderClick = collapsible && props.shouldToggleCollapseOnHeaderClick;
  const showButtons = Boolean(props.mainButton || props.extraButtons?.length || collapsible);
  const ButtonsContainer = props.ButtonsContainer;

  const renderExpandAll = () => {
    if (nested.snapshot.length === 0) return null;
    let allCollapsed = true;
    let allExpanded = true;
    nested.snapshot.forEach((entry) => {
      if (!entry.collapsible) return;
      if (entry.collapsed) allExpanded = false;
      else allCollapsed = false;
    });
    const forAll = (action: keyof InputHeaderHandle) => () => nested.forAll(action);
    return (
      <div className="input__header__expand-collapse--all" onClick={(e) => e.stopPropagation()}>
        {(allCollapsed || !allExpanded) && (
          <Button
            noRipples
            small
            blank
            className={allExpanded || !allCollapsed ? 'mr-2' : ''}
            onClick={forAll('expand')}
            Component={LinkButton}
          >
            {props.translations.expandAll}
          </Button>
        )}
        {(allExpanded || !allCollapsed) && (
          <Button noRipples small blank onClick={forAll('collapse')} Component={LinkButton}>
            {props.translations.collapseAll}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className={clsx('input__header', props.className, typeClass[props.type])}>
      <div
        className={clsx(
          'input__header__top',
          {
            'input__header__top--tall': props.showExpandAll,
            'input__header__top--no-bg': props.noBg,
            'input__header__top--clickable': toggleOnHeaderClick,
          },
          props.headerClassName
        )}
        role={toggleOnHeaderClick ? 'button' : undefined}
        aria-expanded={toggleOnHeaderClick ? !collapsed : undefined}
        onClick={toggleOnHeaderClick ? api.toggle : undefined}
      >
        <div className="input__header__top__header-container">
          {props.icon && <div className="input__header__icon line-height--0">{props.icon}</div>}
          {props.title && (
            <div className="input__header__title">
              {props.title}
              {props.tooltip && (
                <FieldTooltip tooltip={props.tooltip} tooltipProps={props.tooltipProps}>
                  <span tabIndex={0}>
                    <span className="label--help-icon">?</span>
                  </span>
                </FieldTooltip>
              )}
            </div>
          )}
        </div>
        {props.subTitle && <div className="input__header__sub-title">{props.subTitle}</div>}
        {showButtons && (
          <ButtonsContainer
            className="input__header__top__button-container"
            onClick={(e: React.MouseEvent<HTMLElement>) => props.stopsPropagation && e.stopPropagation()}
          >
            {props.mainButton}
            {props.extraButtons && (
              <Dropdown
                header={
                  <Button blank circular {...props.extraButtonsButtonProps}>
                    <MoreVertIcon />
                  </Button>
                }
                showArrow={false}
                headerClassName="line-height--0"
              >
                {props.extraButtons.map((button, index) => (
                  <li key={index}>{button}</li>
                ))}
              </Dropdown>
            )}
            {collapsible && (
              <Button
                circular
                blank
                className={clsx('input__header__collapse-button line-height--0', { collapsed })}
                {...props.collapseButtonsButtonProps}
                buttonProps={{ 'aria-expanded': !collapsed, ...props.collapseButtonsButtonProps?.buttonProps }}
                onClick={api.toggle}
              >
                <KeyboardArrowDownIcon />
              </Button>
            )}
          </ButtonsContainer>
        )}
        {props.showExpandAll && renderExpandAll()}
      </div>
      <div className={clsx('input__header__bottom', props.contentClassName)}>
        <InputHeaderContext.Provider value={nested.registry}>
          {collapsible ? (
            <Collapse in={!collapsed} mountOnEnter={props.mountOnEnter} unmountOnExit={props.unmountOnExit}>
              {props.children}
            </Collapse>
          ) : (
            props.children
          )}
        </InputHeaderContext.Provider>
      </div>
    </div>
  );
});

export default InputHeader;
