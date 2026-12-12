import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  Circle,
  Download,
  FileImage,
  FileText,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Pencil,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import UploadDropzone from '../../components/UploadDropzone';
import { isPdfFile } from '../merge/file-validation';
import {
  createEditedPdf,
  inspectExistingText,
  type EditOverlay,
  type ExistingTextLine,
  type ExistingTextReplacement,
  type ImageOverlay,
  type ShapeOverlay,
  type TextOverlay,
} from './edit-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PointerInteraction {
  overlayId: string;
  mode: 'move' | 'resize';
  startX: number;
  startY: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

function isTextOverlay(overlay: EditOverlay | undefined): overlay is TextOverlay {
  return overlay?.type === 'text';
}

function isShapeOverlay(overlay: EditOverlay | undefined): overlay is ShapeOverlay {
  return overlay?.type === 'shape';
}

export default function EditWorkspace() {
  const [fileName, setFileName] = useState('');
  const [sourceBytes, setSourceBytes] = useState<Uint8Array | null>(null);
  const [preview, setPreview] = useState<PDFDocumentProxy | null>(null);
  const [livePreview, setLivePreview] = useState<PDFDocumentProxy | null>(null);
  const [textPreviewBusy, setTextPreviewBusy] = useState(false);
  const [textPreviewError, setTextPreviewError] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [overlays, setOverlays] = useState<EditOverlay[]>([]);
  const [textReplacements, setTextReplacements] = useState<ExistingTextReplacement[]>([]);
  const [textLines, setTextLines] = useState<ExistingTextLine[]>([]);
  const [textEditingEnabled, setTextEditingEnabled] = useState(false);
  const [textLinesLoading, setTextLinesLoading] = useState(false);
  const [textEditNotice, setTextEditNotice] = useState('');
  const [selectedTextLineId, setSelectedTextLineId] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [output, setOutput] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<PDFDocumentProxy | null>(null);
  const livePreviewRef = useRef<PDFDocumentProxy | null>(null);
  const displayedLivePreviewRef = useRef<PDFDocumentProxy | null>(null);
  const imageUrlsRef = useRef(new Set<string>());
  const textLinesCacheRef = useRef(new Map<number, ExistingTextLine[]>());
  const textReadRequestRef = useRef(0);
  const interactionRef = useRef<PointerInteraction | null>(null);

  const selectedOverlay = overlays.find((overlay) => overlay.id === selectedId);
  const selectedTextLine = textLines.find((line) => line.id === selectedTextLineId);
  const pageOverlays = overlays.filter((overlay) => overlay.pageIndex === currentPage);

  useEffect(() => () => {
    void previewRef.current?.destroy();
    void livePreviewRef.current?.destroy();
    for (const url of imageUrlsRef.current) URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    const previousPreview = displayedLivePreviewRef.current;
    displayedLivePreviewRef.current = livePreview;
    if (previousPreview && previousPreview !== livePreview) void previousPreview.destroy();
  }, [livePreview]);

  useEffect(() => {
    let active = true;
    let renderTask: ReturnType<Awaited<ReturnType<PDFDocumentProxy['getPage']>>['render']> | undefined;
    const canvas = canvasRef.current;
    const displayPreview = livePreview ?? preview;
    if (!displayPreview || !canvas) return;

    void displayPreview.getPage(currentPage + 1).then(async (pdfPage) => {
      if (!active || !canvasRef.current) return;
      const viewport = pdfPage.getViewport({ scale: 1 });
      setPageSize({ width: viewport.width, height: viewport.height });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const context = canvas.getContext('2d');
      if (!context) return;
      renderTask = pdfPage.render({ canvasContext: context, viewport });
      try {
        await renderTask.promise;
      } catch {
        if (active) showStatus('This PDF page could not be previewed.', true);
      }
    }).catch((error: unknown) => {
      if (active) showStatus(error instanceof Error ? error.message : 'This PDF page could not be previewed.', true);
    });

    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [currentPage, livePreview, preview]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    if (!sourceBytes || !textReplacements.length) {
      const previousPreview = livePreviewRef.current;
      livePreviewRef.current = null;
      if (previousPreview) void previousPreview.destroy();
      setLivePreview(null);
      setTextPreviewBusy(false);
      setTextPreviewError('');
      return;
    }

    setTextPreviewBusy(true);
    setTextPreviewError('');
    timer = window.setTimeout(() => {
      void (async () => {
        let nextPreview: PDFDocumentProxy | null = null;
        try {
          const bytes = await createEditedPdf(sourceBytes, [], textReplacements);
          nextPreview = await getDocument({ data: bytes.slice() }).promise;
          if (!active) {
            await nextPreview.destroy();
            return;
          }
          livePreviewRef.current = nextPreview;
          setLivePreview(nextPreview);
          setTextPreviewBusy(false);
        } catch (error) {
          if (!active) return;
          setTextPreviewError(error instanceof Error ? error.message : 'The edited text preview could not be created.');
          setTextPreviewBusy(false);
        }
      })();
    }, 250);

    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [sourceBytes, textReplacements]);

  function showStatus(message: string, error = false): void {
    setStatus(message);
    setIsError(error);
  }

  function releasePreview(): void {
    const currentPreview = previewRef.current;
    previewRef.current = null;
    if (currentPreview) void currentPreview.destroy();
  }

  function releaseImageUrls(): void {
    for (const url of imageUrlsRef.current) URL.revokeObjectURL(url);
    imageUrlsRef.current.clear();
  }

  async function loadFiles(files: File[]): Promise<void> {
    if (busy || !files.length) return;
    releasePreview();
    livePreviewRef.current = null;
    releaseImageUrls();
    setFileName('');
    setSourceBytes(null);
    setPreview(null);
    setLivePreview(null);
    setTextPreviewBusy(false);
    setTextPreviewError('');
    setPageCount(0);
    setCurrentPage(0);
    setOverlays([]);
    setTextReplacements([]);
    setTextLines([]);
    setTextEditingEnabled(false);
    setTextLinesLoading(false);
    setTextEditNotice('');
    setSelectedTextLineId(null);
    setTextDraft('');
    textLinesCacheRef.current.clear();
    textReadRequestRef.current += 1;
    setSelectedId(null);
    setOutput(null);
    if (files.length !== 1) {
      showStatus('Choose one PDF at a time to edit.', true);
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
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdfPreview = await getDocument({ data: bytes.slice() }).promise;
      if (!pdfPreview.numPages) {
        await pdfPreview.destroy();
        throw new Error('This PDF does not contain any pages.');
      }
      previewRef.current = pdfPreview;
      setFileName(file.name);
      setSourceBytes(bytes);
      setPreview(pdfPreview);
      setPageCount(pdfPreview.numPages);
      showStatus(`PDF ready: ${pdfPreview.numPages} page${pdfPreview.numPages === 1 ? '' : 's'}. Load selectable text to edit it, or add an overlay.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF could not be opened.', true);
    } finally {
      setBusy(false);
    }
  }

  async function loadExistingText(pageIndex = currentPage): Promise<void> {
    if (!sourceBytes) return;
    setTextEditingEnabled(true);
    setTextLinesLoading(true);
    setTextEditNotice('Loading local text-editing engine and reading this page…');
    setTextLines([]);
    setSelectedTextLineId(null);
    setSelectedId(null);
    setTextDraft('');
    const requestId = ++textReadRequestRef.current;
    try {
      const cached = textLinesCacheRef.current.get(pageIndex);
      const lines = cached ?? await inspectExistingText(sourceBytes, pageIndex);
      if (requestId !== textReadRequestRef.current) return;
      textLinesCacheRef.current.set(pageIndex, lines);
      setTextLines(lines);
      setTextEditNotice(lines.length
        ? `${lines.length} selectable text line${lines.length === 1 ? '' : 's'}. Choose a complete line to replace.`
        : 'No selectable text found on this page. Scanned pages and outlined text are not editable here.');
    } catch (error) {
      if (requestId !== textReadRequestRef.current) return;
      setTextLines([]);
      setTextEditNotice(error instanceof Error ? error.message : 'Existing text could not be read on this page.');
    } finally {
      if (requestId === textReadRequestRef.current) setTextLinesLoading(false);
    }
  }

  function selectTextLine(line: ExistingTextLine): void {
    setSelectedTextLineId(line.id);
    setSelectedId(null);
    const replacement = textReplacements.find((edit) => (
      edit.pageIndex === line.pageIndex && edit.lineIndex === line.lineIndex
    ));
    setTextDraft(replacement?.replacement ?? line.text);
  }

  function updateTextDraft(replacement: string): void {
    if (!selectedTextLine) return;
    setTextDraft(replacement);
    const normalizedReplacement = replacement.trim() ? replacement : '';
    setTextReplacements((current) => {
      const remaining = current.filter((edit) => (
        edit.pageIndex !== selectedTextLine.pageIndex || edit.lineIndex !== selectedTextLine.lineIndex
      ));
      if (normalizedReplacement === selectedTextLine.text) return remaining;
      return [...remaining, {
        pageIndex: selectedTextLine.pageIndex,
        lineIndex: selectedTextLine.lineIndex,
        replacement: normalizedReplacement,
      }];
    });
    setOutput(null);
    showStatus(normalizedReplacement === selectedTextLine.text
      ? 'The original line is restored in the live preview.'
      : normalizedReplacement
        ? 'The selected line is being replaced in the live preview.'
        : 'The selected line is being removed in the live preview.');
  }

  function addTextOverlay(): void {
    const overlay: TextOverlay = {
      id: crypto.randomUUID(),
      type: 'text',
      pageIndex: currentPage,
      x: 0.12,
      y: 0.12,
      width: 0.48,
      height: 0.16,
      text: 'Your text',
      fontSize: 24,
      color: '#245c43',
      alignment: 'left',
    };
    setOverlays((current) => [...current, overlay]);
    setSelectedId(overlay.id);
    setOutput(null);
    showStatus('Text overlay added. Drag it on the page to position it.');
  }

  function addShapeOverlay(shape: ShapeOverlay['shape']): void {
    const overlay: ShapeOverlay = {
      id: crypto.randomUUID(),
      type: 'shape',
      shape,
      pageIndex: currentPage,
      x: 0.18,
      y: 0.18,
      width: shape === 'line' ? 0.42 : 0.28,
      height: shape === 'line' ? 0.06 : 0.2,
      color: '#245c43',
      lineWidth: 2,
    };
    setOverlays((current) => [...current, overlay]);
    setSelectedId(overlay.id);
    setSelectedTextLineId(null);
    setOutput(null);
    showStatus(`${shape[0].toUpperCase()}${shape.slice(1)} added. Drag it on the page to position it.`);
  }

  async function addImageOverlay(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || busy) return;
    const extension = file.name.toLowerCase().split('.').pop();
    const mimeType = file.type === 'image/png' || extension === 'png'
      ? 'image/png'
      : file.type === 'image/jpeg' || extension === 'jpg' || extension === 'jpeg'
        ? 'image/jpeg'
        : null;
    if (!mimeType) {
      showStatus('Choose a PNG or JPEG image.', true);
      return;
    }

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const previewUrl = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
      imageUrlsRef.current.add(previewUrl);
      const overlay: ImageOverlay = {
        id: crypto.randomUUID(),
        type: 'image',
        pageIndex: currentPage,
        x: 0.12,
        y: 0.12,
        width: 0.38,
        height: 0.3,
        bytes,
        mimeType,
        previewUrl,
      };
      setOverlays((current) => [...current, overlay]);
      setSelectedId(overlay.id);
      setOutput(null);
      showStatus('Image overlay added. Drag or resize it on the page.');
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The image could not be read.', true);
    }
  }

  function updateTextOverlay(update: Partial<TextOverlay>): void {
    setOverlays((current) => current.map((overlay) => (
      overlay.id === selectedId && overlay.type === 'text'
        ? { ...overlay, ...update }
        : overlay
    )));
    setOutput(null);
  }

  function updateShapeOverlay(update: Partial<ShapeOverlay>): void {
    setOverlays((current) => current.map((overlay) => (
      overlay.id === selectedId && overlay.type === 'shape'
        ? { ...overlay, ...update }
        : overlay
    )));
    setOutput(null);
  }

  function removeSelectedOverlay(): void {
    const overlay = overlays.find((item) => item.id === selectedId);
    if (overlay?.type === 'image' && overlay.previewUrl) {
      URL.revokeObjectURL(overlay.previewUrl);
      imageUrlsRef.current.delete(overlay.previewUrl);
    }
    setOverlays((current) => current.filter((item) => item.id !== selectedId));
    setSelectedId(null);
    setOutput(null);
  }

  function beginPointer(
    event: PointerEvent<HTMLElement>,
    overlay: EditOverlay,
    mode: PointerInteraction['mode'],
  ): void {
    event.preventDefault();
    event.stopPropagation();
    const stage = event.currentTarget.closest<HTMLElement>('[data-page-stage]');
    if (!stage) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    interactionRef.current = {
      overlayId: overlay.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      x: overlay.x,
      y: overlay.y,
      width: overlay.width,
      height: overlay.height,
    };
    setSelectedId(overlay.id);
    setSelectedTextLineId(null);
  }

  function movePointer(event: PointerEvent<HTMLDivElement>): void {
    const interaction = interactionRef.current;
    if (!interaction) return;
    const stage = event.currentTarget.closest<HTMLElement>('[data-page-stage]');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const deltaX = (event.clientX - interaction.startX) / rect.width;
    const deltaY = (event.clientY - interaction.startY) / rect.height;
    setOverlays((current) => current.map((overlay) => {
      if (overlay.id !== interaction.overlayId) return overlay;
      if (interaction.mode === 'move') {
        return {
          ...overlay,
          x: Math.min(1 - overlay.width, Math.max(0, interaction.x + deltaX)),
          y: Math.min(1 - overlay.height, Math.max(0, interaction.y + deltaY)),
        };
      }
      return {
        ...overlay,
        width: Math.min(1 - interaction.x, Math.max(0.06, interaction.width + deltaX)),
        height: Math.min(1 - interaction.y, Math.max(0.06, interaction.height + deltaY)),
      };
    }));
    setOutput(null);
  }

  function downloadBytes(bytes: Uint8Array): void {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pdfly-edited.pdf';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadEditedPdf(): Promise<void> {
    if (!sourceBytes || busy || textPreviewBusy || textPreviewError) return;
    setBusy(true);
    setOutput(null);
    showStatus('Preparing your edited PDF…');
    try {
      const bytes = await createEditedPdf(sourceBytes, overlays, textReplacements);
      setOutput(bytes);
      downloadBytes(bytes);
      showStatus(textReplacements.length
        ? 'Edited PDF downloaded. Selected original text was removed and replaced; overlays were added separately.'
        : 'Edited PDF downloaded. Existing page content was preserved; overlays were added on top.');
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The edited PDF could not be created.', true);
    } finally {
      setBusy(false);
    }
  }

  function changePage(page: number): void {
    setCurrentPage(page);
    setSelectedId(overlays.find((overlay) => overlay.pageIndex === page)?.id ?? null);
    setSelectedTextLineId(null);
    setTextDraft('');
    if (textEditingEnabled) void loadExistingText(page);
  }

  return (
    <main className="page-wrap min-h-[65vh] py-8 md:py-12">
      <Link className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-forest" to="/tools"><ArrowLeft size={14} /> All tools</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Edit PDF</p>
          <h1 className="section-title mt-2">Edit text and add overlays</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Replace complete selectable text lines in supported PDFs, or add separate text and image overlays. Existing text edits remove the original glyphs before writing replacement text.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-2 text-[10px] font-medium text-forest"><LockKeyhole size={12} /> Processed on your device</span>
      </div>

      <section aria-label="PDF edit workspace" className="mt-7 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
        <div className="border-b border-ink/10 px-4 py-4 md:px-6">
          <h2 className="text-sm font-semibold text-ink">Choose a PDF</h2>
          <p className="mt-1 text-[11px] text-muted">One file at a time · Your original is never changed</p>
        </div>
        <div className="p-4 md:p-6">
          <UploadDropzone compact multiple={false} onFiles={(files) => void loadFiles(files)} />
          {fileName && <p className="mt-3 flex items-center gap-2 text-xs text-muted"><FileText size={14} /> <span className="truncate">{fileName}</span> · {pageCount} pages</p>}
        </div>

        {preview && (
          <div className="grid gap-5 border-t border-ink/10 p-4 md:grid-cols-[minmax(0,1fr)_250px] md:p-6">
            <div className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-3">
                <button aria-label="Previous page" className="button-secondary" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)} type="button"><ArrowLeft size={14} /> Previous</button>
                <p aria-live="polite" className="text-xs font-medium text-ink">Page {currentPage + 1} of {pageCount}</p>
                <button aria-label="Next page" className="button-secondary" disabled={currentPage + 1 >= pageCount} onClick={() => changePage(currentPage + 1)} type="button">Next <ArrowRight size={14} /></button>
              </div>
              <div
                aria-label={`Editable page ${currentPage + 1}`}
                className="relative mx-auto w-full max-w-[820px] touch-none overflow-hidden border border-ink/15 bg-white shadow-sm"
                data-page-stage
                onPointerMove={movePointer}
                onPointerUp={() => { interactionRef.current = null; }}
                style={pageSize.width ? { aspectRatio: `${pageSize.width} / ${pageSize.height}` } : undefined}
              >
                <canvas aria-label={`Preview of page ${currentPage + 1}`} className="absolute inset-0 h-full w-full" ref={canvasRef} />
                {textEditingEnabled && !textLinesLoading && pageSize.width > 0 && textLines
                  .filter((line) => line.pageIndex === currentPage)
                  .map((line) => (
                    <button
                      aria-label={`Select existing text: ${line.text}`}
                      aria-pressed={selectedTextLineId === line.id}
                      className={`absolute border-2 transition-colors ${selectedTextLineId === line.id ? 'border-amber-500 bg-amber-300/20' : 'border-transparent hover:border-amber-400/80 hover:bg-amber-200/10'}`}
                      key={line.id}
                      onClick={() => selectTextLine(line)}
                      title={`Edit line: ${line.text}`}
                      type="button"
                      style={{
                        left: `${line.x / pageSize.width * 100}%`,
                        top: `${line.topY / pageSize.height * 100}%`,
                        width: `${line.width / pageSize.width * 100}%`,
                        height: `${line.height / pageSize.height * 100}%`,
                      }}
                    />
                ))}
                {pageOverlays.map((overlay) => (
                  <div
                    aria-label={`${overlay.type === 'shape' ? overlay.shape : overlay.type} overlay`}
                    className={`absolute cursor-move select-none ${overlay.type !== 'shape' ? 'border' : ''} ${selectedId === overlay.id ? 'z-10 border-forest ring-2 ring-forest/30' : 'border-transparent hover:border-forest/50'}`}
                    key={overlay.id}
                    onPointerDown={(event) => beginPointer(event, overlay, 'move')}
                    onPointerMove={movePointer}
                    onPointerUp={() => { interactionRef.current = null; }}
                    style={{
                      left: `${overlay.x * 100}%`,
                      top: `${overlay.y * 100}%`,
                      width: `${overlay.width * 100}%`,
                      height: `${overlay.height * 100}%`,
                    }}
                  >
                    {overlay.type === 'text' ? (
                      <span className="block h-full overflow-hidden whitespace-pre-wrap break-words p-1" style={{
                        color: overlay.color,
                        fontSize: pageSize.width ? `${overlay.fontSize * (canvasRef.current?.getBoundingClientRect().width ?? 0) / pageSize.width}px` : `${overlay.fontSize}px`,
                        lineHeight: 1.2,
                        textAlign: overlay.alignment,
                      }}>{overlay.text}</span>
                    ) : overlay.type === 'image' ? (
                      <img alt="" className="pointer-events-none h-full w-full object-contain" draggable={false} src={overlay.previewUrl ?? ''} />
                    ) : overlay.shape === 'line' ? (
                      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                        <line
                          stroke={overlay.color}
                          strokeWidth={pageSize.width
                            ? overlay.lineWidth * (canvasRef.current?.getBoundingClientRect().width ?? 0) / pageSize.width
                            : overlay.lineWidth}
                          vectorEffect="non-scaling-stroke"
                          x1="1"
                          x2="99"
                          y1="1"
                          y2="99"
                        />
                      </svg>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 border ${overlay.shape === 'ellipse' ? 'rounded-full' : ''}`}
                        style={{
                          borderColor: overlay.color,
                          borderWidth: pageSize.width
                            ? `${overlay.lineWidth * (canvasRef.current?.getBoundingClientRect().width ?? 0) / pageSize.width}px`
                            : `${overlay.lineWidth}px`,
                        }}
                      />
                    )}
                    {selectedId === overlay.id && (
                      <span
                        aria-label="Resize overlay"
                        className="absolute -bottom-2 -right-2 size-4 cursor-nwse-resize rounded-sm border-2 border-white bg-forest shadow"
                        onPointerDown={(event) => beginPointer(event, overlay, 'resize')}
                        onPointerMove={movePointer}
                        onPointerUp={() => { interactionRef.current = null; }}
                      />
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-2 text-center text-[10px] text-muted">Drag an overlay to move it. Use its corner handle to resize.</p>
            </div>

            <aside className="space-y-4 rounded-xl border border-ink/10 bg-paper/50 p-4">
              <div>
                <h2 className="text-xs font-semibold text-ink">Edit existing text</h2>
                <p className="mt-1 text-[10px] leading-5 text-muted">Replace a complete selectable text line. PDFly removes its original glyphs before writing the replacement.</p>
                {!textEditingEnabled ? (
                  <button className="button-secondary mt-3 w-full justify-start" onClick={() => void loadExistingText()} type="button">
                    <Pencil size={14} /> Select existing text
                  </button>
                ) : (
                  <>
                    <p aria-live="polite" className={`mt-2 text-[10px] leading-5 ${textEditNotice.includes('supports only') ? 'text-red-700' : 'text-muted'}`} role="status">{textLinesLoading ? 'Loading existing text…' : textEditNotice}</p>
                    {textLines.length > 0 && (
                      <div aria-label="Selectable text lines" className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                        {textLines.map((line) => {
                          const changed = textReplacements.some((edit) => edit.pageIndex === line.pageIndex && edit.lineIndex === line.lineIndex);
                          return (
                            <button
                              aria-label={`Edit text line: ${line.text}`}
                              aria-pressed={selectedTextLineId === line.id}
                              className={`block w-full truncate rounded-md border px-2 py-1.5 text-left text-[10px] ${selectedTextLineId === line.id ? 'border-forest bg-sage text-forest' : 'border-ink/10 bg-white text-ink'}`}
                              key={line.id}
                              onClick={() => selectTextLine(line)}
                              type="button"
                            >
                              {line.text}{changed ? ' · changed' : ''}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedTextLine && (
                      <div className="mt-3 space-y-2">
                        <label className="block text-[10px] font-medium text-muted">Edit selected line
                          <input
                            aria-label="Replacement text"
                            className="mt-1 w-full rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-xs text-ink focus:border-forest/50 focus:outline-none focus:ring-2 focus:ring-forest/10"
                            onChange={(event) => updateTextDraft(event.currentTarget.value)}
                            type="text"
                            value={textDraft}
                          />
                        </label>
                        <p className="text-[9px] leading-4 text-muted">Edit the line here; the PDF page preview updates automatically. Clear the field to remove the line.</p>
                      </div>
                    )}
                  </>
                )}
                <p className="mt-2 text-[9px] leading-4 text-muted">Click a highlighted text line on the page to select it. Only unrotated, uncropped pages with selectable text are supported. Replacement styling is approximated with a built-in font; use one line of text. The local MuPDF.js engine (AGPL-3.0-or-later) loads only when requested.</p>
                {textPreviewBusy && <p aria-live="polite" className="mt-2 text-[10px] text-muted" role="status">Updating the page preview…</p>}
                {textPreviewError && <p aria-live="assertive" className="mt-2 text-[10px] text-red-700" role="alert">{textPreviewError}</p>}
              </div>

              <div className="border-t border-ink/10 pt-4">
              <div>
                <h2 className="text-xs font-semibold text-ink">Add to page</h2>
                <div className="mt-3 grid gap-2">
                  <button className="button-secondary w-full justify-start" onClick={addTextOverlay} type="button"><Plus size={15} /> Add text</button>
                  <label className="button-secondary w-full cursor-pointer justify-start">
                    <ImagePlus size={15} /> Add image
                    <input accept="image/png,image/jpeg,.png,.jpg,.jpeg" className="sr-only" onChange={(event) => void addImageOverlay(event)} type="file" />
                  </label>
                </div>
                <fieldset className="mt-3">
                  <legend className="text-[10px] font-medium text-muted">Add shape</legend>
                  <div className="mt-1 grid grid-cols-3 gap-1.5">
                    <button className="button-secondary min-h-9 px-2 text-[10px]" onClick={() => addShapeOverlay('rectangle')} type="button"><Square size={14} /> Rectangle</button>
                    <button className="button-secondary min-h-9 px-2 text-[10px]" onClick={() => addShapeOverlay('ellipse')} type="button"><Circle size={14} /> Ellipse</button>
                    <button className="button-secondary min-h-9 px-2 text-[10px]" onClick={() => addShapeOverlay('line')} type="button"><Minus size={14} /> Line</button>
                  </div>
                </fieldset>
              </div>

              {selectedOverlay && (
                <div className="border-t border-ink/10 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-ink">Selected {selectedOverlay.type} overlay</h2>
                    <button aria-label="Remove selected overlay" className="page-control text-red-700" onClick={removeSelectedOverlay} type="button"><Trash2 size={15} /></button>
                  </div>
                  {isTextOverlay(selectedOverlay) ? (
                    <div className="mt-3 space-y-3">
                      <label className="block text-[10px] font-medium text-muted">Text
                        <textarea className="mt-1 min-h-20 w-full rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-xs text-ink focus:border-forest/50 focus:outline-none focus:ring-2 focus:ring-forest/10" onChange={(event) => updateTextOverlay({ text: event.currentTarget.value })} value={selectedOverlay.text} />
                      </label>
                      <label className="block text-[10px] font-medium text-muted">Font size · points
                        <input className="mt-1 w-full rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-xs text-ink" max="144" min="4" onChange={(event) => updateTextOverlay({ fontSize: Number(event.currentTarget.value) })} type="number" value={selectedOverlay.fontSize} />
                      </label>
                      <label className="flex items-center justify-between text-[10px] font-medium text-muted">Text color
                        <input aria-label="Text color" className="size-8 cursor-pointer rounded border border-ink/15 bg-white p-0.5" onChange={(event) => updateTextOverlay({ color: event.currentTarget.value })} type="color" value={selectedOverlay.color} />
                      </label>
                      <fieldset>
                        <legend className="text-[10px] font-medium text-muted">Alignment</legend>
                        <div className="mt-1 flex gap-1">
                          {([
                            ['left', AlignLeft],
                            ['center', AlignCenter],
                            ['right', AlignRight],
                          ] as const).map(([alignment, Icon]) => (
                            <button
                              aria-label={`Align ${alignment}`}
                              aria-pressed={selectedOverlay.alignment === alignment}
                              className={`page-control border ${selectedOverlay.alignment === alignment ? 'border-forest/30 bg-sage text-forest' : 'border-ink/10 bg-white'}`}
                              key={alignment}
                              onClick={() => updateTextOverlay({ alignment })}
                              type="button"
                            ><Icon size={15} /></button>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                  ) : isShapeOverlay(selectedOverlay) ? (
                    <div className="mt-3 space-y-3">
                      <p className="text-[10px] text-muted">Outline {selectedOverlay.shape} · drag to move, use the corner handle to resize</p>
                      <label className="flex items-center justify-between text-[10px] font-medium text-muted">Stroke color
                        <input aria-label="Shape stroke color" className="size-8 cursor-pointer rounded border border-ink/15 bg-white p-0.5" onChange={(event) => updateShapeOverlay({ color: event.currentTarget.value })} type="color" value={selectedOverlay.color} />
                      </label>
                      <label className="block text-[10px] font-medium text-muted">Stroke width · points
                        <input aria-label="Shape stroke width" className="mt-1 w-full accent-[#245c43]" max="20" min="0.5" onChange={(event) => updateShapeOverlay({ lineWidth: Number(event.currentTarget.value) })} step="0.5" type="range" value={selectedOverlay.lineWidth} />
                        <span className="mt-1 block text-right font-normal">{selectedOverlay.lineWidth} pt</span>
                      </label>
                    </div>
                  ) : (
                    <p className="mt-2 flex items-center gap-2 break-all text-[10px] text-muted"><FileImage size={13} /> Image overlay · drag or resize on the page</p>
                  )}
                </div>
              )}

              <div className="border-t border-ink/10 pt-4">
                <p className="text-[10px] leading-5 text-muted">Text, image, and outline shape overlays are added above the page content; they do not remove or alter existing page elements. Existing-text replacement is a separate, line-based operation.</p>
              </div>
              </div>
            </aside>
          </div>
        )}

        {status && <p aria-live="polite" className={`px-4 pb-4 text-xs md:px-6 ${isError ? 'text-red-700' : 'text-forest'}`} role="status">{status}</p>}
        {preview && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 bg-paper/70 px-4 py-4 md:px-6">
            <p className="max-w-lg text-[10px] leading-5 text-muted"><LockKeyhole className="mr-1 inline text-forest" size={12} /> PDF and image bytes remain in browser memory. The original file is never overwritten.</p>
            <button className="button-primary" disabled={busy || textPreviewBusy || Boolean(textPreviewError)} onClick={() => void downloadEditedPdf()} type="button">
              {busy || textPreviewBusy ? <><LoaderCircle className="animate-spin" size={15} /> Updating…</> : <><Download size={15} /> Download edited PDF</>}
            </button>
            {output && <button className="button-secondary" disabled={busy} onClick={() => downloadBytes(output)} type="button">Download again</button>}
          </div>
        )}
      </section>
      <p className="mt-4 text-center text-[10px] leading-5 text-muted">Encrypted files and very large documents may exceed browser processing limits.</p>
    </main>
  );
}
