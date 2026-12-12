import * as React from 'react';
import clsx from 'clsx';
import { createFormStore, type FieldApi, type FieldValidation, type FormField } from './formStore';
import { FormContext } from './FormContext';
import { useThemeProps } from '../theme/useThemeProps';
import { useIsomorphicLayoutEffect, useLatest, useStableCallback } from '../utils/hooks';

/** Something that isn't a guestbell input but should count towards the form's validity. */
export interface ExtraFormComponent extends FieldValidation {
  api?: Partial<FieldApi>;
}

export interface FormHandle {
  touchAll: () => void;
  unTouchAll: () => void;
  disableAll: () => void;
  enableAll: () => void;
  isValid: () => boolean;
  fields: () => readonly FormField[];
}

export type FormProps = Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & {
  onSubmit?: () => void;
  extraComponents?: Record<string, ExtraFormComponent | undefined>;
  component?: React.ElementType;
  onValidChanged?: (isValid: boolean, invalidFields: readonly FormField[]) => void;
};

function ExtraComponents({ components }: { components: FormProps['extraComponents'] }) {
  const store = React.useContext(FormContext)!;
  const latest = useLatest(components);
  const keys = Object.keys(components ?? {})
    .filter((key) => components![key])
    .join('\u0000');

  useIsomorphicLayoutEffect(() => {
    if (!keys) return;
    const unregister = keys.split('\u0000').map((key) => {
      const { api = {}, ...validation } = latest.current![key]!;
      return store.register(`extra:${key}`, validation, {
        ...api,
        focus: () => latest.current?.[key]?.api?.focus?.(),
        scrollTo: () => latest.current?.[key]?.api?.scrollTo?.(),
      });
    });
    return () => unregister.forEach((fn) => fn());
  }, [store, keys]);

  useIsomorphicLayoutEffect(() => {
    Object.entries(components ?? {}).forEach(([key, component]) => {
      if (component) {
        const { isValid, errors, name } = component;
        store.update(`extra:${key}`, { isValid, errors, name });
      }
    });
  });
  return null;
}

export const Form = React.forwardRef<FormHandle, FormProps>(function Form(inProps, ref) {
  const {
    className,
    onSubmit,
    extraComponents,
    component: Component = 'form',
    onValidChanged,
    children,
    ...rest
  } = useThemeProps('form', inProps);
  const [store] = React.useState(createFormStore);

  React.useImperativeHandle(
    ref,
    () => ({
      touchAll: () => store.forEachApi((api) => api.touch?.()),
      unTouchAll: () => store.forEachApi((api) => api.unTouch?.()),
      disableAll: () => store.forEachApi((api) => api.disable?.()),
      enableAll: () => store.forEachApi((api) => api.enable?.()),
      isValid: () => store.getSnapshot().isValid,
      fields: () => store.getSnapshot().fields,
    }),
    [store]
  );

  const notifyValidChanged = useStableCallback((isValid: boolean, invalidFields: readonly FormField[]) =>
    onValidChanged?.(isValid, invalidFields)
  );
  React.useEffect(() => {
    let wasValid = store.getSnapshot().isValid;
    return store.subscribe(() => {
      const { isValid, invalidFields } = store.getSnapshot();
      if (isValid !== wasValid) {
        wasValid = isValid;
        notifyValidChanged(isValid, invalidFields);
      }
    });
  }, [store, notifyValidChanged]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.();
  };

  return (
    <Component
      {...rest}
      noValidate
      role="form"
      className={clsx('input__form validation-form', className)}
      onSubmit={handleSubmit}
    >
      <FormContext.Provider value={store}>
        <ExtraComponents components={extraComponents} />
        {children}
      </FormContext.Provider>
    </Component>
  );
});
