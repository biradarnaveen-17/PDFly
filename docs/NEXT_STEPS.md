# Next Steps

## Exact next development task

Implement a dedicated **Organize PDF** workflow for a single document: render page thumbnails, reorder pages with drag-and-drop and keyboard-accessible controls, rotate and remove pages, duplicate pages, then download a newly assembled PDF. PDF Edit now supports direct click-to-select and live-preview replacement of complete selectable text lines on a conservative subset of PDFs, plus separate text/image and outline rectangle/ellipse/line shape overlays. Text reflow, arbitrary cursor-level edits, exact source font preservation, filled shapes, and general-purpose annotation tools remain unsupported.

## Expected files

- Add `src/tools/organize/OrganizeWorkspace.tsx` and route it from `src/App.tsx`.
- Reuse `src/page-order.ts` for page operations and `src/export-pdf.ts` to create the output; add focused helpers/tests for duplication and drag/drop reorder if needed.
- Add synthetic PDF tests for reordering, rotation, removal, duplication, empty documents, and reopening the saved output.
- Update the Organize PDF catalog item in `src/tools.ts` only after every advertised page operation works.
- Update `docs/FEATURE_MATRIX.md`, `docs/IMPLEMENTATION_STATUS.md`, `docs/ARCHITECTURE.md`, and `CHANGELOG.md`.

## Dependencies

`pdf-lib`, PDF.js, React, and Vitest are already installed. No new dependency is required; native HTML drag-and-drop can be used without adding a package.

## Commands and expected result

```powershell
npm test
npm run build
npm audit
```

Synthetic tests should cover page-operation combinations and reopen the saved PDF to verify page count, order, and rotation. The browser should let the user organize a real PDF and download the result without uploading source bytes.

## Current blockers

No user decision, credentials, or external service is needed. Known platform limitation: encrypted PDFs and very large documents may not be processable in-browser.

## Release follow-up

After core organize/convert tools are implemented: add Playwright end-to-end coverage, mobile/accessibility checks, performance optimization for the PDF.js worker/chunk, and static-host deployment guidance. No domain, Oracle VM, SSH material, or public repository is currently configured.
