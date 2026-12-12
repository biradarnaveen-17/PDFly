# PDFly

**Every PDF tool. Free for everyone.**

PDFly is an original, open-source PDF toolkit designed to process supported documents in your browser. This fresh project is at its first product milestone: a responsive landing page and tool catalog, plus working local Merge, Split, Extract, and Edit PDF workspaces. Future tools are listed as planned and are not presented as functional.

## Available now

- **Merge PDF:** add multiple PDFs, preview pages, reorder them, rotate pages, remove pages from the output, and download a new merged PDF.
- **Split PDF:** select page ranges for separate outputs, extract chosen pages into one PDF, or split into equal-size page groups. Download each result individually.
- **Extract PDF pages:** select page previews visually and download those pages in source order as one new PDF.
- **Edit PDF:** replace complete lines of selectable text on supported pages, or separately add and move/resize text, PNG/JPEG images, and outline rectangle/ellipse/line shapes. Text overlays include size, color, and alignment controls; shapes include stroke color and width. Existing-text replacement removes the original glyphs before writing the replacement; overlays do not alter existing content.
- **Privacy-first processing:** PDF previews and output creation run in the browser using PDF.js, pdf-lib, and on-demand MuPDF.js text editing. Source files are not uploaded or overwritten.
- **Responsive landing page and searchable tool catalog:** planned tools are labeled and are not clickable workflows.

The page ordering, rotation, and removal controls are part of the merge workspace; there is no dedicated Organize tool yet. Split outputs are downloaded individually; ZIP export is not implemented. Extract supports selection, not page reordering. The product vision is broader than this release. See [the feature matrix](docs/FEATURE_MATRIX.md) and [the roadmap](ROADMAP.md).

## Screenshots

Screenshots have not yet been captured for this initial milestone.

## Technology

- React, TypeScript (strict mode), Vite, Tailwind CSS, and React Router
- PDF.js (`pdfjs-dist`) for local PDF rendering and page previews
- pdf-lib for combining and writing PDF pages and replacement text
- MuPDF.js for supported existing-text extraction and destructive redaction; its ~10.4 MB WebAssembly file (~4.8 MB gzip) loads only when requested
- Vitest for page-operation and generated-PDF tests
- Lucide React for icons

No hosted PDF API, paid SDK, account system, analytics integration, or document upload service is used. UI state is local to the relevant route; a global state library is not needed for this milestone.

## Requirements

- Node.js 22.12+ (or Node.js 24+)
- npm
- A modern browser with JavaScript, Web Workers, and Canvas support

## Local development

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. For Merge PDF, choose multiple files, arrange or adjust their pages, then select **Save merged PDF**. For Split PDF, open **All tools**, choose one PDF, and enter page ranges (`1-3, 5; 6-8` creates two output files) or choose an equal page-group size. For Extract PDF pages, choose one PDF, select thumbnails, and download the selected pages as one file. For Edit PDF, choose **Select existing text**, click a highlighted text line on the rendered page, and edit it in the side panel; the PDF preview regenerates with the replacement before download. You can also add text, images, or outline shapes and adjust their available formatting controls. Existing-text editing is limited to uncropped, unrotated text PDFs; replacement styling is approximated and long text may be shrunk to fit. Source files remain unchanged.

## Tests and production build

```powershell
npm test
npm run build
npm audit
```

`npm run build` runs the TypeScript project build before creating `dist/`. Tests generate synthetic PDFs in memory and reopen the output to check page operations, page count, text extraction and visible replacement, and unsupported-page rejection.

## Architecture

The React application has `/` (landing page), `/tools` (searchable categorized catalog), `/tools/merge`, `/tools/split`, `/tools/extract`, and `/tools/edit`. PDF workspaces are lazy-loaded. Merge uses PDF.js previews and pdf-lib output; Split uses pdf-lib to create a PDF per selected range or equal-size group; Extract provides PDF.js page previews and a visual selector; Edit combines PDF.js previews, MuPDF.js structured text extraction and redaction, and pdf-lib replacement text and overlay output for text, images, and vector shapes. `src/export-pdf.ts`, `src/tools/split/`, `src/tools/extract/`, and `src/tools/edit/` keep PDF transformations outside the UI.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the processing flow and known limits.

## Privacy and security

The Merge, Split, Extract, and Edit workflows read user-selected files into browser memory. PDF.js renders Merge, Extract, and Edit page previews; pdf-lib produces new downloads. When the user requests existing-text editing, MuPDF.js WebAssembly is loaded from the app and removes selected glyphs locally before replacements are written. No document bytes or extracted text are sent to a server or analytics. Temporary object URLs are revoked after download, and PDF.js documents are destroyed when their workspace is unmounted.

Existing-text replacement is line-based, not universal in-place editing: it supports selectable text on unrotated, uncropped pages; it does not reflow paragraphs, preserve exact embedded fonts/colors, edit scanned or outlined text, or guarantee nearby overlapping content is untouched. Encrypted files, malformed documents, very large files, browser memory ceilings, and unsupported PDF structures may fail. Read [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md) before relying on PDFly for sensitive or mission-critical documents.

## Deployment

The current milestone is a static Vite application and can be built with `npm run build`. No production domain, VM, Nginx configuration, deployment script, or live deployment has been set up. Oracle Cloud deployment preparation is tracked for a later release; see [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md).

## License and dependencies

PDFly is licensed under the GNU AGPL-3.0-or-later. MuPDF.js 1.28.6 is also AGPL-3.0-or-later; its source and WebAssembly are part of the browser application, so the project uses the compatible copyleft license and includes the required license notice. Other direct dependencies include MIT, Apache-2.0, and ISC licensed projects. This is not a generated inventory of every transitive package. Run `npm audit` for known security advisories.

Contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). The project does not yet have a configured public repository URL or a dedicated security-contact address.
