# Project Context

## Product vision

PDFly is an original, free, open-source, privacy-focused PDF toolkit. Its tagline is **Every PDF tool. Free for everyone.** It must not require accounts, paid APIs, subscriptions, credits, or artificial daily limits. The interface and implementation are original; no existing PDF toolkit branding or code is copied.

This directory began empty and is not a Git repository. This is a fresh product, not a continuation or takeover of a prior PDFly codebase. The first release is intentionally phased: the landing page, tool dashboard, and functional local Merge, Split, Extract, and Edit PDF workflows are the current milestone. Edit supports line-based existing-text replacement on a limited set of PDFs, plus separate overlays. The full planned product catalog is not a claim that those tools already exist.

## Current stack

- React 19, TypeScript strict mode, Vite 8, Tailwind CSS 4, React Router 7
- PDF.js (`pdfjs-dist`) for PDF parsing and page preview rendering
- pdf-lib for combining pages, writing replacement text, and creating overlays
- MuPDF.js for on-demand existing-text extraction and destructive line redaction
- Vitest for focused unit and synthetic-PDF tests
- Lucide React icons

The project is licensed under AGPL-3.0-or-later to match the MuPDF.js 1.28.6 runtime dependency; other direct dependencies use MIT, Apache-2.0, or ISC licenses. No paid services, analytics, or document upload endpoint are configured.

## Architecture

- `src/App.tsx`: route table, home page, and tools dashboard
- `src/tools.ts`: categorized catalog metadata and routes for implemented tools
- `src/components/`: reusable site navigation, footer, upload area, and tool cards
- `src/tools/merge/MergeWorkspace.tsx`: browser-only file import, PDF.js thumbnails, page controls, and download UI
- `src/tools/split/SplitWorkspace.tsx`: browser-only source selection, range/equal-group controls, and individual downloads
- `src/tools/extract/ExtractWorkspace.tsx`: browser-only PDF.js thumbnails, page selection, and one extracted PDF download
- `src/tools/edit/EditWorkspace.tsx`: browser-only page preview, direct hit-target selection and live preview of existing-text line replacement, separate text/image/vector-shape overlay editing, and PDF download
- `src/export-pdf.ts`: UI-independent PDF assembly with pdf-lib
- `src/page-order.ts`: immutable page movement and rotation primitives
- `src/tools/split/page-ranges.ts` and `split-pdf.ts`: range validation, group creation, and per-group PDF output
- `src/tools/extract/extract-pdf.ts`: source-order page extraction, reusing the Split PDF output engine
- `src/tools/edit/edit-pdf.ts`: validation, page-coordinate mapping, existing-text replacement, and PDF-lib text/image/vector-shape overlay export
- Existing-text replacement uses MuPDF.js structured text extraction and redaction, then pdf-lib writes the replacement text and separate overlays.
- `src/*.test.ts`: page operation and synthetic output tests

The merge workspace holds source bytes and page references in memory. The PDF.js worker is bundled by Vite. React component state is sufficient for the current tool; no global store is currently needed.

## Privacy and security principles

- Do not upload PDF bytes for supported browser operations.
- Do not persist document content or send it to analytics.
- Do not overwrite source files.
- Revoke temporary object URLs and destroy PDF.js document instances when leaving the workspace.
- Make unsupported or planned operations visibly non-functional until implemented.
- Keep encrypted-document unlocking authorized only; never add password cracking.
- State browser memory, corrupted-input, and unsupported-structure limits honestly.

## UI and coding conventions

- Responsive, original visual design with neutral surfaces and forest-green accents.
- Semantic HTML, accessible labels, keyboard focus rings, and clear status/error messages.
- Strict TypeScript; avoid `any`.
- PDF logic belongs in focused engine modules, separate from UI.
- Planned tool cards are informational rather than fake buttons.
- Use small, focused tests with synthetic PDF documents.

## Decisions

See [DECISIONS.md](DECISIONS.md). The product scope is supplied by the user; the work is intentionally limited to the first requested milestone, not all roadmap tools.
