import * as React from 'react';
import { useIsomorphicLayoutEffect } from './hooks';

/**
 * Observes an element and tracks its `scrollWidth` (replacement for react-cool-dimensions).
 * Returns an `observe` ref callback compatible with v3 BookingCalendar usage.
 */
export function useElementSize<T extends HTMLElement = HTMLDivElement>() {
  const [scrollWidth, setScrollWidth] = React.useState(0);
  const elementRef = React.useRef<T | null>(null);
  const observerRef = React.useRef<ResizeObserver | null>(null);

  const measure = React.useCallback(() => {
    const el = elementRef.current;
    if (el) {
      setScrollWidth(el.scrollWidth);
    }
  }, []);

  const observe = React.useCallback(
    (elem: T | null) => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      elementRef.current = elem;
      if (!elem) {
        return;
      }
      measure();
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      observerRef.current = new ResizeObserver(() => measure());
      observerRef.current.observe(elem);
    },
    [measure]
  );

  useIsomorphicLayoutEffect(() => {
    return () => observerRef.current?.disconnect();
  }, []);

  return { observe, scrollWidth };
}
