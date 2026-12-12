import { PDFDocument } from 'pdf-lib';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ArrowLeft, ArrowRight, Check, Download, FileText, LoaderCircle, LockKeyhole } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import UploadDropzone from '../../components/UploadDropzone';
import { isPdfFile } from '../merge/file-validation';
import { createExtractPdf } from './extract-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function PageThumbnail({
  pageNumber,
  preview,
  selected,
  onChange,
}: {
  pageNumber: number;
  preview: PDFDocumentProxy | null;
  selected: boolean;
  onChange: (pageNumber: number, selected: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!preview) return;
    let active = true;
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined;

    void preview.getPage(pageNumber).then(async (pdfPage) => {
      if (!active || !canvasRef.current) return;
      const viewport = pdfPage.getViewport({ scale: 0.32 });
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (!context) return;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      renderTask = pdfPage.render({ canvasContext: context, viewport });
      try {
        await renderTask.promise;
      } catch {
        if (active) {
          context.fillStyle = '#77736b';
          context.font = '12px sans-serif';
          context.fillText('Preview unavailable', 8, 24);
        }
      }
    }).catch(() => {
      if (!active || !canvasRef.current) return;
      const context = canvasRef.current.getContext('2d');
      if (!context) return;
      context.fillStyle = '#77736b';
      context.font = '12px sans-serif';
      context.fillText('Preview unavailable', 8, 24);
    });

    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [pageNumber, preview]);

  return (
    <article className={`overflow-hidden rounded-xl border bg-white ${selected ? 'border-forest/50 ring-2 ring-forest/10' : 'border-ink/10'}`}>
      <label className="block cursor-pointer">
        <span className="flex items-center gap-2 border-b border-ink/5 px-3 py-2.5">
          <input
            aria-label={`Select page ${pageNumber}`}
            checked={selected}
            className="size-4 accent-[#245c43]"
            onChange={(event) => onChange(pageNumber, event.currentTarget.checked)}
            type="checkbox"
          />
          <span className="text-xs font-semibold text-ink">Page {pageNumber}</span>
          {selected && <Check aria-hidden="true" className="ml-auto text-forest" size={14} />}
        </span>
        <span className="grid h-48 place-items-center overflow-hidden bg-paper p-3">
          {preview
            ? <canvas aria-label={`Preview of page ${pageNumber}`} className="max-h-full max-w-full bg-white shadow-md" ref={canvasRef} />
            : <span className="text-[10px] text-muted">Preview unavailable</span>}
        </span>
      </label>
    </article>
  );
}

export default function ExtractWorkspace() {
  const [fileName, setFileName] = useState('');
  const [sourcePdf, setSourcePdf] = useState<PDFDocument | null>(null);
  const [preview, setPreview] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(() => new Set());
  const [output, setOutput] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const previewRef = useRef<PDFDocumentProxy | null>(null);

  useEffect(() => () => {
    void previewRef.current?.destroy();
  }, []);

  function showStatus(message: string, error = false): void {
    setStatus(message);
    setIsError(error);
  }

  function releasePreview(): void {
    const currentPreview = previewRef.current;
    previewRef.current = null;
    if (currentPreview) void currentPreview.destroy();
  }

  async function loadFiles(files: File[]): Promise<void> {
    if (busy || !files.length) return;
    releasePreview();
    setFileName('');
    setSourcePdf(null);
    setPreview(null);
    setPageCount(0);
    setSelectedPages(new Set());
    setOutput(null);

    if (files.length !== 1) {
      showStatus('Choose one PDF at a time to extract pages.', true);
      return;
    }

    const file = files[0];
    if (!isPdfFile(file)) {
      showStatus(`${file.name}: choose a PDF file.`, true);
      return;
    }

    setBusy(true);
    showStatus(`Reading ${file.name}…`);
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes.slice(0));
      const count = pdf.getPageCount();
      if (!count) throw new Error('This PDF does not contain any pages.');

      let documentPreview: PDFDocumentProxy | null = null;
      try {
        documentPreview = await getDocument({ data: bytes.slice(0) }).promise;
        previewRef.current = documentPreview;
      } catch {
        showStatus('PDF opened. Page previews are unavailable, but pages can still be selected by number.');
      }

      setFileName(file.name);
      setSourcePdf(pdf);
      setPreview(documentPreview);
      setPageCount(count);
      if (documentPreview) showStatus(`PDF ready: ${count} page${count === 1 ? '' : 's'}. Select pages to extract.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF could not be opened.', true);
    } finally {
      setBusy(false);
    }
  }

  function updateSelection(pageNumber: number, selected: boolean): void {
    setSelectedPages((current) => {
      const next = new Set(current);
      if (selected) next.add(pageNumber);
      else next.delete(pageNumber);
      return next;
    });
    setOutput(null);
    showStatus('');
  }

  function selectAllPages(): void {
    setSelectedPages(new Set(Array.from({ length: pageCount }, (_, index) => index + 1)));
    setOutput(null);
    showStatus('');
  }

  function clearSelection(): void {
    setSelectedPages(new Set());
    setOutput(null);
    showStatus('');
  }

  async function extractPages(): Promise<void> {
    if (!sourcePdf || busy) return;
    setBusy(true);
    setOutput(null);
    try {
      showStatus('Preparing your extracted PDF…');
      const bytes = await createExtractPdf(sourcePdf, [...selectedPages]);
      setOutput(bytes);
      showStatus(`Extracted ${selectedPages.size} page${selectedPages.size === 1 ? '' : 's'}. Your source PDF is unchanged.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF pages could not be extracted.', true);
    } finally {
      setBusy(false);
    }
  }

  function downloadOutput(): void {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pdfly-extracted.pdf';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="page-wrap min-h-[65vh] py-8 md:py-12">
      <Link className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-forest" to="/tools"><ArrowLeft size={14} /> All tools</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Organize PDF</p>
          <h1 className="section-title mt-2">Extract PDF pages</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Select pages visually and save them in document order as a new PDF. Processing stays in your browser.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-2 text-[10px] font-medium text-forest"><LockKeyhole size={12} /> Processed on your device</span>
      </div>

      <section aria-label="PDF page extraction workspace" className="mt-7 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
        <div className="border-b border-ink/10 px-4 py-4 md:px-6">
          <h2 className="text-sm font-semibold text-ink">Choose a PDF</h2>
          <p className="mt-1 text-[11px] text-muted">One file at a time · Your original is never changed</p>
        </div>
        <div className="p-4 md:p-6">
          <UploadDropzone compact multiple={false} onFiles={(files) => void loadFiles(files)} />
          {sourcePdf && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/10 bg-sage/50 px-4 py-3">
              <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-ink">
                <FileText className="shrink-0 text-forest" size={16} />
                <span className="truncate" title={fileName}>{fileName}</span>
              </span>
              <span className="text-[11px] text-muted">{pageCount} page{pageCount === 1 ? '' : 's'}</span>
            </div>
          )}
        </div>

        {sourcePdf && (
          <div className="border-t border-ink/10 px-4 py-5 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-ink">Select pages <span className="ml-1 font-normal text-muted">{selectedPages.size} of {pageCount} selected</span></p>
              <div className="flex gap-2">
                <button className="button-secondary" disabled={selectedPages.size === pageCount} onClick={selectAllPages} type="button">Select all</button>
                <button className="button-secondary" disabled={!selectedPages.size} onClick={clearSelection} type="button">Clear</button>
              </div>
            </div>
            <div aria-label="PDF pages" className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: pageCount }, (_, index) => {
                const pageNumber = index + 1;
                return (
                  <PageThumbnail
                    key={pageNumber}
                    onChange={updateSelection}
                    pageNumber={pageNumber}
                    preview={preview}
                    selected={selectedPages.has(pageNumber)}
                  />
                );
              })}
            </div>
            <button className="button-primary mt-5" disabled={busy} onClick={() => void extractPages()} type="button">
              {busy ? <><LoaderCircle className="animate-spin" size={15} /> Working…</> : <>Extract selected pages <ArrowRight size={15} /></>}
            </button>
          </div>
        )}

        {status && <p aria-live="polite" className={`px-4 pb-4 text-xs md:px-6 ${isError ? 'text-red-700' : 'text-forest'}`} role="status">{status}</p>}

        {output && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-paper/50 px-4 py-5 md:px-6">
            <div>
              <h2 className="text-sm font-semibold text-ink">Your extracted PDF</h2>
              <p className="mt-1 text-[11px] text-muted">{selectedPages.size} page{selectedPages.size === 1 ? '' : 's'} · Original file unchanged</p>
            </div>
            <button className="button-primary" onClick={downloadOutput} type="button"><Download size={15} /> Download PDF</button>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-ink/10 bg-paper/70 px-4 py-4 text-[10px] leading-5 text-muted md:px-6">
          <LockKeyhole className="shrink-0 text-forest" size={12} />
          The extracted PDF stays in temporary browser memory until downloaded or you leave this page. No file is sent to a server.
        </div>
      </section>
      <p className="mt-4 text-center text-[10px] leading-5 text-muted">Encrypted PDFs and very large documents may exceed browser processing limits.</p>
    </main>
  );
}
