# Architecture

## Runtime shape

```text
Browser URL
  └── React Router
      ├── /            Landing page + file drop/browse entry
      ├── /tools       Searchable, categorized tool catalog
      ├── /tools/merge Merge workspace
      │                    ├── File objects -> ArrayBuffer in memory
      │                    ├── PDF.js -> page previews (bundled worker)
      │                    └── pdf-lib -> ordered/rotated page copies -> download
      ├── /tools/split Split workspace
      │                    ├── One selected PDF -> in-memory PDFDocument
      │                    ├── Ranges (`1-3, 5; 6-8`) or equal page groups
      │                    └── pdf-lib -> separate output PDFs -> individual downloads
      ├── /tools/extract Extract workspace
      │                    ├── One selected PDF -> PDF.js page thumbnails + pdf-lib document
      │                    ├── Visually selected page numbers -> source-order selection
      │                    └── shared split output engine -> one downloadable PDF
      └── /tools/edit Edit workspace
                           ├── One selected PDF -> PDF.js page preview + in-memory text replacements/overlays
                           ├── On demand: MuPDF.js structured text -> selectable line hit targets
                           ├── Line input -> MuPDF redaction removes original text glyphs
                           ├── Same export engine -> PDF.js live page preview
                           └── pdf-lib -> replacement text + separate overlays -> new PDF
```

The production output is a static Vite build. Merge, Split, Extract, and Edit workspaces are lazy-loaded, keeping their PDF-processing code out of the landing and catalog chunks. The ~10.4 MB MuPDF.js WebAssembly asset is additionally loaded only when the user asks to inspect existing text. There is no application server, database, PDF upload API, analytics integration, or remote processing service.

## Merge data flow

1. The file picker or drop target supplies `File` objects to the merge route. The landing page can pass selected files through React Router's transient navigation state.
2. The workspace filters for PDF MIME type or `.pdf` extension, reads each accepted file once, and asks PDF.js to parse it. Malformed files produce an explicit status error.
3. For each page it stores a stable page reference: source document ID, one-based source page number, and additional rotation. It does not rasterize all pages up front.
4. PDF.js renders a thumbnail to a canvas when each page card mounts.
5. `page-order.ts` handles immutable reordering and 90-degree rotation state. Removing a card changes only the proposed output sequence.
6. `export-pdf.ts` loads each source into pdf-lib once, copies pages in their current sequence, applies added rotation, and saves a new PDF. The source file is not modified.
7. The result is downloaded under `pdfly-merged.pdf`. Its object URL is revoked after download; PDF.js documents are destroyed when the workspace unmounts.

## State and module boundaries

React local state owns the current route's source documents, page references, status, and busy flag. This keeps ownership near the merge workspace; a global state library would add complexity without a current cross-tool use case.

Page ordering and export live in engine-oriented modules so their behavior can be tested without mounting the UI. `tools.ts` describes catalog cards and exposes only actual workflows as links.

The split workspace loads one source PDF into pdf-lib, validates page selections using `page-ranges.ts`, and creates independent outputs with `split-pdf.ts`. Commas combine pages/ranges within one output; semicolons start a new output. Equal-size splitting makes sequential groups and leaves any final remainder as a smaller last file. The UI offers each file individually rather than triggering multiple unsolicited downloads.

The extract workspace renders each page to a PDF.js thumbnail and exposes accessible checkboxes. `createExtractPdf` sorts the selected page numbers into source order and delegates output generation to `createSplitPdfs`; only one new PDF is offered for download. Selection changes discard any prior generated output.

The Edit workspace displays one PDF.js page at a time and stores overlay bounds as fractions of the displayed page. Pointer dragging moves an overlay; its corner handle resizes it. New text and image overlays expose text styling controls; rectangle, ellipse, and line vector overlays expose stroke color and width. All overlays are appended above existing page content and do not alter it. When requested, `inspectExistingText` uses MuPDF.js structured text to list complete selectable lines with their page bounds; those bounds become direct click targets on the rendered page as well as accessible entries in the side panel. Editing a line updates the replacement state and regenerates a temporary PDF with `createEditedPdf`, which PDF.js renders as the live page preview. Download invokes the same export function with those replacements plus the separate overlays. Existing-text editing is restricted to unrotated, uncropped pages; each replacement redacts the original line bounds in MuPDF, saves the changed PDF, and uses pdf-lib to write replacement text in approximately matching size and face. Redaction uses text-removal mode without black fill and leaves images/line art unchanged. The editor remains whole-line based, not arbitrary cursor-level editing.

## Privacy and trust boundaries

All supported PDF operations happen in the user's browser. No document content is transmitted, persisted, or included in app telemetry. Split output bytes remain in component state until downloaded or leaving the route. The app uses system fonts and bundled dependencies; it does not request external fonts.

The PDF parser handles untrusted input. The app does not execute file contents; it relies on PDF.js/pdf-lib parsing behavior. File names are rendered as text, not HTML. No server path or path-based file write exists.

## Limitations

- PDF source bytes and parsed document structures remain in memory while the workspace is open.
- All page references are rendered as cards, without virtualization; very large PDFs can burden the UI.
- There is no maximum input size or cancellation control.
- Split has no ZIP export or visual page-thumbnail selector; page ranges and individual output buttons are available. Extract provides visual selection but does not support page reordering.
- New Edit overlays support text, PNG/JPEG images, and outline rectangle/ellipse/line shapes; overlays do not modify existing page elements. Filled shapes, freehand drawing, custom fonts, and rich text are not available.
- Existing-text editing replaces complete selectable lines only. It does not reflow paragraphs, preserve exact embedded fonts/colors, handle scans/outlined text, or support rotated/cropped pages. Replacement text may be shrunk to fit; glyph overlap or unusual page content may make safe replacement unavailable. MuPDF.js is AGPL-3.0-or-later; its WASM payload is about 10.4 MB before compression.
- Password-protected/encrypted PDFs, damaged PDFs, and unsupported PDF features may fail.
- Output can differ in internal structure from source files; these operations are not lossless preservation of every PDF feature.
- The PDF.js worker remains a large ~1.38 MB asset. The current initial app, merge, split, and shared dependency chunks are each below Vite's 500 kB JavaScript chunk advisory; further worker-size optimization is future work.
- pdf-lib creates the output on the main thread; a sufficiently large merge may temporarily affect UI responsiveness.
