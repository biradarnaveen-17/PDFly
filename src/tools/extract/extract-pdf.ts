import { PDFDocument } from 'pdf-lib';
import { createSplitPdfs } from '../split/split-pdf';

export async function createExtractPdf(
  source: PDFDocument,
  selectedPages: readonly number[],
): Promise<Uint8Array> {
  const pages = [...new Set(selectedPages)].sort((left, right) => left - right);
  if (!pages.length) throw new Error('Select at least one page to extract.');
  const [output] = await createSplitPdfs(source, [pages]);
  return output;
}
