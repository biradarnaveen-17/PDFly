import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { createExtractPdf } from './extract-pdf';

async function sourceDocument(): Promise<PDFDocument> {
  const document = await PDFDocument.create();
  document.addPage([100, 200]);
  document.addPage([300, 400]);
  document.addPage([500, 600]);
  return document;
}

describe('createExtractPdf', () => {
  it('creates a reopenable PDF in source-page order', async () => {
    const output = await createExtractPdf(await sourceDocument(), [3, 1]);
    const reopened = await PDFDocument.load(output);

    expect(reopened.getPages().map((page) => page.getWidth())).toEqual([100, 500]);
  });

  it('extracts one selected page', async () => {
    const output = await createExtractPdf(await sourceDocument(), [2]);
    const reopened = await PDFDocument.load(output);

    expect(reopened.getPageCount()).toBe(1);
    expect(reopened.getPages()[0].getSize()).toEqual({ width: 300, height: 400 });
  });

  it('rejects empty selections and pages outside the source document', async () => {
    const source = await sourceDocument();

    await expect(createExtractPdf(source, [])).rejects.toThrow('Select at least one page');
    await expect(createExtractPdf(source, [4])).rejects.toThrow('outside this PDF');
  });
});
