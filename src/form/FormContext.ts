import * as React from 'react';
import type { FormSnapshot, FormStore } from './formStore';

export const FormContext = React.createContext<FormStore | undefined>(undefined);

export const useFormStore = () => React.useContext(FormContext);

const emptySnapshot: FormSnapshot = { isValid: true, fields: [], invalidFields: [] };
const noopSubscribe = () => () => {};
const getEmptySnapshot = () => emptySnapshot;

/** The validation state of the nearest Form. Re-renders on every change. */
export function useFormSnapshot(): FormSnapshot {
  const store = useFormStore();
  return React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? getEmptySnapshot,
    store?.getSnapshot ?? getEmptySnapshot
  );
}

/** Whether the nearest Form is valid. Re-renders only when that flips. */
export function useFormIsValid(): boolean {
  const store = useFormStore();
  const getIsValid = () => (store ? store.getSnapshot().isValid : true);
  return React.useSyncExternalStore(store?.subscribe ?? noopSubscribe, getIsValid, getIsValid);
}
