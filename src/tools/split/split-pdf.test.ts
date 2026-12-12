import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { createSplitPdfs } from './split-pdf';

async function sourceDocument(): Promise<PDFDocument> {
  const document = await PDFDocument.create();
  document.addPage([100, 200]);
  document.addPage([200, 300]);
  document.addPage([300, 400]);
  document.addPage([400, 500]);
  document.addPage([500, 600]);
  return document;
}

describe('createSplitPdfs', () => {
  it('creates separate, reopenable PDFs with the requested pages and order', async () => {
    const outputs = await createSplitPdfs(await sourceDocument(), [[4, 2], [1], [3, 5]]);
    expect(outputs).toHaveLength(3);

    const reopened = await Promise.all(outputs.map((bytes) => PDFDocument.load(bytes)));
    expect(reopened.map((document) => document.getPageCount())).toEqual([2, 1, 2]);
    expect(reopened[0].getPages().map((page) => page.getWidth())).toEqual([400, 200]);
    expect(reopened[1].getPages()[0].getHeight()).toBe(200);
    expect(reopened[2].getPages().map((page) => page.getWidth())).toEqual([300, 500]);
  });

  it('rejects empty groups and out-of-bounds pages', async () => {
    const source = await sourceDocument();
    await expect(createSplitPdfs(source, [])).rejects.toThrow('Choose at least one output group');
    await expect(createSplitPdfs(source, [[]])).rejects.toThrow('at least one page');
    await expect(createSplitPdfs(source, [[0]])).rejects.toThrow('outside this PDF');
    await expect(createSplitPdfs(source, [[6]])).rejects.toThrow('outside this PDF');
  });
});
