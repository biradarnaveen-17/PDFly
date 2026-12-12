import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';

interface OverlayBase {
  id: string;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextOverlay extends OverlayBase {
  type: 'text';
  text: string;
  fontSize: number;
  color: string;
  alignment: 'left' | 'center' | 'right';
}

export interface ImageOverlay extends OverlayBase {
  type: 'image';
  bytes: Uint8Array;
  mimeType: 'image/png' | 'image/jpeg';
  previewUrl?: string;
}

export interface ShapeOverlay extends OverlayBase {
  type: 'shape';
  shape: 'rectangle' | 'ellipse' | 'line';
  color: string;
  lineWidth: number;
}

export type EditOverlay = TextOverlay | ImageOverlay | ShapeOverlay;

export interface ExistingTextLine {
  id: string;
  pageIndex: number;
  lineIndex: number;
  text: string;
  x: number;
  topY: number;
  baselineY: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  fontStyle: string;
}

export interface ExistingTextReplacement {
  pageIndex: number;
  lineIndex: number;
  replacement: string;
}

interface StructuredTextLine {
  x: number;
  y: number;
  text: string;
  bbox: { x: number; y: number; w: number; h: number };
  font: { family: string; weight: string; style: string; size: number };
}

interface StructuredText {
  blocks: Array<{ type: string; lines?: StructuredTextLine[] }>;
}

interface PageGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  viewportWidth: number;
  viewportHeight: number;
}

function getPageGeometry(page: ReturnType<PDFDocument['getPage']>): PageGeometry {
  const box = page.getCropBox();
  const rotation = ((page.getRotation().angle % 360) + 360) % 360;
  if (![0, 90, 180, 270].includes(rotation)) {
    throw new Error('This PDF uses a page rotation that PDFly cannot edit.');
  }
  const swapsDimensions = rotation === 90 || rotation === 270;
  return {
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    rotation,
    viewportWidth: swapsDimensions ? box.height : box.width,
    viewportHeight: swapsDimensions ? box.width : box.height,
  };
}

function toPdfPoint(
  geometry: PageGeometry,
  x: number,
  y: number,
): { x: number; y: number } {
  const screenX = x * geometry.viewportWidth;
  const screenY = y * geometry.viewportHeight;
  switch (geometry.rotation) {
    case 0:
      return { x: geometry.x + screenX, y: geometry.y + geometry.height - screenY };
    case 90:
      return { x: geometry.x + screenY, y: geometry.y + screenX };
    case 180:
      return { x: geometry.x + geometry.width - screenX, y: geometry.y + screenY };
    default:
      return {
        x: geometry.x + geometry.width - screenY,
        y: geometry.y + geometry.height - screenX,
      };
  }
}

function getPdfBounds(
  geometry: PageGeometry,
  overlay: OverlayBase,
): { left: number; bottom: number; right: number; top: number } {
  const points = [
    toPdfPoint(geometry, overlay.x, overlay.y),
    toPdfPoint(geometry, overlay.x + overlay.width, overlay.y),
    toPdfPoint(geometry, overlay.x, overlay.y + overlay.height),
    toPdfPoint(geometry, overlay.x + overlay.width, overlay.y + overlay.height),
  ];
  return {
    left: Math.min(...points.map((point) => point.x)),
    bottom: Math.min(...points.map((point) => point.y)),
    right: Math.max(...points.map((point) => point.x)),
    top: Math.max(...points.map((point) => point.y)),
  };
}

function validateOverlay(overlay: EditOverlay, pageCount: number): void {
  if (!Number.isInteger(overlay.pageIndex) || overlay.pageIndex < 0 || overlay.pageIndex >= pageCount) {
    throw new Error(`Overlay page ${overlay.pageIndex + 1} is outside this PDF.`);
  }
  if (
    ![overlay.x, overlay.y, overlay.width, overlay.height].every(Number.isFinite)
    || overlay.x < 0
    || overlay.y < 0
    || overlay.width <= 0
    || overlay.height <= 0
    || overlay.x + overlay.width > 1
    || overlay.y + overlay.height > 1
  ) {
    throw new Error('Overlay position and size must fit within the page.');
  }
  if (overlay.type === 'text') {
    if (!overlay.text.trim()) throw new Error('Text overlays cannot be empty.');
    if (!Number.isFinite(overlay.fontSize) || overlay.fontSize < 4 || overlay.fontSize > 144) {
      throw new Error('Text size must be between 4 and 144 points.');
    }
    if (!/^#[\da-f]{6}$/i.test(overlay.color)) throw new Error('Choose a valid text color.');
  } else if (overlay.type === 'image' && !overlay.bytes.length) {
    throw new Error('Choose a non-empty image file.');
  } else if (overlay.type === 'shape') {
    if (!/^#[\da-f]{6}$/i.test(overlay.color)) throw new Error('Choose a valid shape color.');
    if (!Number.isFinite(overlay.lineWidth) || overlay.lineWidth < 0.5 || overlay.lineWidth > 20) {
      throw new Error('Shape line width must be between 0.5 and 20 points.');
    }
  }
}

function validateEditablePage(
  pdfPage: ReturnType<PDFDocument['getPage']>,
  bounds: number[],
): void {
  const media = pdfPage.getMediaBox();
  const crop = pdfPage.getCropBox();
  const rotation = ((pdfPage.getRotation().angle % 360) + 360) % 360;
  const tolerance = 0.01;
  const matches = (first: number, second: number) => Math.abs(first - second) <= tolerance;
  if (
    rotation !== 0
    || !matches(media.x, 0)
    || !matches(media.y, 0)
    || !matches(crop.x, media.x)
    || !matches(crop.y, media.y)
    || !matches(crop.width, media.width)
    || !matches(crop.height, media.height)
    || !matches(bounds[0], 0)
    || !matches(bounds[1], 0)
    || !matches(bounds[2], media.width)
    || !matches(bounds[3], media.height)
  ) {
    throw new Error('Editing existing text supports only unrotated, uncropped pages with selectable text.');
  }
}

function getTextLines(
  structuredText: StructuredText,
  pageIndex: number,
): ExistingTextLine[] {
  const result: ExistingTextLine[] = [];
  let lineIndex = 0;
  for (const block of structuredText.blocks) {
    if (block.type !== 'text' || !block.lines) continue;
    for (const line of block.lines) {
      const currentIndex = lineIndex;
      lineIndex += 1;
      const { x, y, w, h } = line.bbox;
      if (
        !line.text.trim()
        || ![x, y, w, h, line.y, line.font.size].every(Number.isFinite)
        || w <= 0
        || h <= 0
        || line.font.size <= 0
      ) continue;
      result.push({
        id: `${pageIndex}:${currentIndex}`,
        pageIndex,
        lineIndex: currentIndex,
        text: line.text,
        x,
        topY: y,
        baselineY: line.y,
        width: w,
        height: h,
        fontSize: line.font.size,
        fontFamily: line.font.family,
        fontWeight: line.font.weight,
        fontStyle: line.font.style,
      });
    }
  }
  return result;
}

function readPageText(page: import('mupdf').PDFPage, pageIndex: number): ExistingTextLine[] {
  const structured = page.toStructuredText('preserve-spans');
  try {
    return getTextLines(JSON.parse(structured.asJSON()) as StructuredText, pageIndex);
  } finally {
    structured.destroy();
  }
}

function validateLineIsolated(line: ExistingTextLine, pageLines: readonly ExistingTextLine[]): void {
  const overlaps = pageLines.some((other) => (
    other.lineIndex !== line.lineIndex
    && Math.min(line.x + line.width, other.x + other.width) - Math.max(line.x, other.x) > 0.5
    && Math.min(line.topY + line.height, other.topY + other.height) - Math.max(line.topY, other.topY) > 0.5
  ));
  if (overlaps) {
    throw new Error('This text line overlaps nearby text, so PDFly cannot safely replace it.');
  }
}

export async function inspectExistingText(
  sourceBytes: Uint8Array,
  pageIndex: number,
): Promise<ExistingTextLine[]> {
  if (!sourceBytes.length) throw new Error('Choose a PDF file to inspect.');
  const mupdf = await import('mupdf');
  const document = new mupdf.PDFDocument(sourceBytes.slice());
  let page: import('mupdf').PDFPage | undefined;
  try {
    const pdfDocument = await PDFDocument.load(sourceBytes);
    if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= pdfDocument.getPageCount()) {
      throw new Error('The selected page is outside this PDF.');
    }
    page = document.loadPage(pageIndex);
    validateEditablePage(pdfDocument.getPage(pageIndex), page.getBounds());
    return readPageText(page, pageIndex);
  } finally {
    page?.destroy();
    document.destroy();
  }
}

function getReplacementFont(line: ExistingTextLine): StandardFonts {
  const family = line.fontFamily.toLowerCase();
  const familyName = family.includes('mono')
    ? 'Courier'
    : family.includes('serif') && !family.includes('sans')
      ? 'TimesRoman'
      : 'Helvetica';
  const bold = /bold|heavy|black/i.test(line.fontWeight);
  const italic = /italic|oblique/i.test(line.fontStyle);
  if (familyName === 'Courier') {
    if (bold && italic) return StandardFonts.CourierBoldOblique;
    if (bold) return StandardFonts.CourierBold;
    if (italic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (familyName === 'TimesRoman') {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic;
    if (bold) return StandardFonts.TimesRomanBold;
    if (italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (bold && italic) return StandardFonts.HelveticaBoldOblique;
  if (bold) return StandardFonts.HelveticaBold;
  if (italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

async function redactExistingText(
  sourceBytes: Uint8Array,
  replacements: readonly ExistingTextReplacement[],
): Promise<{ bytes: Uint8Array; lines: ExistingTextLine[] }> {
  const mupdf = await import('mupdf');
  const document = new mupdf.PDFDocument(sourceBytes.slice());
  const pages = new Map<number, import('mupdf').PDFPage>();
  const lines: ExistingTextLine[] = [];
  try {
    const source = await PDFDocument.load(sourceBytes);
    const editsByPage = new Map<number, ExistingTextReplacement[]>();
    for (const replacement of replacements) {
      if (
        !Number.isInteger(replacement.pageIndex)
        || replacement.pageIndex < 0
        || replacement.pageIndex >= source.getPageCount()
        || !Number.isInteger(replacement.lineIndex)
        || replacement.lineIndex < 0
        || /[\r\n]/.test(replacement.replacement)
      ) {
        throw new Error('A text replacement is invalid for this PDF.');
      }
      const pageEdits = editsByPage.get(replacement.pageIndex) ?? [];
      if (pageEdits.some((edit) => edit.lineIndex === replacement.lineIndex)) {
        throw new Error('Each existing text line can only be edited once.');
      }
      pageEdits.push(replacement);
      editsByPage.set(replacement.pageIndex, pageEdits);
    }

    for (const [pageIndex, pageEdits] of editsByPage) {
      const page = document.loadPage(pageIndex);
      pages.set(pageIndex, page);
      validateEditablePage(source.getPage(pageIndex), page.getBounds());
      const pageLines = readPageText(page, pageIndex);
      for (const edit of pageEdits) {
        const line = pageLines.find((candidate) => candidate.lineIndex === edit.lineIndex);
        if (!line) throw new Error('The selected text line is no longer available.');
        validateLineIsolated(line, pageLines);
        lines.push(line);
        const annotation = page.createAnnotation('Redact');
        annotation.setRect([
          line.x,
          line.topY + line.height,
          line.x + line.width,
          line.topY,
        ]);
      }
      page.applyRedactions(
        false,
        mupdf.PDFPage.REDACT_IMAGE_NONE,
        mupdf.PDFPage.REDACT_LINE_ART_NONE,
        mupdf.PDFPage.REDACT_TEXT_REMOVE,
      );
    }

    const output = document.saveToBuffer('garbage=4,compress');
    try {
      return { bytes: new Uint8Array(output.asUint8Array()), lines };
    } finally {
      output.destroy();
    }
  } finally {
    for (const page of pages.values()) page.destroy();
    document.destroy();
  }
}

function hexToRgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return rgb(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

function wrapText(text: string, font: Awaited<ReturnType<PDFDocument['embedFont']>>, fontSize: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
  }
  return lines;
}

export async function createEditedPdf(
  sourceBytes: Uint8Array,
  overlays: readonly EditOverlay[],
  textReplacements: readonly ExistingTextReplacement[] = [],
): Promise<Uint8Array> {
  if (!sourceBytes.length) throw new Error('Choose a PDF file to edit.');
  const prepared = textReplacements.length
    ? await redactExistingText(sourceBytes, textReplacements)
    : { bytes: sourceBytes, lines: [] };
  const document = await PDFDocument.load(prepared.bytes);
  if (!document.getPageCount()) throw new Error('This PDF does not contain any pages.');

  const pages = document.getPages();
  for (const overlay of overlays) validateOverlay(overlay, pages.length);

  const replacementFontNames = new Set(
    prepared.lines
      .filter((line) => textReplacements.some((edit) => edit.pageIndex === line.pageIndex && edit.lineIndex === line.lineIndex && edit.replacement))
      .map(getReplacementFont),
  );
  const replacementFonts = new Map<StandardFonts, Awaited<ReturnType<PDFDocument['embedFont']>>>();
  for (const fontName of replacementFontNames) {
    replacementFonts.set(fontName, await document.embedFont(fontName));
  }

  for (const line of prepared.lines) {
    const edit = textReplacements.find((item) => item.pageIndex === line.pageIndex && item.lineIndex === line.lineIndex);
    if (!edit?.replacement) continue;
    const fontName = getReplacementFont(line);
    const font = replacementFonts.get(fontName);
    if (!font) continue;
    if (line.width <= 0 || !Number.isFinite(line.baselineY)) {
      throw new Error('The selected text line has unsupported positioning.');
    }
    let fontSize = Math.min(line.fontSize, line.height);
    try {
      font.encodeText(edit.replacement);
    } catch {
      throw new Error("Replacement text contains characters unsupported by PDFly's built-in fonts.");
    }
    const textWidth = font.widthOfTextAtSize(edit.replacement, fontSize);
    if (textWidth > line.width) fontSize *= line.width / textWidth;
    if (fontSize < 4) {
      throw new Error('Replacement text is too wide to fit safely in the original line.');
    }
    pages[line.pageIndex].drawText(edit.replacement, {
      x: line.x,
      y: pages[line.pageIndex].getHeight() - line.baselineY,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  }

  const font = overlays.some((overlay) => overlay.type === 'text')
    ? await document.embedFont(StandardFonts.Helvetica)
    : null;

  for (const overlay of overlays) {
    const page = pages[overlay.pageIndex];
    const geometry = getPageGeometry(page);
    const boxWidth = overlay.width * geometry.viewportWidth;
    const boxHeight = overlay.height * geometry.viewportHeight;

    if (overlay.type === 'text' && font) {
      const lines = wrapText(overlay.text, font, overlay.fontSize, boxWidth);
      const lineHeight = overlay.fontSize * 1.2;
      const visibleLineCount = Math.max(1, Math.floor(boxHeight / lineHeight));
      for (const [index, line] of lines.slice(0, visibleLineCount).entries()) {
        const lineWidth = font.widthOfTextAtSize(line, overlay.fontSize);
        const offset = overlay.alignment === 'center'
          ? (boxWidth - lineWidth) / 2
          : overlay.alignment === 'right'
            ? boxWidth - lineWidth
            : 0;
        const anchor = toPdfPoint(geometry, overlay.x + offset / geometry.viewportWidth, overlay.y + ((index + 1) * lineHeight) / geometry.viewportHeight);
        page.drawText(line, {
          x: anchor.x,
          y: anchor.y,
          size: overlay.fontSize,
          font,
          color: hexToRgb(overlay.color),
          rotate: degrees(geometry.rotation),
        });
      }
      continue;
    }

    if (overlay.type === 'shape') {
      const bounds = getPdfBounds(geometry, overlay);
      const color = hexToRgb(overlay.color);
      if (overlay.shape === 'line') {
        page.drawLine({
          start: toPdfPoint(geometry, overlay.x, overlay.y),
          end: toPdfPoint(geometry, overlay.x + overlay.width, overlay.y + overlay.height),
          thickness: overlay.lineWidth,
          color,
        });
      } else if (overlay.shape === 'rectangle') {
        page.drawRectangle({
          x: bounds.left,
          y: bounds.bottom,
          width: bounds.right - bounds.left,
          height: bounds.top - bounds.bottom,
          borderColor: color,
          borderWidth: overlay.lineWidth,
        });
      } else {
        page.drawEllipse({
          x: (bounds.left + bounds.right) / 2,
          y: (bounds.bottom + bounds.top) / 2,
          xScale: (bounds.right - bounds.left) / 2,
          yScale: (bounds.top - bounds.bottom) / 2,
          borderColor: color,
          borderWidth: overlay.lineWidth,
        });
      }
      continue;
    }

    if (overlay.type === 'image') {
      const image = overlay.mimeType === 'image/png'
        ? await document.embedPng(overlay.bytes)
        : await document.embedJpg(overlay.bytes);
      const scale = Math.min(boxWidth / image.width, boxHeight / image.height);
      const visualWidth = image.width * scale;
      const visualHeight = image.height * scale;
      const xOffset = (boxWidth - visualWidth) / 2;
      const yOffset = (boxHeight - visualHeight) / 2;
      const visualImage = {
        ...overlay,
        x: overlay.x + xOffset / geometry.viewportWidth,
        y: overlay.y + yOffset / geometry.viewportHeight,
        width: visualWidth / geometry.viewportWidth,
        height: visualHeight / geometry.viewportHeight,
      };
      const imageBounds = getPdfBounds(geometry, visualImage);
      const isQuarterTurn = geometry.rotation === 90 || geometry.rotation === 270;
      const rawWidth = isQuarterTurn ? visualHeight : visualWidth;
      const rawHeight = isQuarterTurn ? visualWidth : visualHeight;
      const anchor = geometry.rotation === 90
        ? { x: imageBounds.right, y: imageBounds.bottom }
        : geometry.rotation === 180
          ? { x: imageBounds.right, y: imageBounds.top }
          : geometry.rotation === 270
            ? { x: imageBounds.left, y: imageBounds.bottom + rawWidth }
            : { x: imageBounds.left, y: imageBounds.bottom };
      page.drawImage(image, {
        x: anchor.x,
        y: anchor.y,
        width: rawWidth,
        height: rawHeight,
        rotate: degrees(geometry.rotation),
      });
    }
  }

  return document.save();
}
