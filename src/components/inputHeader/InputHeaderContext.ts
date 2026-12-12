import * as React from 'react';

export interface InputHeaderHandle {
  expand: () => void;
  collapse: () => void;
  toggle: () => void;
}

export interface InputHeaderEntry {
  api: InputHeaderHandle;
  collapsible: boolean;
  collapsed: boolean;
}

/** What a header offers the headers nested inside it, so it can expand or collapse them all. */
export interface InputHeaderRegistry {
  set: (id: string, entry: InputHeaderEntry) => void;
  remove: (id: string) => void;
}

export const InputHeaderContext = React.createContext<InputHeaderRegistry | undefined>(undefined);
