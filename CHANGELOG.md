# Changelog

## 0.1.0 — Initial product milestone

- Created the PDFly React, TypeScript, Vite, Tailwind CSS, and React Router foundation.
- Added responsive landing and searchable tool catalog pages.
- Implemented local PDF merge with thumbnails, page reorder, page rotation, page removal, and generated-file download.
- Implemented local PDF split by page ranges and equal-size groups, with individual output downloads.
- Implemented local Extract PDF Pages with visual thumbnail selection, source-order output, and a single PDF download.
- Implemented local PDF Edit with MuPDF.js redaction to remove existing selectable text lines on supported unrotated, uncropped pages, then write replacement text using pdf-lib. Kept text/image overlays as separate functionality.
- Added editable outline rectangle, ellipse, and line overlays with stroke color/width controls; existing text replacement, text/image overlays, and shape drawing remain distinct operations.
- Added synthetic PDF tests for ordering, rotation, multi-document output, range validation, equal groups, and reopened split/extract/edit outputs, including replacement visibility, extraction, page-count preservation, and unsupported-page rejection.
- Added project context, architecture, status, feature matrix, decisions, roadmap, privacy, security, and contribution documentation.
- All other catalog tools remain planned and are not presented as working.
