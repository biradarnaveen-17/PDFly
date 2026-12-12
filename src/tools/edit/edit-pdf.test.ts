import { degrees, PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { createEditedPdf, inspectExistingText, type EditOverlay, type ShapeOverlay } from './edit-pdf';

async function sourcePdf(): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.addPage([600, 800]);
  return document.save();
}

function textOverlay(overrides: Partial<Extract<EditOverlay, { type: 'text' }>> = {}): Extract<EditOverlay, { type: 'text' }> {
  return {
    id: 'text-1',
    type: 'text',
    pageIndex: 0,
    x: 0.1,
    y: 0.1,
    width: 0.6,
    height: 0.2,
    text: 'Overlay text',
    fontSize: 24,
    color: '#245c43',
    alignment: 'center',
    ...overrides,
  };
}

function shapeOverlay(overrides: Partial<ShapeOverlay> = {}): ShapeOverlay {
  return {
    id: 'shape-1',
    type: 'shape',
    shape: 'rectangle',
    pageIndex: 0,
    x: 0.1,
    y: 0.1,
    width: 0.2,
    height: 0.16,
    color: '#245c43',
    lineWidth: 3,
    ...overrides,
  };
}

function pngBytes(): Uint8Array {
  return new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
    0, 0, 0, 1, 0, 0, 0, 1, 8, 4, 0, 0, 0, 181, 28, 12, 2, 0, 0,
    0, 11, 73, 68, 65, 84, 120, 218, 99, 252, 255, 31, 0, 3, 3, 2,
    0, 239, 163, 102, 212, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
  ]);
}

describe('createEditedPdf', () => {
  it('creates a reopenable PDF with a text overlay resource', async () => {
    const output = await createEditedPdf(await sourcePdf(), [textOverlay()]);
    const reopened = await PDFDocument.load(output);

    expect(output.slice(0, 5)).toEqual(new Uint8Array([37, 80, 68, 70, 45]));
    expect(reopened.getPageCount()).toBe(1);
    expect(reopened.getPage(0).node.normalizedEntries().Font.keys().length).toBeGreaterThan(0);
  });

  it('embeds a PNG image overlay in the output page', async () => {
    const overlay: EditOverlay = {
      id: 'image-1',
      type: 'image',
      pageIndex: 0,
      x: 0.2,
      y: 0.3,
      width: 0.4,
      height: 0.4,
      bytes: pngBytes(),
      mimeType: 'image/png',
    };

    const output = await createEditedPdf(await sourcePdf(), [overlay]);
    const reopened = await PDFDocument.load(output);

    expect(reopened.getPageCount()).toBe(1);
    expect(reopened.getPage(0).node.normalizedEntries().XObject.keys().length).toBeGreaterThan(0);
  });

  it('draws visible rectangle, ellipse, and line overlays in a reopenable PDF', async () => {
    const shapes: ShapeOverlay[] = [
      shapeOverlay({ id: 'rectangle', shape: 'rectangle', x: 0.08, y: 0.08 }),
      shapeOverlay({ id: 'ellipse', shape: 'ellipse', x: 0.4, y: 0.08 }),
      shapeOverlay({ id: 'line', shape: 'line', x: 0.08, y: 0.42, width: 0.32, height: 0.12 }),
    ];
    const output = await createEditedPdf(await sourcePdf(), shapes);
    const reopened = await PDFDocument.load(output);
    const mupdf = await import('mupdf');
    const document = new mupdf.PDFDocument(output);
    const page = document.loadPage(0);
    const pixmap = page.toPixmap(
      mupdf.Matrix.identity,
      mupdf.ColorSpace.DeviceRGB,
      false,
      false,
    );
    const pixels = pixmap.getPixels();
    const components = pixmap.getNumberOfComponents();
    const renderedWidth = pixmap.getWidth();
    const countGreenPixels = (left: number, top: number, right: number, bottom: number) => {
      let count = 0;
      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          const offset = (y * renderedWidth + x) * components;
          if (pixels[offset + 1] > pixels[offset] * 1.4 && pixels[offset + 1] > pixels[offset + 2] * 1.1) count += 1;
        }
      }
      return count;
    };

    expect(reopened.getPageCount()).toBe(1);
    expect(countGreenPixels(45, 50, 180, 230)).toBeGreaterThan(20);
    expect(countGreenPixels(230, 50, 390, 230)).toBeGreaterThan(20);
    expect(countGreenPixels(45, 300, 270, 460)).toBeGreaterThan(20);
    pixmap.destroy();
    page.destroy();
    document.destroy();
  });

  it('creates reopenable text and image overlays on a quarter-turned page', async () => {
    const document = await PDFDocument.create();
    const page = document.addPage([600, 800]);
    page.setRotation(degrees(90));
    const image: EditOverlay = {
      id: 'rotated-image',
      type: 'image',
      pageIndex: 0,
      x: 0.2,
      y: 0.25,
      width: 0.3,
      height: 0.2,
      bytes: pngBytes(),
      mimeType: 'image/png',
    };

    const output = await createEditedPdf(await document.save(), [textOverlay(), image]);
    const reopened = await PDFDocument.load(output);
    const reopenedPage = reopened.getPage(0);

    expect(reopened.getPageCount()).toBe(1);
    expect(reopenedPage.getRotation().angle).toBe(90);
    expect(reopenedPage.node.normalizedEntries().Font.keys().length).toBeGreaterThan(0);
    expect(reopenedPage.node.normalizedEntries().XObject.keys().length).toBeGreaterThan(0);
  });

  it('replaces existing page text, preserves other text and page count, and reopens', async () => {
    const source = await PDFDocument.create();
    const page = source.addPage([600, 800]);
    const font = await source.embedFont(StandardFonts.Helvetica);
    page.drawText('Original Title', { x: 60, y: 720, size: 18, font });
    page.drawText('Keep this sentence', { x: 60, y: 670, size: 12, font });
    const sourceBytes = await source.save();
    const lines = await inspectExistingText(sourceBytes, 0);

    expect(lines.map((line) => line.text)).toContain('Original Title');
    const output = await createEditedPdf(sourceBytes, [], [{
      pageIndex: 0,
      lineIndex: lines.find((line) => line.text === 'Original Title')!.lineIndex,
      replacement: 'Revised Title',
    }]);
    const reopened = await PDFDocument.load(output);
    const parsed = await getDocument({ data: output.slice() }).promise;
    const textContent = await (await parsed.getPage(1)).getTextContent();
    const extractedText = textContent.items
      .filter((item) => 'str' in item)
      .map((item) => 'str' in item ? item.str : '')
      .join(' ');
    const mupdf = await import('mupdf');
    const renderedDocument = new mupdf.PDFDocument(output);
    const renderedPage = renderedDocument.loadPage(0);
    const pixmap = renderedPage.toPixmap(
      mupdf.Matrix.identity,
      mupdf.ColorSpace.DeviceRGB,
      false,
      false,
    );
    const pixels = pixmap.getPixels();
    const components = pixmap.getNumberOfComponents();
    const renderedWidth = pixmap.getWidth();
    let darkPixelsInReplacementBounds = 0;
    for (let y = 55; y < 100; y += 1) {
      for (let x = 55; x < 220; x += 1) {
        const offset = (y * renderedWidth + x) * components;
        if (pixels[offset] < 100 && pixels[offset + 1] < 100 && pixels[offset + 2] < 100) {
          darkPixelsInReplacementBounds += 1;
        }
      }
    }

    expect(reopened.getPageCount()).toBe(1);
    expect(extractedText).toContain('Revised Title');
    expect(extractedText).not.toContain('Original Title');
    expect(extractedText).toContain('Keep this sentence');
    expect(darkPixelsInReplacementBounds).toBeGreaterThan(0);
    pixmap.destroy();
    renderedPage.destroy();
    renderedDocument.destroy();
    await parsed.destroy();
  });

  it('rejects existing-text edits on rotated or cropped pages', async () => {
    const rotated = await PDFDocument.create();
    rotated.addPage([600, 800]).setRotation(degrees(90));
    await expect(inspectExistingText(await rotated.save(), 0)).rejects.toThrow('unrotated, uncropped');

    const cropped = await PDFDocument.create();
    cropped.addPage([600, 800]).setCropBox(10, 10, 500, 700);
    await expect(inspectExistingText(await cropped.save(), 0)).rejects.toThrow('unrotated, uncropped');
  });

  it('rejects empty or invalid PDFs and invalid overlays', async () => {
    await expect(createEditedPdf(new Uint8Array(), [])).rejects.toThrow('Choose a PDF file');
    await expect(createEditedPdf(new Uint8Array([1, 2, 3]), [])).rejects.toThrow();
    await expect(createEditedPdf(await sourcePdf(), [])).resolves.toBeInstanceOf(Uint8Array);
    await expect(createEditedPdf(await sourcePdf(), [textOverlay({ text: ' ' })])).rejects.toThrow('cannot be empty');
    await expect(createEditedPdf(await sourcePdf(), [textOverlay({ pageIndex: 2 })])).rejects.toThrow('outside this PDF');
    await expect(createEditedPdf(await sourcePdf(), [shapeOverlay({ lineWidth: 30 })])).rejects.toThrow('between 0.5 and 20');
  });
});
