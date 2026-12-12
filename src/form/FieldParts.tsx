import * as React from 'react';
import clsx from 'clsx';
import type { ValidationError } from '../validators';
import { Tooltip, type TooltipProps } from '../tooltip/Tooltip';
import { useLastNonEmpty } from '../utils/hooks';

export const helpIcon = <span className="label--help-icon">?</span>;

export interface FieldTooltipProps {
  tooltip?: React.ReactNode;
  tooltipProps?: TooltipProps;
}

export function FieldTooltip({
  tooltip,
  tooltipProps,
  children = helpIcon,
}: FieldTooltipProps & { children?: React.ReactElement }) {
  if (!tooltip) return children;
  return (
    <Tooltip content={tooltip} {...tooltipProps}>
      {children}
    </Tooltip>
  );
}

/** The text inside a field's label; with a tooltip and no title, it gets a help icon. */
export function FieldLabel({
  label,
  title,
  tooltip,
  tooltipProps,
  touchable = false,
}: FieldTooltipProps & {
  label: React.ReactNode;
  title?: React.ReactNode;
  touchable?: boolean;
}) {
  if (!tooltip || title) {
    return <span className={clsx('w-100', { 'label--no-touch': !touchable })}>{label}</span>;
  }
  return (
    <>
      <span className={touchable ? '' : 'label--no-touch'}>{label}</span>
      <FieldTooltip tooltip={tooltip} tooltipProps={tooltipProps} />
    </>
  );
}

export interface FieldMessagesProps {
  errors: readonly ValidationError[];
  infoText?: React.ReactNode;
  isValid: boolean;
  hidden?: boolean;
}

/**
 * The last errors stay rendered after they clear, so the slide-out transition
 * in the stylesheet has something to animate.
 */
export function FieldMessages({ errors, infoText, isValid, hidden }: FieldMessagesProps) {
  const shownErrors = useLastNonEmpty(errors.filter(Boolean));
  const infoTexts = React.useMemo(() => (infoText && isValid ? [infoText] : []), [infoText, isValid]);
  const shownInfo = useLastNonEmpty(infoTexts);
  if (hidden) return null;
  return (
    <>
      <div className="validation__container">
        <ul className="validation__ul">
          {shownErrors.map((error, index) => (
            <li key={index} className="validation__item">
              {error}
            </li>
          ))}
        </ul>
      </div>
      <div className="info-text__container">
        <ul className="info-text__ul">
          {shownInfo.map((info, index) => (
            <li key={index} className="info-text__item">
              {info}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
