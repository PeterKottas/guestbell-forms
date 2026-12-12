import * as React from 'react';

export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

/**
 * A ref that holds the latest committed value, for effects and event handlers.
 * Layout effects declared after this one already see the new value.
 */
export function useLatest<T>(value: T): { readonly current: T } {
  const ref = React.useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** A callback with a stable identity that always calls the latest closure. */
export function useStableCallback<A extends unknown[], R>(callback: (...args: A) => R): (...args: A) => R {
  const ref = useLatest(callback);
  return React.useCallback((...args: A) => ref.current(...args), [ref]);
}

/**
 * The last non-empty list, so messages can fade out instead of disappearing
 * the moment they become empty.
 */
export function useLastNonEmpty<T>(items: readonly T[]): readonly T[] {
  const [last, setLast] = React.useState(items);
  if (items.length > 0 && !sameItems(items, last)) setLast(items);
  return items.length > 0 ? items : last;
}

const sameItems = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((item, i) => Object.is(item, b[i]));

export function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as React.MutableRefObject<T | null>).current = value;
}

export function useMergedRefs<T>(...refs: (React.Ref<T> | undefined)[]): React.RefCallback<T> {
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  return React.useCallback((value: T | null) => refs.forEach((ref) => setRef(ref, value)), refs);
}
