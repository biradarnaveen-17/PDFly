# Roadmap

This roadmap is directional; only features marked as implemented and tested in [the feature matrix](docs/FEATURE_MATRIX.md) are available.

## 0.1 — Foundation and first PDF tools (current)

- [x] Responsive landing page and searchable tools catalog
- [x] Local PDF merge with page previews, reorder, rotate, remove, and download
- [x] Split PDF by page ranges and equal-size groups; individual page extraction via range selection
- [x] Extract PDF pages with visual selection and a single PDF output
- [x] Add and format text/image overlays on a PDF; move/resize and download an edited copy
- [x] Replace selectable existing text lines with actual glyph removal and new text in supported PDFs
- [x] Add movable/resizable outline rectangle, ellipse, and line shapes with stroke controls to Edit PDF
- [x] Synthetic PDF tests and production build
- [x] Privacy, open-source, and continuity documentation

## 0.2 — Organize and split

- [x] Page-range split, individual-page selection, and equal-size groups
- [x] Download separate split outputs individually
- [x] Focused tests for range validation and reopened output page counts
- [ ] Optional ZIP download for multiple split results
- [ ] Dedicated Organize PDF workflow
- [ ] Improve handling and progress feedback for large documents

## 0.3 — Images and output

- [ ] JPG/PNG to PDF
- [ ] PDF pages to JPG/PNG with explicit resolution settings
- [ ] Validate file type, output reopening, and mobile behavior for both directions

## Later phases

- Optimize and repair only where open-source browser capabilities can do so reliably.
- Expand editing and security tools only with accurate technical and legal limits.
- Evaluate OCR and conversions independently; use no paid APIs and do not claim client-side processing until verified.
- Add an optional local/self-hosted engine only with explicit privacy, deployment, and security design.
- Prepare Oracle Cloud/Nginx deployment after the application and hosting requirements are confirmed.
- Explore optional local AI features only after core tools are stable.

No dates, hosting resources, public domain, or external accounts have been committed.
