import * as React from 'react';
import { Tooltip as MuiTooltip, type TooltipProps as MuiTooltipProps } from '@mui/material';
import clsx from 'clsx';

export type TooltipProps = Partial<Omit<MuiTooltipProps, 'children' | 'title' | 'content'>> & {
  /** Extra class on the tooltip bubble, e.g. `guestbell-tooltip--validation`. */
  tooltipClassName?: string;
};

export interface GuestbellTooltipProps extends TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
}

/** Without content the child renders on its own. */
export function Tooltip({ content, children, tooltipClassName, slotProps, ...props }: GuestbellTooltipProps) {
  if (content === undefined || content === null || content === false || content === '') {
    return children;
  }
  return (
    <MuiTooltip
      title={content}
      placement="bottom"
      enterDelay={75}
      leaveDelay={0}
      {...props}
      slotProps={{
        ...slotProps,
        tooltip: {
          ...slotProps?.tooltip,
          className: clsx(
            'guestbell-tooltip',
            tooltipClassName,
            (slotProps?.tooltip as { className?: string } | undefined)?.className
          ),
        },
      }}
    >
      {children}
    </MuiTooltip>
  );
}
