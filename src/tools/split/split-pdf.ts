import { PDFDocument } from 'pdf-lib';

export async function createSplitPdfs(
  source: PDFDocument,
  groups: number[][],
): Promise<Uint8Array[]> {
  if (!groups.length) throw new Error('Choose at least one output group.');
  const pageCount = source.getPageCount();
  const outputs: Uint8Array[] = [];

  for (const pages of groups) {
    if (!pages.length) throw new Error('Each output PDF must contain at least one page.');
    const seen = new Set<number>();
    for (const page of pages) {
      if (!Number.isSafeInteger(page) || page < 1 || page > pageCount) {
        throw new Error(`Page ${page} is outside this PDF (1-${pageCount}).`);
      }
      if (seen.has(page)) throw new Error(`Page ${page} appears more than once in one output PDF.`);
      seen.add(page);
    }

    const output = await PDFDocument.create();
    const copiedPages = await output.copyPages(source, pages.map((page) => page - 1));
    copiedPages.forEach((page) => output.addPage(page));
    outputs.push(await output.save());
  }
  return outputs;
}
