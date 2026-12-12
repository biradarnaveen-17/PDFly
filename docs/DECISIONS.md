# Decisions

## 1. Treat this folder as a new project

**Decision:** Build PDFly from scratch in the empty Desktop folder.

**Reason:** The folder contained no source, documentation, Git metadata, or previous copy. No prior implementation or Git status can be preserved or inferred.

## 2. Deliver a phased first milestone

**Decision:** Implement the React/TypeScript/Vite/Tailwind foundation, responsive landing page and searchable dashboard, then ship Merge, Split, and Extract PDF Pages as the first real operations. PDF Edit was added and later expanded, at user direction, to replace supported existing text while keeping overlays as a separate capability; this took priority over the previously planned Organize PDF task. Keep other planned catalog items non-interactive and marked as planned.

**Reason:** The full product specification lists many tools and multiple release phases; representing all of them as complete in one milestone would be misleading. The supplied coordination instructions confirm this first-milestone scope.

## 3. Use a client-side PDF pipeline

**Decision:** Use PDF.js for Merge/Extract/Edit page previews and pdf-lib for local Merge/Split/Extract/Edit parsing, page copying/grouping, text writing, overlay drawing, and output writing. Use MuPDF.js on demand for existing-text structure extraction and redaction.

**Reason:** PDF.js and pdf-lib do not expose safe arbitrary existing-page-text replacement. MuPDF.js provides structured text bounds and destructive redaction in the browser without a server or paid API. MuPDF.js is AGPL-3.0-or-later, so PDFly is licensed under the compatible AGPL-3.0-or-later terms.

## 4. Keep page/export logic outside React

**Decision:** Store immutable page references and expose pure reorder/rotation helpers; keep PDF output in engine modules (`src/export-pdf.ts`, `src/tools/split/`, `src/tools/extract/`, and `src/tools/edit/`).

**Reason:** The core transformations and generated output can be tested with synthetic PDFs without a browser-mounted UI.

## 5. Use component-local state for this release

**Decision:** Do not add Zustand or a global context store yet.

**Reason:** The PDF tools do not share active document state. React Router transient state passes landing-page file selection to Merge; each workspace owns its operation state.

## 6. Keep the tool catalog honest

**Decision:** Catalog all planned categories for discoverability, but only route to implemented Merge PDF, Split PDF, Extract PDF Pages, and Edit PDF workflows. Planned cards are not buttons.

**Reason:** The product vision is broad, but no unimplemented operation should appear available.

## 7. No external font or tracking request

**Decision:** Use system fonts and no analytics integration.

**Reason:** The page does not need external font services, and minimizing third-party requests supports the privacy objective.

## 8. Record actual verification limits

**Decision:** Distinguish automated unit/output tests from end-to-end browser verification; report missing deployment configuration and no Git repository.

**Reason:** A successful build or an in-memory PDF test does not by itself prove the full user interaction or production deployment.

## 9. Split output grouping and download behavior

**Decision:** Split range input uses commas within one output (`1-3, 5`) and semicolons between output PDFs (`1-3; 4-6`). Equal-size groups are generated in source order; a final remainder becomes a smaller last file. Each generated PDF is downloaded individually; no ZIP dependency is added.

**Reason:** The notation makes output boundaries explicit, supports extracting individual pages, and avoids automatic multi-file downloads or an unnecessary archive dependency.

## 10. Dedicated visual page extraction

**Decision:** Implement Extract PDF Pages as a separate route with PDF.js thumbnails and accessible page checkboxes. Sort selected page numbers into source order and reuse the Split PDF output engine for one downloadable document.

**Reason:** Split ranges remain useful for producing multiple outputs, while a visual one-output workflow serves individual page extraction without duplicating PDF writing logic.

## 11. PDF Edit keeps new overlays separate

**Decision:** Keep new text and PNG/JPEG overlays as a separate browser-only Edit PDF capability. Store object bounds relative to the displayed page and map them to PDF coordinates during export. Existing-text replacement is described separately in decision 12.

**Reason:** pdf-lib can reliably draw new content without a full layout reconstruction engine. These overlays preserve existing content and must not be presented as changing it.

## 12. Existing text replacement is line-based and uses MuPDF redaction

**Decision:** On explicit user request, extract selectable text lines with MuPDF.js, redact the selected complete line in the PDF, then write replacement text with pdf-lib. Support only unrotated, uncropped pages; retain text, image, and vector-shape overlays as separate features.

**Reason:** Redaction removes the original glyphs from page content rather than hiding them behind a rectangle. Rewriting arbitrary glyph runs, font encodings, line wrapping, and mixed styles is not reliable with the existing JavaScript APIs. Replacement text therefore uses an approximate built-in font and must fit the original line bounds. Loading the MuPDF.js WASM is deferred until the user requests text editing.

## 14. Preview existing-text replacements through the export engine

**Decision:** Use MuPDF structured-text bounds as direct page click targets. As the selected whole-line replacement changes, generate a temporary PDF with the same replacement engine used by download and render it with PDF.js as the live page preview.

**Reason:** Rendering the generated PDF avoids a simulated cover-up and ensures the preview reflects actual glyph removal and replacement. The workflow remains restricted to complete selectable lines on supported pages; it does not imply arbitrary cursor-level editing.

## 13. Keep PDF drawing tools as separate vector overlays

**Decision:** Add outline rectangle, ellipse, and line drawing as independent Edit PDF overlays, with selectable stroke color and width. Reuse the existing page-relative positioning, drag, resize, and pdf-lib export path; do not treat these as redaction or general-purpose annotations.

**Reason:** The requested shape tools fit the existing Edit workflow and pdf-lib supports their vector output without another dependency. Keeping them separate from existing-text replacement preserves the distinction between adding content and changing original selectable text.
