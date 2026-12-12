import { expect } from 'vitest';

// Buttons never get the native disabled attribute, so tooltips on them keep
// receiving pointer events. They are disabled by class and ignore clicks.
export const expectButtonDisabled = (button: HTMLElement) => expect(button).toHaveClass('guestbell-btn--disabled');

export const expectButtonEnabled = (button: HTMLElement) => expect(button).not.toHaveClass('guestbell-btn--disabled');
