import * as React from 'react';
import clsx from 'clsx';
import { Popper, type PopperProps } from '@mui/material';
import { Button } from '../button/Button';

export type Tag<T extends number | string = number> = {
  id: T;
  name: string;
};

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export type ResourceTConstraint<IdT extends number | string> = { id: IdT } | {};

export type RenderSuggestionTagProps<
  IdT extends number | string = number,
  T extends ResourceTConstraint<IdT> = Tag<IdT>,
> = {
  tag: T;
  index: number;
  id?: string;
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  isPreselected: boolean;
  getName: (tag: T) => string;
};

export interface TagsSuggestionsProps<IdT extends number | string, T extends ResourceTConstraint<IdT>> {
  className?: string;
  innerRef: React.Ref<HTMLDivElement>;
  anchorEl: HTMLElement | null;
  id?: string;
  preselectedSuggestion?: number;
  isWaitingForMoreInput: boolean;
  tags: T[];
  getTagKey: (tag: T) => IdT | undefined;
  onSelected: (tag: T, lastSelected: boolean) => void;
  value: string;
  loading: boolean;
  LoadingComponent?: React.ReactNode;
  EmptyComponent?: React.ReactNode;
  EmptyAllowNewComponent?: React.ReactNode;
  AddNewTagComponent?: React.ReactNode;
  WaitingForMoreInputComponent?: React.ReactNode;
  allowNew: boolean;
  popperProps?: Partial<PopperProps>;
  SuggestionTag?: React.ComponentType<RenderSuggestionTagProps<IdT, T>>;
  getName: (tag: T) => string;
  textIsFocused: boolean;
}

const popperModifiers: PopperProps['modifiers'] = [{ name: 'flip', enabled: true }];

export function DefaultSuggestionTag<IdT extends number | string, T extends ResourceTConstraint<IdT>>({
  index,
  tag,
  id,
  onClick,
  isPreselected,
  getName,
}: RenderSuggestionTagProps<IdT, T>) {
  return (
    <li>
      <Button
        id={id ? `${id}-suggestion-${index}` : undefined}
        className={clsx('w-100 tags-input__suggestion', { 'tags-input__suggestion--preselected': isPreselected })}
        onClick={onClick}
        dropdown
      >
        {getName(tag)}
      </Button>
    </li>
  );
}

export function TagsSuggestions<IdT extends number | string, T extends ResourceTConstraint<IdT>>({
  innerRef,
  ...props
}: TagsSuggestionsProps<IdT, T>) {
  const SuggestionTag = props.SuggestionTag ?? DefaultSuggestionTag<IdT, T>;
  if (!props.anchorEl) return null;
  const message = (content: React.ReactNode) => <li className="w-100 text-center p-2">{content}</li>;
  return (
    <Popper
      open
      anchorEl={props.anchorEl}
      style={{ width: props.anchorEl.scrollWidth, zIndex: 10000 }}
      placement="bottom-start"
      modifiers={popperModifiers}
      {...props.popperProps}
    >
      <div
        id={props.id}
        className={clsx('tags-input__suggestions', props.className, {
          'tags-input__suggestions--loading': props.loading,
        })}
        ref={innerRef}
      >
        <ul>
          {props.AddNewTagComponent}
          {props.loading && props.LoadingComponent}
          {props.isWaitingForMoreInput &&
            props.WaitingForMoreInputComponent &&
            message(props.WaitingForMoreInputComponent)}
          {!props.isWaitingForMoreInput &&
            props.tags.map((tag, index) => (
              <SuggestionTag
                key={props.getTagKey(tag) ?? index}
                index={index}
                tag={tag}
                onClick={() => props.onSelected(tag, props.tags.length === 1)}
                id={props.id}
                isPreselected={props.preselectedSuggestion === index}
                getName={props.getName}
              />
            ))}
          {props.EmptyComponent &&
            props.tags.length === 0 &&
            !props.allowNew &&
            !props.isWaitingForMoreInput &&
            message(props.EmptyComponent)}
          {props.EmptyAllowNewComponent &&
            props.tags.length === 0 &&
            props.value.length === 0 &&
            props.allowNew &&
            props.textIsFocused &&
            message(props.EmptyAllowNewComponent)}
        </ul>
      </div>
    </Popper>
  );
}
