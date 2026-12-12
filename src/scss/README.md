# guestbell-forms styles

## Sass modules (custom theme)

Load the full library and override defaults with `@use … with (...)`:

```scss
@use 'guestbell-forms/scss' with (
  $primary-color: red,
  $link-color: red,
  $input-validation-color: red
);
```

`$link-color` defaults to `$primary-color` when omitted. Set `$primary-color` alone and derived tokens such as `$link-color` pick it up unless you override them explicitly.

### Configurable variables (defaults)

| Variable                               | Default                                             |
| -------------------------------------- | --------------------------------------------------- |
| `$primary-color`                       | `#10bdc7`                                           |
| `$black-color`                         | `black`                                             |
| `$white-color`                         | `white`                                             |
| `$success-color`                       | `#5cb85c`                                           |
| `$info-color`                          | `#a8dadc`                                           |
| `$error-color`                         | `#d9534f`                                           |
| `$warning-color`                       | `#f0ad4e`                                           |
| `$gray-color`                          | `#555555`                                           |
| `$input-bg-color`                      | `white`                                             |
| `$input-divider-color`                 | `lighten(#000, 97.5%)` → `rgb(97.5%, 97.5%, 97.5%)` |
| `$input-border-color`                  | `lighten(#000, 93.5%)` → `rgb(93.5%, 93.5%, 93.5%)` |
| `$input-label-color`                   | `lighten(#000, 60%)` → `rgb(60%, 60%, 60%)`         |
| `$input-text-color`                    | `lighten(#000, 33.5%)` → `rgb(33.5%, 33.5%, 33.5%)` |
| `$input-text-color--white`             | `white`                                             |
| `$link-color`                          | `$primary-color`                                    |
| `$hover-color`                         | `rgba(black, 0.01)`                                 |
| `$input-validation-color`              | `#ff5d5d`                                           |
| `$input-validation-fontsize`           | `12px`                                              |
| `$input-validation-error-bar-color`    | `#ff5d5d`                                           |
| `$input-validation-error-border-color` | `#ffbbbb`                                           |

Partial bundles (they `@use` variables with the same defaults):

- `guestbell-forms/scss/styles` — utilities + tooltip shell styles
- `guestbell-forms/scss/components` — component rules only

## Prebuilt CSS

```scss
@import 'guestbell-forms/styles.css';
```

Or link `node_modules/guestbell-forms/styles.css` in HTML. Uses default variable values; no Sass configuration.
