# Implementation Status

## Current milestone

Current milestone: application foundation, responsive landing page, searchable tool dashboard, and four local PDF operations (Merge, Split, Extract, and Edit PDF).

## Completed and verified

- React/TypeScript/Vite/Tailwind foundation; TypeScript build succeeds.
- Responsive landing page and categorized searchable tool catalog.
- Merge PDF: choose/drop multiple PDFs, page previews, reorder, rotate, remove, and save a new combined PDF locally. Synthetic files were loaded through the landing-page upload handoff in a browser; order/rotation/removal, a generated `%PDF-` download, and invalid-file feedback were checked.
- Split PDF: one local file, semicolon-separated output groups with comma/range page selection, individual page extraction, equal-size page groups, validation, separate output cards, and individual downloads.
- Extract PDF Pages: choose one local PDF, select page thumbnails individually or all at once, and download one new PDF in source-page order.
- Edit PDF: open and preview a local PDF, enable existing-text selection, click a selectable line on the rendered page, and edit it in the side panel. Changes regenerate a local PDF.js page preview through the same `createEditedPdf` replacement engine used for saving. Also add/move/resize text, PNG/JPEG image, and outline rectangle/ellipse/line overlays separately. Text has size, color, and alignment controls; shapes have stroke color and width controls.
- Twenty-five focused tests in seven files cover page operations, file validation, range parsing, equal groups, reopened outputs, overlay resources, visible rasterized shapes, and existing-text replacement visibility/extraction/page count plus unsupported rotated/cropped pages.
- `npm audit` passed with zero known dependency advisories after adding MuPDF.js 1.28.6.
- Direct dependency license check recorded in README.

## Implemented and browser-checked, but not separate tools

- Page-level order, rotation, and removal controls within the merge tool. They do not yet constitute standalone Organize, Rotate, or Remove tools.
- Landing-page file selection hands files to the merge workspace; a two-file synthetic run produced a downloadable PDF.
- Responsive styles and mobile navigation exist; cross-device visual/accessibility testing is not complete.

## Not started

- Dedicated Organize PDF tool.
- JPG/PNG conversion, OCR, compression, repair, general-purpose annotations, forms, general-purpose area redaction, document security, comparisons, AI, filled shapes/custom fonts/rich text, and other catalog entries.
- Playwright / full end-to-end suite.
- Oracle Cloud deployment configuration, Nginx, HTTPS, and production security headers.
- Public repository, remote Git history, live deployment, screenshots, issue tracker, or security contact.

## Latest checks

- `npm test`: passed, 25 tests in 7 files. Existing-text replacement rasterizes the output to verify visible text, uses PDF.js extraction to verify the old text is absent, preserves unrelated text and page count, and reopens the output. Shape tests verify visible raster output for rectangle, ellipse, and line overlays. Rotated/cropped text-replacement pages are rejected.
- `npm run build`: passed (TypeScript plus Vite production build). MuPDF.js is a separate dynamic chunk; the WASM asset is about 10.4 MB raw / 4.8 MB gzip and is requested only when users load existing text. Vite reports two Node-only import externalization notices from MuPDF; the browser path was verified.
- `npm audit`: passed with zero vulnerabilities.
- Browser flow: The running Vite app loaded a synthetic one-page PDF, extracted two existing lines through MuPDF, queued a replacement, and downloaded a valid `%PDF-` output. Re-uploading that output in the app showed `Revised Title`, kept `Keep this sentence`, and no longer showed `Original Title`.
- Shape browser flow: Added a rectangle, ellipse, and line to the same synthetic PDF alongside the existing-text replacement, downloaded/reopened it, and confirmed the replacement text and preserved text through text extraction; the reopened page visibly rendered all three outline shapes.
- Live text-edit browser flow: Clicked an existing text line directly on the rendered page, typed a replacement, waited for the generated-PDF preview to update, then downloaded and reopened the same output. The visible page and reopened output both showed the replacement and retained unrelated text; the old line was absent.
- Git status: unavailable because the project folder has no `.git` directory.

## Known issues and limits

- There is no page virtualization or size limit; large PDFs may consume substantial browser memory.
- The PDF.js worker is about 1.38 MB; MuPDF.js adds a 10.4 MB WASM asset (~4.8 MB gzip) on the Edit route, fetched only when existing-text extraction is requested.
- Split downloads are individual files; there is no ZIP bundling or preview of each split output.
- Encrypted PDFs may not open; corrupted and unusual documents can fail in PDF.js/pdf-lib.
- There is no cancellation or page virtualization; Split still uses range entry rather than visual page selection.
- No generated browser preview persists after closing the tab.
- Existing-text editing replaces one complete selectable line at a time and is limited to unrotated, uncropped pages. It does not reflow paragraphs, preserve exact embedded fonts/colors, edit scanned/outlined text, or guarantee safety where text bounds overlap. Replacement styles use approximate built-in fonts and long text shrinks to fit or is rejected.
- Existing-text selection hit targets are available only after choosing **Select existing text** and loading selectable line geometry for the current page; they do not enable arbitrary cursor editing or scanned/outlined text editing. A generated PDF preview is recalculated after input settles; saving is disabled while it is updating or if preview generation reports an unsupported replacement.
- Text/image/vector-shape overlays remain separate and do not remove underlying content. Only outline rectangle, ellipse, and line shapes are available; filled shapes, freehand drawing, custom fonts, and rich text are not supported.
- MuPDF.js is AGPL-3.0-or-later; the project license and in-app license page were updated to reflect that copyleft dependency.
- Tool catalog entries other than Merge PDF, Split PDF, Extract PDF Pages, and Edit PDF are planned or partial, as listed in the feature matrix.
- Mobile viewport and accessibility behavior have not been independently audited.
- No production deployment target or server-side engine exists.
