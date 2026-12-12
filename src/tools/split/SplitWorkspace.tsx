import { PDFDocument } from 'pdf-lib';
import { ArrowLeft, ArrowRight, Download, FileText, LoaderCircle, LockKeyhole, Scissors } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import UploadDropzone from '../../components/UploadDropzone';
import { isPdfFile } from '../merge/file-validation';
import { parsePageRanges, splitIntoEqualGroups } from './page-ranges';
import { createSplitPdfs } from './split-pdf';

type SplitMode = 'ranges' | 'equal-groups';

interface SplitOutput {
  name: string;
  pages: number[];
  bytes: Uint8Array;
}

export default function SplitWorkspace() {
  const [fileName, setFileName] = useState('');
  const [sourcePdf, setSourcePdf] = useState<PDFDocument | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangeInput, setRangeInput] = useState('');
  const [pagesPerGroup, setPagesPerGroup] = useState('');
  const [outputs, setOutputs] = useState<SplitOutput[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [isError, setIsError] = useState(false);

  async function loadFiles(files: File[]): Promise<void> {
    if (busy) return;
    if (!files.length) return;
    setFileName('');
    setSourcePdf(null);
    setPageCount(0);
    setOutputs([]);
    setRangeInput('');
    if (files.length !== 1) {
      showStatus('Choose one PDF at a time to split.', true);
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
      const pdf = await PDFDocument.load(bytes);
      const count = pdf.getPageCount();
      if (!count) throw new Error('This PDF does not contain any pages.');
      setFileName(file.name);
      setSourcePdf(pdf);
      setPageCount(count);
      showStatus(`PDF ready: ${count} page${count === 1 ? '' : 's'}. Choose ranges or an equal page-group size.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF could not be opened.', true);
    } finally {
      setBusy(false);
    }
  }

  function showStatus(message: string, error = false): void {
    setStatus(message);
    setIsError(error);
  }

  function setSplitMode(nextMode: SplitMode): void {
    setMode(nextMode);
    setOutputs([]);
    showStatus('');
  }

  async function splitPdf(): Promise<void> {
    if (!sourcePdf || busy) return;
    setBusy(true);
    setOutputs([]);

    try {
      const groups = mode === 'ranges'
        ? parsePageRanges(rangeInput, pageCount)
        : splitIntoEqualGroups(pageCount, Number(pagesPerGroup));
      showStatus(`Creating ${groups.length} PDF${groups.length === 1 ? '' : 's'}…`);
      const documents = await createSplitPdfs(sourcePdf, groups);
      setOutputs(documents.map((bytes, index) => ({
        name: `pdfly-split-${String(index + 1).padStart(2, '0')}.pdf`,
        pages: groups[index],
        bytes,
      })));
      showStatus(`Created ${documents.length} PDF${documents.length === 1 ? '' : 's'}. Download each file below.`);
    } catch (error) {
      showStatus(error instanceof Error ? error.message : 'The PDF could not be split.', true);
    } finally {
      setBusy(false);
    }
  }

  function downloadOutput(output: SplitOutput): void {
    const url = URL.createObjectURL(new Blob([output.bytes], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = output.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="page-wrap min-h-[65vh] py-8 md:py-12">
      <Link className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-forest" to="/tools"><ArrowLeft size={14} /> All tools</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Organize PDF</p>
          <h1 className="section-title mt-2">Split PDF</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Create separate PDFs from page ranges or equal-size groups. Each result is prepared in your browser and downloaded individually.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3 py-2 text-[10px] font-medium text-forest"><LockKeyhole size={12} /> Processed on your device</span>
      </div>

      <section aria-label="PDF split workspace" className="mt-7 overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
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
            <fieldset>
              <legend className="text-xs font-semibold text-ink">How would you like to split it?</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${mode === 'ranges' ? 'border-forest/40 bg-sage/40' : 'border-ink/10 bg-white'}`}>
                  <input checked={mode === 'ranges'} className="mt-0.5 accent-[#245c43]" name="split-mode" onChange={() => setSplitMode('ranges')} type="radio" value="ranges" />
                  <span><span className="block text-xs font-semibold text-ink">Page ranges</span><span className="mt-1 block text-[10px] leading-5 text-muted">Choose pages for each output PDF.</span></span>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${mode === 'equal-groups' ? 'border-forest/40 bg-sage/40' : 'border-ink/10 bg-white'}`}>
                  <input checked={mode === 'equal-groups'} className="mt-0.5 accent-[#245c43]" name="split-mode" onChange={() => setSplitMode('equal-groups')} type="radio" value="equal-groups" />
                  <span><span className="block text-xs font-semibold text-ink">Equal page groups</span><span className="mt-1 block text-[10px] leading-5 text-muted">Split into files of the same page count.</span></span>
                </label>
              </div>
            </fieldset>

            {mode === 'ranges' ? (
              <div className="mt-5">
                <label className="block text-xs font-semibold text-ink" htmlFor="page-ranges">Page ranges</label>
                <input
                  autoComplete="off"
                  className="mt-2 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:border-forest/50 focus:outline-none focus:ring-2 focus:ring-forest/10"
                  id="page-ranges"
                  onChange={(event) => setRangeInput(event.currentTarget.value)}
                  placeholder="For example: 1-3, 5; 6-8; 9"
                  value={rangeInput}
                />
                <p className="mt-2 text-[10px] leading-5 text-muted">Separate ranges in one PDF with commas. Use semicolons to start another output. Page numbers run from 1 to {pageCount}; a single page such as <code className="text-ink">4</code> makes its own PDF.</p>
              </div>
            ) : (
              <div className="mt-5 max-w-sm">
                <label className="block text-xs font-semibold text-ink" htmlFor="pages-per-group">Pages per output PDF</label>
                <input
                  className="mt-2 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:border-forest/50 focus:outline-none focus:ring-2 focus:ring-forest/10"
                  id="pages-per-group"
                  min="1"
                  onChange={(event) => setPagesPerGroup(event.currentTarget.value)}
                  placeholder="For example: 10"
                  step="1"
                  type="number"
                  value={pagesPerGroup}
                />
                <p className="mt-2 text-[10px] leading-5 text-muted">The final output may contain fewer pages when the document doesn't divide evenly.</p>
              </div>
            )}

            <button className="button-primary mt-5" disabled={busy} onClick={() => void splitPdf()} type="button">
              {busy ? <><LoaderCircle className="animate-spin" size={15} /> Working…</> : <><Scissors size={15} /> Create split PDFs <ArrowRight size={15} /></>}
            </button>
          </div>
        )}

        {status && <p aria-live="polite" className={`px-4 pb-4 text-xs md:px-6 ${isError ? 'text-red-700' : 'text-forest'}`} role="status">{status}</p>}

        {outputs.length > 0 && (
          <div className="border-t border-ink/10 bg-paper/50 px-4 py-5 md:px-6">
            <h2 className="text-sm font-semibold text-ink">Your split files <span className="ml-1 text-xs font-normal text-muted">({outputs.length})</span></h2>
            <p className="mt-1 text-[11px] text-muted">Download each PDF separately. Your browser may ask permission for multiple downloads.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {outputs.map((output) => (
                <article className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-white p-3" key={output.name}>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-ink">{output.name}</span>
                    <span className="mt-1 block text-[10px] text-muted">{output.pages.length} page{output.pages.length === 1 ? '' : 's'} · {output.pages.join(', ')}</span>
                  </span>
                  <button aria-label={`Download ${output.name}`} className="grid size-9 shrink-0 place-items-center rounded-lg border border-ink/10 text-forest transition hover:bg-sage" onClick={() => downloadOutput(output)} type="button">
                    <Download size={15} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-ink/10 bg-paper/70 px-4 py-4 text-[10px] leading-5 text-muted md:px-6">
          <LockKeyhole className="shrink-0 text-forest" size={12} />
          The split PDFs are temporary browser memory until you leave this page. No file is sent to a server.
        </div>
      </section>
      <p className="mt-4 text-center text-[10px] leading-5 text-muted">Encrypted files and very large PDFs may exceed browser processing limits.</p>
    </main>
  );
}
