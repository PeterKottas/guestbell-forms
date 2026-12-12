# Migrating from v3 to v4

v4 rewrites every component as a function component on hooks. Most screens keep working after the import paths change;
this guide lists everything that doesn't, roughly in the order you'll hit it.

## Requirements and packaging

- React 18 or 19 and `@mui/material` 6 or 7 are peer dependencies. `moment`, `@tippy.js/react`, `react-datepicker`,
  `react-onclickoutside`, `react-device-detect` and `react-cool-dimensions` are no longer used.
- The package is ESM only and has no `build/` folder. Import from the root or from a component's entry point:

  | v3                                                                    | v4                                             |
  | --------------------------------------------------------------------- | ---------------------------------------------- |
  | `guestbell-forms/build/components/text`                               | `guestbell-forms/text`                         |
  | `guestbell-forms/build/components/button/Button`                      | `guestbell-forms/button`                       |
  | `guestbell-forms/build/components/form`                               | `guestbell-forms/form`                         |
  | `guestbell-forms/build/components/form/FormContext`                   | `guestbell-forms/form`                         |
  | `guestbell-forms/build/components/themeProvider`, `build/types/Theme` | `guestbell-forms/theme`                        |
  | `guestbell-forms/build/validators/...`                                | `guestbell-forms/validators`                   |
  | `guestbell-forms/build/components/base/input` (`ValidationError`)     | `guestbell-forms/validators`                   |
  | `guestbell-forms/build/components/openingHours/openingHoursDay`       | `guestbell-forms/openingHours/openingHoursDay` |

  Default and named exports of each component are unchanged apart from what's listed below.

## Styles

The Sass sources use the module system. Instead of overriding variables between `@import`s:

```scss
@import '~guestbell-forms/build/scss/variables/colors';
$primary-color: $brand-primary;
@import '~guestbell-forms/build/scss/variables/common';
@import '~guestbell-forms/build/scss/styles/index.scss';
@import '~guestbell-forms/build/scss/components/index.scss';
```

configure the module once:

```scss
@use 'guestbell-forms/scss' with (
  $primary-color: $brand-primary,
  $link-color: $brand-primary
);
```

Or import the compiled `guestbell-forms/styles.css`. Tooltips are styled by `.guestbell-tooltip` and
`.guestbell-tooltip--validation`; the ripple by `.guestbell-ripple` and `.guestbell-ripple__wave`. Other class names are
unchanged.

## Defaults and translations

`defaultProps` are gone. Anything that was set by mutating `Component.defaultProps` moves to `ThemeProvider`:

```tsx
// v3
Button.defaultProps = { ...Button.defaultProps, disableAfterClickMs: 0 };
Tags.defaultProps = { clearInputAfterPick: true, translations: { addNew: t('add') } };

// v4
<ThemeProvider
  theme={{
    overrides: {
      button: { props: { disableAfterClickMs: 0 } },
      tags: { props: { clearInputAfterPick: true, translations: { addNew: t('add') } } },
    },
  }}
>
```

Props passed to a component win over the theme, and `translations` merge key by key, so a component can override one
string. The `theme` prop on individual components and `withThemeContext` are removed. `Submit` translations are `hangOn`
and `needsFixing` only; it has no `required` key.

## Value callbacks

`onChange` is now the plain native event. The value and its validity come from `onValueChange`:

| Component                   | v3                            | v4                                                  |
| --------------------------- | ----------------------------- | --------------------------------------------------- |
| Text, TextArea, Select      | `onChange(e, isValid)`        | `onChange(e)` and `onValueChange(value, isValid)`   |
| Checkbox                    | `onChecked(e)`                | unchanged, plus `onCheckedChange(checked, isValid)` |
| Radio                       | `onChecked(value)` (required) | `onValueChange(value)`, `onChange(e)`               |
| NumberInput, Time, TimeSpan | —                             | `onValueChange(value, isValid)` added               |
| InputHeader                 | `onChange(collapsed)`         | `onCollapsedChange(collapsed)`                      |

A handler that only reads `e.target.value` keeps working; one that uses the second `isValid` argument must move to
`onValueChange`. TypeScript flags those.

## Refs

Refs return small handles instead of class instances, and the `*Raw` exports are gone:

| v3 ref type      | v4 handle           | Members                                                                  |
| ---------------- | ------------------- | ------------------------------------------------------------------------ |
| `TextRaw`        | `TextHandle`        | `focus`, `touch`, `unTouch`, `enable`, `disable`, `scrollTo`, `input`    |
| `SelectRaw`      | `SelectHandle`      | the same, with `select`                                                  |
| `TagsRaw<Id, T>` | `TagsHandle`        | the same, with `input` (not generic)                                     |
| `InputHeaderRaw` | `InputHeaderHandle` | `expand`, `collapse`, `toggle`                                           |
| `Form` instance  | `FormHandle`        | `touchAll`, `unTouchAll`, `disableAll`, `enableAll`, `isValid`, `fields` |

`enableComponent`/`disableComponent` are now `enable`/`disable`, and the form's `disableComponents`/`enableComponents`
are `disableAll`/`enableAll`. `TextArea` and `Select` take `inputRef` as a normal ref instead of a callback.

## Form

- `extraComponents` entries are flat: `{ isValid, errors, name, api }` instead of
  `{ validation: { isValid, errors, name }, componentApi }`. The `ComponentsDict` type is gone; use
  `FormProps['extraComponents']`.
- `onValidChanged(isValid, invalidFields)` receives the invalid fields instead of v3's component states.
- A custom `FormValidationSummary` component receives `invalidFields` instead of `componentsWithErrors`.
- `withFormContext`, `withFormValidationContext`, `FormContextProvider` and the context state types are replaced by
  `useFormStore`, `useFormSnapshot`, `useFormIsValid` and, for custom fields, `useFormField`.
- The form always renders with native `noValidate`. The `noValidate` prop on fields did nothing in v3 and is removed.

## Components

- **Button**: unknown props are no longer forwarded to the element, only `aria-*`, `data-*` and `title`.
  `tooltipProps` are MUI `Tooltip` props instead of Tippy's. A disabled button is never natively disabled; it gets
  `guestbell-btn--disabled`, `aria-disabled` and `tabIndex=-1`, so its tooltip still opens.
- **Checkbox**: the unused `type` prop is removed. `onClick` is new and receives clicks on the box and its label, for
  example to stop them reaching a clickable table row (v3 accepted `onClick` and ignored it).
- **Radio**: a required radio now validates its `result`.
- **Text, TextArea**: `mask` and `reverse` are removed. `Text`'s `type` accepts any input type.
- **Select**: `values`, `selectedValues` and the `filterExisting` arguments are `readonly` arrays.
- **Tags**: `disabled` is forwarded to the inner input and `clearInputAfterPick` works. Validation counts required as at
  least one tag. `onNewTagAdded` may resolve to `undefined` or `null` to cancel. `touchOn` isn't a Tags prop.
- **Money**: a required Money field needs filled amounts, not just a row.
- **InputHeader**: `showExpandAll` now renders "Expand all" and "Collapse all" (v3 never rendered them), so remove the
  prop where you don't want them; it defaults to off. Their text
  comes from `translations.expandAll` and `translations.collapseAll`. `collapsed` with `onCollapsedChange` makes the
  header controlled.
- **InputGroup** no longer registers with the form.
- **OpeningHoursSpecial** uses a native date input; the `DateInput` export is removed.
- **Validators**: the URL validator's regular expression was fixed and accepts URLs v3 wrongly rejected.

## Dates and durations

moment is replaced by dayjs, which the package re-exports with the plugins it needs:

```ts
import { dayjs, stepMs, type Duration } from 'guestbell-forms';
```

- `Time`, `TimeSpan` and the opening-hours `opens`/`closes` take a dayjs `Duration`
  (`dayjs.duration(1, 'hour')` instead of `moment.duration(1, 'hour')`). Convert existing moment durations with
  `dayjs.duration(m.asMilliseconds())`.
- `BookingCalendar` and its parts take `Date` wherever they took a `Moment` (`from`, `till`, items, `getMoment`, range
  and selection callbacks), and steps are milliseconds: `step={stepMs(1, 'day')}`, including `gridAvailableSteps` and
  zoom levels. Intervals that only touch no longer count as overlapping.
- The BookingCalendar date picker is an MUI popover with two native date inputs instead of react-datepicker.
