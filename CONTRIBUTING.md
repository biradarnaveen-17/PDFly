# Contributing

PDFly is a fresh, community-oriented project. Contributions should preserve its free, open-source, privacy-first goals and clearly distinguish working tools from planned work.

## Local setup

Use Node.js 22.12+ or 24+, then run:

```powershell
npm install
npm test
npm run build
```

## Development guidelines

- Keep document processing local unless a future operation explicitly requires a server and has a reviewed privacy design.
- Keep PDF engine logic separate from React components.
- Use strict TypeScript and handle invalid, encrypted, or unsupported input explicitly.
- Do not add a visible tool action unless it works; planned tools belong in the catalog as clearly labeled non-interactive cards.
- Add focused tests for meaningful PDF behavior, using synthetic documents rather than private files.
- Update `docs/FEATURE_MATRIX.md`, `docs/IMPLEMENTATION_STATUS.md`, and `docs/NEXT_STEPS.md` when feature status or the next milestone changes.
- Check third-party licenses and advisories before adding dependencies.

There is no public repository URL, issue template, or configured contributor contact yet. Once the project is published, use its GitHub issue and pull request workflows.
