import * as React from 'react';
import clsx from 'clsx';
import debounce from 'lodash.debounce';
import { LinearProgress, Portal, useMediaQuery, type PopperProps } from '@mui/material';
import { useThemeProps } from '../../theme/useThemeProps';
import { useFormField } from '../../form/useFormField';
import type { FieldApi } from '../../form/formStore';
import { defaultBaseTranslations, fieldName, type FieldProps } from '../../form/fieldProps';
import { FieldLabel, FieldMessages } from '../../form/FieldParts';
import { runValidation } from '../../validators/runValidation';
import type { ValidationError } from '../../validators';
import { InputGroup } from '../inputGroup/InputGroup';
import { Text, type TextProps } from '../text/Text';
import { Button, type ButtonComponentProps } from '../button/Button';
import { AddCircleOutlineIcon, ArrowBackIcon } from '../../icons';
import { useLatest, useMergedRefs, useStableCallback } from '../../utils/hooks';
import { TagsSuggestions, type RenderSuggestionTagProps, type ResourceTConstraint, type Tag } from './TagsSuggestions';

export type { Tag, ResourceTConstraint, RenderSuggestionTagProps };

export const defaultTagsTranslations = {
  ...defaultBaseTranslations,
  addNew: 'Add new' as React.ReactNode,
  valueNotAddedError: 'You forgot to add tag' as React.ReactNode,
  maxTagsSurpassedError: 'Maximum number of tags surpassed' as React.ReactNode,
  waitingForMoreInputComponent: 'Waiting for more input...' as React.ReactNode,
  suggestionsEmptyComponent: 'No existing tags...' as React.ReactNode,
  suggestionsEmptyAllowNewComponent: 'Type to create...' as React.ReactNode,
};

export type TagsTranslations = Partial<typeof defaultTagsTranslations>;

export interface TagsHandle extends FieldApi {
  input: HTMLInputElement | null;
}

export type TagsProps<IdT extends number | string = number, T extends ResourceTConstraint<IdT> = Tag<IdT>> = Omit<
  FieldProps<TagsTranslations>,
  'touchOn'
> & {
  tagsSuggestionsClassName?: string;
  tags: T[];
  getTagId?: (tag: T) => IdT;
  existingTags?: T[];
  fetchExistingTags?: (text: string, tags: T[]) => Promise<T[]> | undefined;
  fetchExistingTagsDebounceMs?: number;
  fetchExistingTagsDebounceMaxMs?: number;
  fetchExistingTagsDebounceLeading?: boolean;
  fetchExistingTagsDebounceTrailing?: boolean;
  onTagsChanged: (newTags: T[]) => void;
  /** Creates a tag from typed text; resolve to nothing to cancel. */
  onNewTagAdded?: (newTagName: string) => Promise<T | undefined | null>;
  onTagClick?: (tag: T) => void;
  onSuggestionsOpened?: () => void;
  onSuggestionsClosed?: () => void;
  showChips?: boolean;
  allowNew?: boolean;
  addNewOnBlur?: boolean;
  textProps?: TextProps;
  readOnly?: boolean;
  readonlyEmptyPlaceholder?: React.ReactNode;
  maxTags?: number;
  valueNotAddedError?: React.ReactNode;
  maxTagsSurpassedError?: React.ReactNode;
  showSuggestions?: boolean;
  suggestionsLoadingComponent?: React.ReactNode;
  suggestionsEmptyComponent?: React.ReactNode;
  suggestionsEmptyAllowNewComponent?: React.ReactNode;
  waitingForMoreInputComponent?: React.ReactNode;
  /** Wait this long before showing the loading state. */
  loadingDelayMs?: number;
  filterExistingTags?: (text: string, existingTags: T[], selectedTags: T[]) => T[];
  allowSameTagMultipleTimes?: boolean;
  maxSuggestions?: number;
  popperProps?: Partial<PopperProps>;
  minLettersToFetch?: number;
  /** On touch devices, the focused input takes over the screen. */
  mobileVersionEnabled?: boolean;
  isLoading?: boolean;
  closeSuggestionsAfterCreate?: boolean;
  clearInputAfterPick?: boolean;
  closeSuggestionsAfterPick?: boolean;
  focusAfterDeleteClick?: boolean;
  SuggestionTag?: React.ComponentType<RenderSuggestionTagProps<IdT, T>>;
  getName?: (tag: T) => string;
  showTags?: boolean;
  showClearButton?: boolean;
  placeholder?: string;
  tagsPreviewSeparator?: React.ReactNode;
  children?: React.ReactNode;
} & (T extends { id: IdT } ? unknown : { getTagId: (tag: T) => IdT });

type AnyTag = ResourceTConstraint<number | string>;
type AnyTagsProps = TagsProps<number | string, AnyTag>;

const TagLink = React.forwardRef<HTMLAnchorElement, ButtonComponentProps>(function TagLink(
  { buttonProps: _buttonProps, ...rest },
  ref
) {
  return <a ref={ref} {...rest} />;
});

const defaultFilter = (text: string, tags: AnyTag[]) =>
  tags.filter((tag) => (tag as Tag<number>).name?.toLowerCase().startsWith(text));

const isMobileQuery = '(hover: none) and (pointer: coarse)';

const TagsInner = React.forwardRef<TagsHandle, AnyTagsProps>(function Tags(inProps, ref) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = useThemeProps('tags', inProps as TagsProps<any, any>, {
    tags: [] as AnyTag[],
    existingTags: [] as AnyTag[],
    maxTags: 1000,
    onNewTagAdded: (name: string) => Promise.resolve({ name, id: Date.now() } as AnyTag),
    showSuggestions: true,
    suggestionsLoadingComponent: (
      <LinearProgress className="tags-input__suggestions__defaultLoading" />
    ) as React.ReactNode,
    loadingDelayMs: 0,
    filterExistingTags: defaultFilter as (text: string, existing: AnyTag[], selected: AnyTag[]) => AnyTag[],
    maxSuggestions: 5,
    translations: defaultTagsTranslations,
    minLettersToFetch: 0,
    mobileVersionEnabled: true,
    getName: ((tag: AnyTag) => (tag as Tag<number>).name) as (tag: AnyTag) => string,
    showTags: true,
    fetchExistingTagsDebounceMs: 500,
    fetchExistingTagsDebounceMaxMs: Number.MAX_SAFE_INTEGER,
    fetchExistingTagsDebounceLeading: true,
    fetchExistingTagsDebounceTrailing: true,
    showClearButton: true,
  }) as unknown as Required<
    Pick<AnyTagsProps, 'tags' | 'existingTags' | 'maxTags' | 'getName' | 'filterExistingTags'>
  > &
    AnyTagsProps & { translations: typeof defaultTagsTranslations } & Required<
      Pick<
        AnyTagsProps,
        | 'onNewTagAdded'
        | 'maxSuggestions'
        | 'minLettersToFetch'
        | 'loadingDelayMs'
        | 'fetchExistingTagsDebounceMs'
        | 'fetchExistingTagsDebounceMaxMs'
        | 'fetchExistingTagsDebounceLeading'
        | 'fetchExistingTagsDebounceTrailing'
      >
    >;
  const { tags, translations: t } = props;
  const latest = useLatest(props);

  const getKey = (tag: AnyTag) => (tag as Tag<number | string>).id ?? props.getTagId?.(tag);

  const [text, setText] = React.useState('');
  const [textIsFocused, setTextIsFocused] = React.useState(false);
  const [suggestionsVisible, setSuggestionsVisible] = React.useState(false);
  const [preselected, setPreselected] = React.useState<number | undefined>(undefined);
  const [fetchedTags, setFetchedTags] = React.useState<AnyTag[]>([]);
  const [fetching, setFetching] = React.useState(false);

  const isTouchDevice = useMediaQuery(isMobileQuery, { noSsr: true });
  const isMobile = props.mobileVersionEnabled && isTouchDevice;
  const showMobileVersion = isMobile && (textIsFocused || suggestionsVisible);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const suggestionsRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const mergedInputRef = useMergedRefs(inputRef, props.textProps?.inputRef);

  // Validation: the typed text runs the validators; `required` means at least one tag.
  const textValidation = React.useMemo(
    () =>
      runValidation(text, {
        required: props.required && tags.length === 0,
        validators: props.validators,
        customValidators: props.customValidators,
        requiredMessage: t.required,
      }),
    [text, props.required, tags.length, props.validators, props.customValidators, t.required]
  );
  const valueNotAddedError = props.valueNotAddedError ?? t.valueNotAddedError;
  const maxTagsSurpassedError = props.maxTagsSurpassedError ?? t.maxTagsSurpassedError;
  const validation = React.useMemo(() => {
    const errors: ValidationError[] = [];
    if (tags.length < props.maxTags) errors.push(...textValidation.errors);
    if (text !== '' && tags.length === 0 && props.required) errors.push(t.required);
    if (text && props.allowNew && !textIsFocused && valueNotAddedError) errors.push(valueNotAddedError);
    if (props.maxTags < tags.length && maxTagsSurpassedError) errors.push(maxTagsSurpassedError);
    const filtered = errors.filter(Boolean);
    return { isValid: filtered.length === 0, errors: filtered };
  }, [
    tags.length,
    props.maxTags,
    props.required,
    props.allowNew,
    textValidation.errors,
    text,
    textIsFocused,
    valueNotAddedError,
    maxTagsSurpassedError,
    t.required,
  ]);

  const field = useFormField({
    validation,
    name: fieldName(props),
    errors: props.errors,
    ignoreContext: props.ignoreContext,
    defaultTouched: props.defaultTouched,
    disabled: props.disabled,
    showValidation: props.showValidation,
    onErrorsChanged: props.onErrorsChanged,
    focusRef: inputRef,
  });
  const [containerElement, setContainerElement] = React.useState<HTMLDivElement | null>(null);
  const setContainerRef = useMergedRefs<HTMLDivElement>(containerRef, field.containerRef, setContainerElement);

  React.useImperativeHandle(
    ref,
    () => ({
      ...field.api,
      get input() {
        return inputRef.current;
      },
    }),
    [field.api]
  );

  // Fetching suggestions
  const fetchSequence = React.useRef(0);
  const fetchNow = useStableCallback((startsWith: string) => {
    const { fetchExistingTags, minLettersToFetch, loadingDelayMs } = latest.current;
    if (!fetchExistingTags || startsWith.length < minLettersToFetch) return;
    const sequence = ++fetchSequence.current;
    const isCurrent = () => sequence === fetchSequence.current;
    const loadingTimer = setTimeout(() => isCurrent() && setFetching(true), loadingDelayMs);
    const done = () => {
      clearTimeout(loadingTimer);
      if (isCurrent()) setFetching(false);
    };
    const promise = fetchExistingTags(startsWith, latest.current.tags);
    if (!promise) return done();
    promise.then((result) => {
      if (!result) return;
      done();
      if (isCurrent()) setFetchedTags(result);
    }, done);
  });
  const debouncedFetch = React.useMemo(
    () =>
      debounce(fetchNow, props.fetchExistingTagsDebounceMs, {
        maxWait: props.fetchExistingTagsDebounceMaxMs,
        leading: props.fetchExistingTagsDebounceLeading,
        trailing: props.fetchExistingTagsDebounceTrailing,
      }),
    [
      fetchNow,
      props.fetchExistingTagsDebounceMs,
      props.fetchExistingTagsDebounceMaxMs,
      props.fetchExistingTagsDebounceLeading,
      props.fetchExistingTagsDebounceTrailing,
    ]
  );
  React.useEffect(
    () => () => {
      debouncedFetch.cancel();
      fetchSequence.current++;
    },
    [debouncedFetch]
  );
  React.useEffect(() => {
    if (suggestionsVisible) debouncedFetch(text);
  }, [suggestionsVisible, tags, props.existingTags, text, debouncedFetch]);

  const suggestions = React.useMemo(() => {
    const filtered = props.filterExistingTags(text.toLowerCase(), [...props.existingTags, ...fetchedTags], tags);
    return filtered
      .filter((tag) => props.allowSameTagMultipleTimes || !tags.some((selected) => getKey(selected) === getKey(tag)))
      .slice(0, props.maxSuggestions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    text,
    props.existingTags,
    fetchedTags,
    tags,
    props.filterExistingTags,
    props.allowSameTagMultipleTimes,
    props.maxSuggestions,
  ]);

  // Changing tags
  const closeSuggestions = () => {
    setSuggestionsVisible(false);
    setPreselected(undefined);
  };

  const addNewTag = async () => {
    const value = text;
    const newTag = await latest.current.onNewTagAdded(value);
    if (latest.current.closeSuggestionsAfterCreate) setSuggestionsVisible(false);
    if (newTag) latest.current.onTagsChanged([...latest.current.tags, newTag]);
    setText('');
  };

  const pick = (tag: AnyTag, lastSelected: boolean) => {
    const newTags = [...tags, tag];
    props.onTagsChanged(newTags);
    const isMax = newTags.length === props.maxTags;
    if (props.clearInputAfterPick || isMax || lastSelected) setText('');
    const shouldClose = isMax || props.closeSuggestionsAfterCreate || props.closeSuggestionsAfterPick;
    if (shouldClose) setSuggestionsVisible(false);
    setPreselected(undefined);
    if (!shouldClose) inputRef.current?.focus();
  };

  const remove = (tag: AnyTag) => (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    props.onTagsChanged(tags.filter((selected) => getKey(selected) !== getKey(tag)));
    if (props.focusAfterDeleteClick) inputRef.current?.focus();
  };

  const handleClickOutside = useStableCallback((e: MouseEvent | TouchEvent) => {
    const target = e.target as Node;
    const container = containerRef.current;
    if (
      !container ||
      container.querySelector('.tags-input__tag__wrapper')?.contains(target) ||
      container.querySelector('.tags-input__text-input')?.contains(target) ||
      !suggestionsRef.current ||
      suggestionsRef.current.contains(target)
    ) {
      return;
    }
    if (suggestionsVisible) props.onSuggestionsClosed?.();
    closeSuggestions();
    if (props.addNewOnBlur && text) {
      const existing = suggestions.find((s) => props.getName(s) === text);
      if (existing) pick(existing, suggestions.length === 1);
      else if (props.allowNew) void addNewTag();
    }
  });
  React.useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [handleClickOutside]);

  // Moving into the mobile portal remounts the input, so it has to be focused again.
  const refocusTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(refocusTimer.current), []);

  const handleFocus = () => {
    props.onFocus?.();
    field.handleFocus();
    if (!suggestionsVisible) props.onSuggestionsOpened?.();
    setTextIsFocused(true);
    setSuggestionsVisible(true);
    if (isMobile && !showMobileVersion) {
      clearTimeout(refocusTimer.current);
      refocusTimer.current = setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleBlur = () => {
    props.onBlur?.();
    field.handleBlur();
    setTextIsFocused(false);
    setPreselected(undefined);
  };

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    props.textProps?.onKeyDown?.(e);
    if (e.key === 'Tab') closeSuggestions();
    if (e.key === 'Enter' && (text !== '' || preselected !== undefined) && textValidation.errors.length === 0) {
      e.preventDefault();
      e.stopPropagation();
      const existingTag = props.existingTags.find((tag) => props.getName(tag) === text);
      if (preselected !== undefined) {
        props.onTagsChanged([...tags, suggestions[preselected]]);
        setText('');
        setPreselected(undefined);
      } else if (existingTag) {
        props.onTagsChanged([...tags, existingTag]);
        setText('');
      } else if (props.allowNew) {
        await addNewTag();
      }
    }
    if (suggestions.length > 0 && suggestionsVisible) {
      const last = suggestions.length - 1;
      if (e.key === 'ArrowUp') setPreselected((p) => (p === undefined || p === 0 ? last : p - 1));
      else if (e.key === 'ArrowDown') setPreselected((p) => (p === undefined || p === last ? 0 : p + 1));
      else setPreselected(undefined);
    }
  };

  const handleTextChange = (value: string) => {
    setText(value);
    setSuggestionsVisible(true);
  };

  const textProps = props.textProps ?? {};
  const placeholder = props.placeholder || textProps.placeholder;
  const showInput = (!props.maxTags || props.maxTags > tags.length) && !props.readOnly;
  const showAddNew =
    props.allowNew &&
    text !== '' &&
    !props.existingTags.some((tag) => props.getName(tag) === text) &&
    !fetchedTags.some((tag) => props.getName(tag) === text) &&
    textValidation.isValid;

  const leaveMobileButton = showMobileVersion ? (
    <Button
      className="tags-input__leaveMobileTagsButton line-height--0"
      onClick={() => {
        setTextIsFocused(false);
        closeSuggestions();
      }}
      noShadow
      unobtrusive
    >
      <ArrowBackIcon />
    </Button>
  ) : undefined;

  const renderTag = (tag: AnyTag, index: number) => {
    const body = (
      <>
        {props.getName(tag)}
        {!props.readOnly && (
          <Button
            id={props.id ? `${props.id}-tag-${index}` : undefined}
            circular
            blank
            onClick={remove(tag)}
            className="tags-input__tag__removeButton p-0"
            Component={TagLink}
            preventsDefault={false}
          >
            <AddCircleOutlineIcon className="transform-rotate--45" />
          </Button>
        )}
        {index < tags.length - 1 ? props.tagsPreviewSeparator : null}
      </>
    );
    const className = clsx('tags-input__tag', { 'tags-input__tag-chip': props.showChips });
    if (props.onTagClick) {
      return (
        <Button onClick={() => props.onTagClick?.(tag)} small className={className} key={index}>
          {body}
        </Button>
      );
    }
    return (
      <span className={className} key={index}>
        {body}
      </span>
    );
  };

  return (
    <Portal container={typeof document === 'undefined' ? undefined : document.body} disablePortal={!showMobileVersion}>
      <InputGroup title={props.title} tooltip={props.tooltip} className={props.inputGroupClassName}>
        <div
          id={props.id}
          className={clsx('input__base tags-input', field.validationClass, props.className, {
            'tags-input--readOnly': props.readOnly,
            'tags-input--hasPlaceholder': placeholder,
            'tags-input--mobile': showMobileVersion,
          })}
          ref={setContainerRef}
        >
          {showMobileVersion && <div className="tags-input__mobileBackdrop" />}
          {props.showTags && (
            <div className="tags-input__tags__wrapper">
              {!showInput && leaveMobileButton}
              {tags.length > 0 ? (
                <div className="tags-input__tag__wrapper">{tags.map(renderTag)}</div>
              ) : (
                props.readOnly && (
                  <div className="tags-input__tag__wrapper">
                    <div className="tags-input__tag">{props.readonlyEmptyPlaceholder}</div>
                  </div>
                )
              )}
            </div>
          )}
          {props.children}
          {showInput && (
            <div className={clsx('tags-input__text__wrapper', { filled: props.readOnly })}>
              <Text
                showClearButton={props.showClearButton}
                {...textProps}
                placeholder={placeholder}
                id={props.id ? `${props.id}-text-input` : textProps.id}
                inputRef={mergedInputRef}
                required={tags.length > 0 ? false : props.required}
                className={clsx('tags-input__text-input', textProps.className)}
                onKeyDown={handleKeyDown}
                onValueChange={handleTextChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                value={text}
                readOnly={props.readOnly}
                disabled={field.disabled}
                showValidation={false}
                ignoreContext
                validators={props.validators}
                customValidators={props.customValidators}
                before={leaveMobileButton}
              />
              {suggestionsVisible && props.showSuggestions && (
                <TagsSuggestions<number | string, AnyTag>
                  id={props.id ? `${props.id}-text-input` : undefined}
                  className={props.tagsSuggestionsClassName}
                  innerRef={suggestionsRef}
                  anchorEl={containerElement}
                  allowNew={Boolean(props.allowNew)}
                  preselectedSuggestion={preselected}
                  loading={fetching || Boolean(props.isLoading)}
                  LoadingComponent={props.suggestionsLoadingComponent}
                  EmptyComponent={props.suggestionsEmptyComponent ?? t.suggestionsEmptyComponent}
                  EmptyAllowNewComponent={
                    props.suggestionsEmptyAllowNewComponent ?? t.suggestionsEmptyAllowNewComponent
                  }
                  WaitingForMoreInputComponent={props.waitingForMoreInputComponent ?? t.waitingForMoreInputComponent}
                  isWaitingForMoreInput={text.length < props.minLettersToFetch}
                  tags={suggestions}
                  getTagKey={getKey}
                  onSelected={pick}
                  value={text}
                  AddNewTagComponent={
                    showAddNew && (
                      <Button
                        id={props.id ? `${props.id}-add-new-button` : undefined}
                        className="tags-input__suggestion tags-input__add-new"
                        dropdown
                        onClick={() => void addNewTag()}
                      >
                        {t.addNew} "{text}"
                      </Button>
                    )
                  }
                  SuggestionTag={props.SuggestionTag}
                  popperProps={props.popperProps}
                  getName={props.getName}
                  textIsFocused={textIsFocused}
                />
              )}
            </div>
          )}
          <FieldMessages
            errors={field.shownErrors}
            infoText={props.infoText}
            isValid={validation.isValid}
            hidden={props.disabled || props.showValidation === false}
          />
          {props.label && (
            <label
              className={clsx({
                'label--focused':
                  text !== '' || textIsFocused || props.readOnly || tags.length >= props.maxTags || showMobileVersion,
              })}
            >
              <FieldLabel
                label={props.label}
                title={props.title}
                tooltip={props.tooltip}
                tooltipProps={props.tooltipProps}
              />
            </label>
          )}
        </div>
      </InputGroup>
    </Portal>
  );
});

export interface TagsComponent {
  <IdT extends number | string = number, T extends ResourceTConstraint<IdT> = Tag<IdT>>(
    props: TagsProps<IdT, T> & React.RefAttributes<TagsHandle>
  ): React.ReactElement | null;
  displayName?: string;
}

export const Tags = TagsInner as unknown as TagsComponent;

export default Tags;
