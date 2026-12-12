# Security

PDFly processes user-provided PDFs and images, which are untrusted input. The current Merge, Split, Extract, and Edit implementations keep files in the browser and use PDF.js/pdf-lib to parse, preview, and write them. Existing-text editing also uses MuPDF.js WebAssembly locally for text extraction and glyph redaction. They do not provide a server-side upload endpoint.

## Responsible use

- Use the latest released dependencies and review `npm audit` before release.
- Report a reproducible security issue privately to the maintainers through the repository's GitHub Security Advisories after a public repository and security contact are configured.
- Do not include real personal documents in bug reports or test fixtures; use synthetic PDFs.
- Do not use PDFly to bypass document passwords or access controls.

There is not yet a public repository, private reporting address, production deployment, or supported security response SLA. Until these exist, do not submit confidential reports through an unconfigured channel.

## Current safeguards and limitations

- Files are selected locally and never uploaded by the implemented workflow.
- File selection accepts PDF MIME types or `.pdf` extensions; Edit accepts PNG/JPEG image overlays. PDF previews use PDF.js, text redaction uses MuPDF.js, and output writing uses pdf-lib.
- Source files are not overwritten; output is downloaded under a new name.
- Existing-text editing is supported only for selectable text on unrotated, uncropped pages. The editor redacts the selected text bounds; overlaps, unusual text geometry, malformed files, and resource exhaustion may affect output. Encrypted PDFs, malicious/corrupt files, and resource exhaustion are not guaranteed to be handled safely in every browser. Avoid opening untrusted files on systems where document parsing is prohibited.
- There is no server-side upload path, authentication surface, persistent document store, or production security-header configuration in this milestone.
