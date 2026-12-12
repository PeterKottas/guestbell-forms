import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { FieldTooltip, type FieldTooltipProps } from '../../form/FieldParts';

export interface InputGroupProps extends FieldTooltipProps {
  title?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
  children?: React.ReactNode;
}

/** A titled section around fields. Without a title it renders only its children. */
export function InputGroup(inProps: InputGroupProps) {
  const { title, className, bodyClassName, headerClassName, tooltip, tooltipProps, children } = useThemeProps(
    'inputGroup',
    inProps
  );
  if (title === undefined) return <>{children}</>;
  return (
    <div className={clsx('inputGroup input__group__border', className)}>
      <div className={clsx('inputGroup__header', headerClassName)}>
        {title}
        {tooltip && <FieldTooltip tooltip={tooltip} tooltipProps={tooltipProps} />}
      </div>
      {React.Children.count(children) > 0 && <div className={clsx('inputGroup__body', bodyClassName)}>{children}</div>}
    </div>
  );
}
