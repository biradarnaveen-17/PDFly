import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { createPdf } from './export-pdf';
import type { PageReference } from './page-order';

async function sourceWithPageSizes(...sizes: Array<[number, number]>): Promise<ArrayBuffer> {
  const document = await PDFDocument.create();
  for (const size of sizes) document.addPage(size);
  const saved = await document.save();
  return saved.buffer.slice(saved.byteOffset, saved.byteOffset + saved.byteLength) as ArrayBuffer;
}

describe('PDF export', () => {
  it('combines selected pages in order and applies their rotations', async () => {
    const sources = new Map([
      ['first', await sourceWithPageSizes([200, 300], [400, 500])],
      ['second', await sourceWithPageSizes([600, 700])],
    ]);
    const pages: PageReference[] = [
      { id: 'a', sourceId: 'first', sourcePage: 2, rotation: 90 },
      { id: 'b', sourceId: 'second', sourcePage: 1, rotation: 0 },
      { id: 'c', sourceId: 'first', sourcePage: 1, rotation: 270 },
    ];

    const output = await PDFDocument.load(await createPdf(pages, sources));
    const exportedPages = output.getPages();
    expect(exportedPages).toHaveLength(3);
    expect(exportedPages.map((page) => page.getSize())).toEqual([
      { width: 400, height: 500 },
      { width: 600, height: 700 },
      { width: 200, height: 300 },
    ]);
    expect(exportedPages.map((page) => page.getRotation().angle)).toEqual([90, 0, 270]);
  });

  it('rejects empty output and missing source pages', async () => {
    await expect(createPdf([], new Map())).rejects.toThrow('Add at least one page');
    await expect(
      createPdf(
        [{ id: 'missing', sourceId: 'unknown', sourcePage: 1, rotation: 0 }],
        new Map(),
      ),
    ).rejects.toThrow('source document is no longer available');
  });
});
