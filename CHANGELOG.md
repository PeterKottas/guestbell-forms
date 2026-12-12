# guestbell-forms

## 4.0.0

### Major Changes

- fe7b03f: Rewrite on modern React: every component is a function component built on hooks, the form state lives in an external
  store read with `useSyncExternalStore`, and defaults and translations come from `ThemeProvider` instead of mutable
  `defaultProps`. Value-first callbacks (`onValueChange`), typed ref handles, dayjs instead of moment, MUI tooltips,
  ESM only with per-component subpath exports, and the Sass module system. Supports React 18 and 19 and MUI 6 and 7.
  See `MIGRATION.md` for every breaking change.
