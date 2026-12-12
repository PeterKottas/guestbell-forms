# Changesets

Every pull request that changes the published package adds a changeset:

```
yarn changeset
```

Pick the bump (patch, minor or major) and describe the change for the changelog. The release workflow collects the
changesets on `master` into a "Version Packages" pull request; merging it publishes to npm.
