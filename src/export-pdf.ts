import { degrees, PDFDocument } from 'pdf-lib';
import type { PageReference } from './page-order';

export async function createPdf(
  pages: PageReference[],
  sourceBytes: ReadonlyMap<string, ArrayBuffer>,
): Promise<Uint8Array> {
  if (!pages.length) throw new Error('Add at least one page before saving.');

  const output = await PDFDocument.create();
  const loadedSources = new Map<string, PDFDocument>();
  for (const page of pages) {
    let sourcePdf = loadedSources.get(page.sourceId);
    if (!sourcePdf) {
      const bytes = sourceBytes.get(page.sourceId);
      if (!bytes) throw new Error('A source document is no longer available.');
      sourcePdf = await PDFDocument.load(bytes);
      loadedSources.set(page.sourceId, sourcePdf);
    }

    if (!Number.isInteger(page.sourcePage) || page.sourcePage < 1 || page.sourcePage > sourcePdf.getPageCount()) {
      throw new Error(`Page ${page.sourcePage} is not available in its source document.`);
    }

    const [copiedPage] = await output.copyPages(sourcePdf, [page.sourcePage - 1]);
    copiedPage.setRotation(degrees((copiedPage.getRotation().angle + page.rotation) % 360));
    output.addPage(copiedPage);
  }
  return output.save();
}
