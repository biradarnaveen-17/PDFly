# Privacy

**Current scope:** the Merge PDF, Split PDF, Extract PDF pages, and Edit PDF workflows are processed in the user's browser. No document upload service exists in this project.

## What happens to a PDF

1. The user chooses or drops one or more files into the app.
2. The browser reads each file into memory.
3. Merge, Extract, and Edit use PDF.js to render local page previews with a bundled Web Worker; PDF manipulation uses pdf-lib. If the user requests existing-text editing, MuPDF.js WebAssembly is loaded from the app.
4. pdf-lib copies pages in the chosen order and rotation for Merge, creates one separate document per selected range/equal-size group for Split, creates one document from the visually selected pages for Extract, or writes replacements/overlays to an Edit copy. MuPDF.js extracts line geometry and removes selected original glyphs locally before replacements are written.
5. The browser downloads the new file(s). Source files are not overwritten.

Document bytes are not sent to PDFly servers, analytics, or a third-party PDF API. PDFly does not create an account, store documents in local storage, or retain documents after the workspace is closed. Temporary browser memory and the generated download URL are released when possible.

The static application itself must be downloaded from whatever web host serves it. This project has no configured production host, and no document content is included in those application requests. The current app uses system fonts and makes no external font or analytics requests.

## Limitations

- Browser memory and processing capacity vary by device; very large files may fail or make the browser unresponsive.
- Password-protected/encrypted PDFs may not open. PDFly does not guess or crack passwords.
- Damaged PDFs and uncommon PDF structures may fail to render or export.
- Closing or refreshing the tab discards in-memory source documents and page edits.
- Split results are held in browser memory until downloaded or the page is left; each result is downloaded individually. Extract creates one temporary output PDF.
- Edit source bytes, extracted text, and overlays remain in browser memory. Existing-text replacement destructively removes the selected glyphs from the output PDF; it does not upload data. New overlays are a separate feature and do not alter existing content.
- Existing-text editing is limited to full selectable text lines on unrotated, uncropped pages. Scanned/outlined text, paragraph reflow, exact font/color preservation, and arbitrary page structures are not supported. Replacement styling uses built-in fonts.
- MuPDF.js 1.28.6 (AGPL-3.0-or-later) is loaded only when the user requests existing-text extraction. Its ~10.4 MB WebAssembly file is application code; PDF files and extracted text are never sent with that request.
- This policy describes implemented behavior only. Planned OCR, conversion, AI, and other tools are not implemented and have no processing flow yet.

## Future changes

Any future server-side processing must be explicitly identified before upload, document purpose and retention must be explained, temporary files must be deleted, and document contents must not be logged. The privacy policy and feature matrix must be updated before such a tool is released.
