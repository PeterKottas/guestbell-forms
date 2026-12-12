# GuestBell forms

React form controls with validation that needs no wiring: every field inside a `<Form>` registers itself, and submit
buttons enable and disable themselves as the form becomes valid or invalid. Written in TypeScript, built on hooks.

[Storybook](https://peterkottas.github.io/guestbell-forms/) shows every component.

Upgrading from v3? Read [MIGRATION.md](./MIGRATION.md).

## Installation

```
npm install guestbell-forms @mui/material @emotion/react @emotion/styled
```

React 18 or 19 and MUI 6 or 7 are peer dependencies; MUI provides the tooltips, popovers and media queries. The package
is ESM only.

## Usage

```tsx
import { Form, Submit, Text, Select, type IBaseValidator } from 'guestbell-forms';
import 'guestbell-forms/styles.css';

const ageValidator: IBaseValidator = {
  Validate(value, _isRequired, addError) {
    const age = Number(value);
    if (Number.isNaN(age)) {
      addError('Invalid age');
      return false;
    }
    if (age < 0 || age > 122) {
      addError('Really?');
      return false;
    }
    return true;
  },
};

export function SignUp() {
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [gender, setGender] = React.useState('');
  const [age, setAge] = React.useState('');

  return (
    <Form onSubmit={save}>
      <Text required label="Username" value={name} onValueChange={setName} />
      <Text required validators={['email']} label="Email" value={email} onValueChange={setEmail} />
      <Select
        required
        label="Gender"
        values={[
          { value: 'M', label: 'Male' },
          { value: 'F', label: 'Female' },
        ]}
        value={gender}
        onValueChange={setGender}
      />
      <Text customValidators={[ageValidator]} label="Age (optional)" value={age} onValueChange={setAge} />
      <Submit onClick={save}>Sign up</Submit>
    </Form>
  );
}
```

- Value callbacks receive the value first and whether it is valid: `onValueChange(value, isValid)`. `onChange` is the
  native change event.
- Built-in validators are `email`, `number`, `latitude`, `longitude` and `url`; custom ones implement `IBaseValidator`.
- Refs return small handles, for example `TextHandle` has `touch()`, `focus()`, `scrollTo()` and the `input` element.

### Imports

Import from the root, or from a component's own entry point to load only that component:

```ts
import { Text } from 'guestbell-forms';
import { Text } from 'guestbell-forms/text';
import { Form, useFormField } from 'guestbell-forms/form';
import { EmailValidator } from 'guestbell-forms/validators';
import { ThemeProvider } from 'guestbell-forms/theme';
```

### Defaults and translations

Defaults for any component, including its translations, come from `ThemeProvider`. Props passed to a component win:

```tsx
import { ThemeProvider } from 'guestbell-forms';

<ThemeProvider
  theme={{
    overrides: {
      button: { props: { circular: true, noRipples: true } },
      text: { props: { translations: { required: 'Povinné pole' } } },
    },
  }}
>
  <App />
</ThemeProvider>;
```

### Styles

Either import the compiled CSS once:

```ts
import 'guestbell-forms/styles.css';
```

or compile the Sass sources with your own variables:

```scss
@use 'guestbell-forms/scss' with (
  $primary-color: #4a90e2,
  $error-color: #c62828
);
```

The variables are listed in [src/scss/README.md](./src/scss/README.md).

### Custom fields

`useFormField` registers any control with the surrounding form:

```tsx
import { useFormField } from 'guestbell-forms/form';

function Rating({ value, onValueChange, required }: RatingProps) {
  const validation = { isValid: !required || value > 0, errors: required && !value ? ['Pick a rating'] : [] };
  const { containerRef, handleFocus, handleBlur, shownErrors } = useFormField({ validation, name: 'Rating' });
  // ...
}
```

## Development

```
yarn install
yarn dev          # Storybook on http://localhost:6006
yarn test         # Vitest
yarn lint
yarn typecheck
yarn build        # dist/ plus publint and attw checks
```

Every change to the published package needs a changeset (`yarn changeset`). Merging to `master` opens or updates a
"Version Packages" pull request; merging that one publishes to npm with provenance and creates the GitHub release.
Storybook deploys to GitHub Pages on every push to `master`.

One-time repository setup:

- On npmjs.com, add this repository's `release.yml` workflow as a trusted publisher for `guestbell-forms`. No npm token
  is stored in GitHub.
- In Settings, Pages, set the source to "GitHub Actions".
- In Settings, Actions, General, allow GitHub Actions to create pull requests.

## Created and sponsored by

- [GuestBell](https://guestbell.com/) - Customer centric online POS for Hotels and short terms stays.

## License

MIT
