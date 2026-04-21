# /release-prep

Prepare release artifacts without publishing.

## Steps
1. Bump version in `package.json`.
2. Update changelog entries.
3. Run `/build-check`.
4. Ensure output exists in `dist/`.
5. Do not run `npm publish`.
