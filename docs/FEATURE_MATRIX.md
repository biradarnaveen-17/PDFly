# Feature Matrix

Statuses describe the actual implementation in this source tree, not the intended product catalog.

- **Planned** — not implemented.
- **In Progress** — active work exists, but the operation is incomplete or unverified.
- **Implemented** — a working UI/engine path exists, but it does not yet satisfy a complete dedicated workflow.
- **Tested** — focused automated tests exercise the core behavior.
- **Verified** — the user-visible workflow and generated output were checked end-to-end.

## Organize PDF

| Feature | Status | Evidence / limitation |
|---|---|---|
| Merge PDF | Verified | `src/export-pdf.test.ts` reopens a multi-source result and checks order, sizes, and rotation; synthetic PDFs were also imported through the browser UI and downloaded as a `%PDF-` output. |
| Split PDF | Verified | `/tools/split` supports individual/range selections (`1-3, 5; 6-8`) and equal-size page groups. Tests reopen each generated PDF and verify counts/order; production preview generated a three-page range output and equal-size groups of 2, 2, and 1 pages. A range output download was triggered. Outputs download individually; no ZIP export. |
| Organize PDF | Implemented | Page reorder, rotate, and remove controls were exercised inside `/tools/merge`; no dedicated organize workflow. |
| Remove PDF Pages | Implemented | Remove a page from the proposed merged output; verified in the merge UI, but no range selection. |
| Extract PDF Pages | Verified | `/tools/extract` renders page thumbnails with individual checkboxes, select-all/clear actions, and one source-ordered output PDF. Tests reopen outputs and verify counts/order; production preview selected pages 1 and 3, generated a two-page PDF, and triggered its download. |
| Rotate PDF | Implemented | Per-page rotation in the merge workspace; rotation state and PDF export are tested. Rotate all is not available. |
| Scan to PDF | Planned | No camera or image-import workflow. |

## Optimize PDF

| Feature | Status | Evidence / limitation |
|---|---|---|
| Compress PDF | Planned | No compression operation. |
| Repair PDF | Planned | No repair engine. |
| OCR PDF | Planned | No OCR or language models. |

## Convert PDF

| Feature | Status | Evidence / limitation |
|---|---|---|
| PDF to JPG | Planned | No image export. |
| PDF to PNG | Planned | No image export. |
| PDF to Word | Planned | No Office conversion engine. |
| PDF to Excel | Planned | No spreadsheet conversion engine. |
| PDF to PowerPoint | Planned | No presentation conversion engine. |
| PDF to TXT | Planned | No text export. |
| PDF to HTML | Planned | No HTML conversion. |
| PDF to Markdown | Planned | No Markdown conversion. |
| PDF to PDF/A | Planned | No archival conversion. |

## Convert to PDF

| Feature | Status | Evidence / limitation |
|---|---|---|
| Word to PDF | Planned | No Office conversion engine. |
| Excel to PDF | Planned | No Office conversion engine. |
| PowerPoint to PDF | Planned | No Office conversion engine. |
| JPG to PDF | Planned | No image import/export workflow. |
| PNG to PDF | Planned | No image import/export workflow. |
| HTML to PDF | Planned | No HTML conversion. |
| TXT to PDF | Planned | No text conversion. |

## Edit PDF

| Feature | Status | Evidence / limitation |
|---|---|---|
| Edit PDF | Verified | `/tools/edit` finds selectable line bounds with MuPDF; after enabling text selection, users can click a line on the rendered page and edit it in the side panel. Input changes regenerate a local PDF preview through the same replacement export engine used for download. Browser verification confirmed the page updates before save, and the downloaded/reopened output matches the preview, contains the replacement, omits the original text, and retains unrelated text. Whole-line replacement is limited to unrotated, uncropped pages with selectable text; reflow and exact source font/color preservation are unsupported. Movable/resizable text and PNG/JPEG overlays and outline rectangle/ellipse/line shapes remain separate; text exposes size/color/alignment, and shapes expose stroke color/width. Shape tests verify visible raster output; filled shapes and general-purpose annotations are unsupported. |
| Annotate PDF | Planned | No annotation tools. |
| Sign PDF | Planned | No visual or cryptographic signature workflow. |
| Watermark PDF | Planned | No watermark workflow. |
| Add Page Numbers | Planned | No page numbering. |
| Crop PDF | Planned | No crop controls. |
| Flatten PDF | Planned | No flattening operation. |
| Fill PDF Forms | Planned | No form-field editing. |
| Redact PDF | Planned | No general-purpose area-selection redaction workflow; Edit PDF removes text glyphs only when replacing a supported complete text line. |

## PDF Security

| Feature | Status | Evidence / limitation |
|---|---|---|
| Protect PDF | Planned | No password encryption output. |
| Unlock PDF | Planned | No authorized unlock flow; no password cracking. |
| Compare PDF | Planned | No document comparison. |
| Remove PDF Metadata | Planned | No metadata inspector/remover. |
| Validate Digital Signatures | Planned | No signature validation. |

## Advanced

| Feature | Status | Evidence / limitation |
|---|---|---|
| Ask Questions About PDF | Planned | No AI/local-model workflow. |
| PDF Summarizer | Planned | No summarizer. |
| PDF Translation | Planned | No translation. |
| Extract Tables | Planned | No table extraction. |
| Extract Images | Planned | No image extraction. |
| Extract Text | Planned | No text extraction UI. |
| PDF to Handwriting | Planned | No experimental handwriting conversion. |
| Document Classification | Planned | No classification model. |
