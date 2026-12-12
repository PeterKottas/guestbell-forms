import * as React from 'react';
import { ThemeContext, type ThemeableComponents } from './ThemeContext';

type WithTranslations = { translations?: object };

function assignDefined<T extends object>(target: T, source: object | undefined) {
  if (!source) return target;
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) (target as Record<string, unknown>)[key] = value;
  }
  return target;
}

/**
 * Resolves a component's props: built-in defaults, then the theme's props for
 * that component, then the props passed in. Undefined props don't override,
 * and translations merge key by key.
 */
export type WithDefaults<P, D> = Omit<P, keyof D> & {
  [Key in keyof D & keyof P]-?: NonNullable<P[Key]>;
};

export function useThemeProps<
  K extends keyof ThemeableComponents,
  P extends object,
  D extends Partial<P> = Record<never, never>,
>(name: K, props: P, defaults?: D): WithDefaults<P, D> {
  const theme = React.useContext(ThemeContext);
  const themed = theme?.overrides?.[name]?.props as Partial<P> | undefined;
  const merged = assignDefined(assignDefined({ ...defaults } as WithDefaults<P, D>, themed), props);
  const translations = [defaults, themed, props]
    .map((source) => (source as WithTranslations | undefined)?.translations)
    .filter(Boolean);
  if (translations.length > 0) {
    (merged as WithTranslations).translations = Object.assign({}, ...translations);
  }
  return merged;
}
