import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole, RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { createPdf } from '../../export-pdf';
import { movePage, rotatePage, type PageReference } from '../../page-order';
import UploadDropzone from '../../components/UploadDropzone';
import { isPdfFile } from './file-validation';
import type { PDFDocumentProxy } from 'pdfjs-dist';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface SourceDocument {
  id: string;
  name: string;
  bytes: ArrayBuffer;
  preview: PDFDocumentProxy;
}

interface LocationState {
  files?: File[];
}

function PageThumbnail({ page, source, index, onMove, onRotate, onRemove, isFirst, isLast }: {
  page: PageReference;
  source: SourceDocument;
  index: number;
  onMove: (direction: -1 | 1) => void;
  onRotate: (direction: -1 | 1) => void;
  onRemove: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let active = true;
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined;
    void source.preview.getPage(page.sourcePage).then(async (pdfPage) => {
      if (!active || !canvasRef.current) return;
      const viewport = pdfPage.getViewport({ scale: 0.55 });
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
    }).catch(() => undefined);
    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [page.sourcePage, source]);

  return (
    <article aria-label={`Page ${index + 1} from ${source.name}`} className="overflow-hidden rounded-xl border border-ink/10 bg-white">
      <div className="relative grid h-48 place-items-center overflow-hidden bg-paper p-4">
        <canvas aria-label={`Preview of page ${page.sourcePage} from ${source.name}`} className="max-h-full max-w-full bg-white shadow-md transition-transform duration-200" ref={canvasRef} style={{ transform: `rotate(${page.rotation}deg)` }} />
        <span className="absolute left-2.5 top-2.5 grid size-6 place-items-center rounded-md border border-ink/5 bg-white/95 text-[10px] font-bold text-ink">{String(index + 1).padStart(2, '0')}</span>
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-3 py-2.5">
        <span className="text-[11px] font-semibold text-ink">Page {page.sourcePage}</span>
        <span className="truncate text-[10px] text-muted" title={source.name}>{source.name}</span>
      </div>
      <div className="flex items-center gap-1 border-t border-ink/5 px-2 py-1.5">
        <button aria-label="Move up" className="page-control" disabled={isFirst} onClick={() => onMove(-1)} title="Move up" type="button"><ArrowLeft className="rotate-90" size={15} /></button>
        <button aria-label="Move down" className="page-control" disabled={isLast} onClick={() => onMove(1)} title="Move down" type="button"><ArrowRight className="rotate-90" size={15} /></button>
        <button aria-label="Rotate left" className="page-control" onClick={() => onRotate(-1)} title="Rotate left" type="button"><RotateCcw size={15} /></button>
        <button aria-label="Rotate right" className="page-control" onClick={() => onRotate(1)} title="Rotate right" type="button"><RotateCw size={15} /></button>
        <button aria-label="Remove page" className="page-control ml-auto text-muted hover:text-red-700" onClick={onRemove} title="Remove page" type="button"><Trash2 size={15} /></button>
      </div>
    </article>
  );
}

export default function MergeWorkspace() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sources, setSources] = useState<SourceDocument[]>([]);
  const [pages, setPages] = useState<PageReference[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const pageCounter = useRef(0);
  const initialFilesHandled = useRef(false);
  const sourcesRef = useRef(sources);
  sourcesRef.current = sources;

  const addFiles = useCallback(async (files: File[]) => {
    if (busy) return;
    const pdfFiles = files.filter(isPdfFile);
    const errors = files.filter((file) => !isPdfFile(file)).map((file) => `${file.name}: choose a PDF file.`);
    if (!pdfFiles.length) {
      if (errors.length) showStatus(errors.join(' '), true);
      return;
    }

    setBusy(true);
    let added = 0;
    for (const file of pdfFiles) {
      setStatus(`Reading ${file.name}…`);
      setIsError(false);
      try {
        const bytes = await file.arrayBuffer();
        const preview = await getDocument({ data: bytes.slice(0) }).promise;
        const id = crypto.randomUUID();
        const source = { id, name: file.name, bytes, preview };
        const newPages: PageReference[] = [];
        for (let sourcePage = 1; sourcePage <= preview.numPages; sourcePage += 1) {
          newPages.push({ id: `${id}-${sourcePage}-${pageCounter.current++}`, sourceId: id, sourcePage, rotation: 0 });
        }
        setSources((current) => [...current, source]);
        setPages((current) => [...current, ...newPages]);
        added += 1;
      } catch (error) {
        const detail = error instanceof Error ? error.message : 'The file could not be opened.';
        errors.push(`${file.name}: ${detail}`);
      }
    }
    setBusy(false);
    if (errors.length) {
      const addedMessage = added ? `${added} PDF${added === 1 ? '' : 's'} added. ` : '';
      showStatus(`${addedMessage}${errors.join(' ')}`, true);
    } else if (added) {
      showStatus(`${added} PDF${added === 1 ? '' : 's'} added. Your original files are unchanged.`);
    }
  // showStatus is local and stable for this render; the callback is only invoked by UI events.
  }, [busy]);

  useEffect(() => {
    if (initialFilesHandled.current) return;
    const files = (location.state as LocationState | null)?.files;
    if (!files?.length) return;
    initialFilesHandled.current = true;
    navigate(location.pathname, { replace: true, state: null });
    void addFiles(files);
  }, [addFiles, location.pathname, location.state, navigate]);

  useEffect(() => () => {
    for (const source of sourcesRef.current) void source.preview.destroy();
  }, []);

  function showStatus(message: string, error = false): void {
    setStatus(message);
    setIsError(error);
  }

  function movePageAt(index: number, direction: -1 | 1): void {
    setPages((current) => movePage(current, index, index + direction));
  }

  function rotatePageWithId(id: string, direction: -1 | 1): void {
    setPages((current) => current.map((page) => page.id === id ? rotatePage(page, direction) : page));
  }

  function removePage(id: string): void {
    setPages((current) => current.filter((page) => page.id !== id));
    showStatus('Page removed from the output. Your source PDF has not been changed.');
  }

  async function savePdf(): Promise<void> {
    if (!pages.length || busy) return;
    setBusy(true);
    showStatus('Preparing your PDF…');
    try {
      const sourceBytes = new Map(sources.map((source) => [source.id, source.bytes] as const));
      const bytes = await createPdf(pages, sourceBytes);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pdfly-merged.pdf';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showStatus(`Saved ${pages.length} page${pages.length === 1 ? '' : 's'} as pdfly-merged.pdf.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF could not be saved.', true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-wrap min-h-[65vh] py-8 md:py-12">
      <Link className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-forest" to="/tools"><ArrowLeft size={14} /> All tools</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Organize PDF</p>
          <h1 className="section-title mt-2">Merge PDF</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Bring PDFs together, arrange pages, and save a new document. Your files stay in this browser.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-2 text-[10px] font-medium text-forest"><LockKeyhole size={12} /> Processed on your device</span>
      </div>

      <section aria-label="PDF merge workspace" className="mt-7 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-4 md:px-6">
          <div><h2 className="text-sm font-semibold text-ink">Your pages</h2><p className="mt-1 text-[11px] text-muted">{pages.length ? `${pages.length} page${pages.length === 1 ? '' : 's'} ready to save` : 'Add PDFs to get started'}</p></div>
          <label className={`button-secondary cursor-pointer ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            <span aria-hidden="true" className="text-lg leading-none">＋</span> Add PDF
            <input accept="application/pdf,.pdf" className="sr-only" disabled={busy} multiple onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              void addFiles(files);
            }} type="file" />
          </label>
        </div>

        {!pages.length && <div className="p-4 md:p-6"><UploadDropzone onFiles={(files) => void addFiles(files)} compact /></div>}
        {pages.length > 0 && (
          <>
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:p-6">
              {pages.map((page, index) => {
                const source = sources.find((item) => item.id === page.sourceId);
                if (!source) return null;
                return (
                  <PageThumbnail
                    index={index}
                    isFirst={index === 0 || busy}
                    isLast={index === pages.length - 1 || busy}
                    key={page.id}
                    onMove={(direction) => movePageAt(index, direction)}
                    onRemove={() => removePage(page.id)}
                    onRotate={(direction) => rotatePageWithId(page.id, direction)}
                    page={page}
                    source={source}
                  />
                );
              })}
            </div>
            <div className="border-t border-ink/10 p-4 md:px-6">
              <UploadDropzone compact onFiles={(files) => void addFiles(files)} />
            </div>
          </>
        )}

        {status && <p aria-live="polite" className={`px-4 pb-3 text-xs md:px-6 ${isError ? 'text-red-700' : 'text-forest'}`} role="status">{status}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-paper/70 px-4 py-4 md:px-6">
          <p className="max-w-sm text-[10px] leading-5 text-muted"><LockKeyhole className="mr-1 inline text-forest" size={12} /> Reorder, rotate, or remove pages. Only the resulting copy is changed.</p>
          <button className="button-primary" disabled={busy || !pages.length} onClick={() => void savePdf()} type="button">
            {busy ? <><LoaderCircle className="animate-spin" size={15} /> Working…</> : <>Save merged PDF <ArrowRight size={15} /></>}
          </button>
        </div>
      </section>
      <p className="mt-4 text-center text-[10px] leading-5 text-muted">Encrypted files and very large PDFs may exceed browser processing limits. No file is uploaded to a server.</p>
    </main>
  );
}
