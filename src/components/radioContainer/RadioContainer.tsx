import * as React from 'react';
import clsx from 'clsx';
import { useThemeProps } from '../../theme/useThemeProps';
import { InputGroup } from '../inputGroup/InputGroup';

export interface RadioContainerProps {
  id?: string;
  className?: string;
  title?: React.ReactNode;
  horizontal?: boolean;
  children?: React.ReactNode;
}

export function RadioContainer(inProps: RadioContainerProps) {
  const props = useThemeProps('radioContainer', inProps, {});
  return (
    <InputGroup title={props.title}>
      <div
        id={props.id}
        className={clsx('input__base radio-input__container', props.className, {
          'radio-input__container--horizontal': props.horizontal,
        })}
      >
        {props.children}
      </div>
    </InputGroup>
  );
}

export default RadioContainer;
