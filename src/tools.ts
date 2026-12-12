import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  BookOpenText,
  Camera,
  Check,
  CircleHelp,
  Crop,
  FileArchive,
  FileImage,
  FileOutput,
  FileSpreadsheet,
  FileText,
  FileType,
  FileUp,
  FileWarning,
  Files,
  Fingerprint,
  Languages,
  LayoutGrid,
  LockKeyhole,
  MessageSquareText,
  PackageOpen,
  PenLine,
  ScanText,
  Scissors,
  Search,
  Shield,
  Signature,
  Stamp,
  TableProperties,
  TextCursorInput,
  Type,
  UnlockKeyhole,
  WandSparkles,
} from 'lucide-react';

export interface PdfTool {
  name: string;
  description: string;
  icon: LucideIcon;
  href?: string;
}

export interface ToolCategory {
  name: string;
  description: string;
  icon: LucideIcon;
  tools: PdfTool[];
}

export const toolCategories: ToolCategory[] = [
  {
    name: 'Organize PDF',
    description: 'Arrange, combine, and prepare your pages.',
    icon: Files,
    tools: [
      { name: 'Merge PDF', description: 'Combine PDFs and arrange pages in one file.', icon: Files, href: '/tools/merge' },
      { name: 'Split PDF', description: 'Create separate PDFs from selected page ranges or equal-size groups.', icon: Scissors, href: '/tools/split' },
      { name: 'Organize PDF', description: 'Reorder, rotate, and remove pages.', icon: LayoutGrid },
      { name: 'Remove PDF pages', description: 'Remove selected pages from a document.', icon: FileOutput },
      { name: 'Extract PDF pages', description: 'Select page previews and save them as a new document.', icon: FileUp, href: '/tools/extract' },
      { name: 'Rotate PDF', description: 'Turn pages to the right orientation.', icon: ArrowLeftRight },
      { name: 'Scan to PDF', description: 'Create a PDF from camera captures or images.', icon: Camera },
    ],
  },
  {
    name: 'Optimize PDF',
    description: 'Improve or recover your documents.',
    icon: WandSparkles,
    tools: [
      { name: 'Compress PDF', description: 'Reduce PDF size where the content allows.', icon: FileArchive },
      { name: 'Repair PDF', description: 'Attempt to recover a damaged PDF.', icon: FileWarning },
      { name: 'OCR PDF', description: 'Recognize text in scanned pages.', icon: ScanText },
    ],
  },
  {
    name: 'Convert PDF',
    description: 'Export a PDF to formats you can use.',
    icon: FileType,
    tools: [
      { name: 'PDF to JPG', description: 'Export PDF pages as JPG images.', icon: FileImage },
      { name: 'PDF to PNG', description: 'Export PDF pages as PNG images.', icon: FileImage },
      { name: 'PDF to Word', description: 'Convert PDF content to a Word document.', icon: FileText },
      { name: 'PDF to Excel', description: 'Convert tables to an Excel workbook.', icon: FileSpreadsheet },
      { name: 'PDF to PowerPoint', description: 'Turn PDF pages into a presentation.', icon: FileOutput },
      { name: 'PDF to TXT', description: 'Extract readable text from a PDF.', icon: TextCursorInput },
      { name: 'PDF to HTML', description: 'Export PDF content as a web document.', icon: FileType },
      { name: 'PDF to Markdown', description: 'Export extracted text as Markdown.', icon: BookOpenText },
      { name: 'PDF to PDF/A', description: 'Create an archival PDF/A document.', icon: PackageOpen },
    ],
  },
  {
    name: 'Convert to PDF',
    description: 'Create a PDF from common file formats.',
    icon: FileUp,
    tools: [
      { name: 'Word to PDF', description: 'Convert Word documents to PDF.', icon: FileText },
      { name: 'Excel to PDF', description: 'Convert spreadsheets to PDF.', icon: FileSpreadsheet },
      { name: 'PowerPoint to PDF', description: 'Convert presentations to PDF.', icon: FileOutput },
      { name: 'JPG to PDF', description: 'Create a PDF from JPG images.', icon: FileImage },
      { name: 'PNG to PDF', description: 'Create a PDF from PNG images.', icon: FileImage },
      { name: 'HTML to PDF', description: 'Save a web document as a PDF.', icon: FileType },
      { name: 'TXT to PDF', description: 'Turn a text file into a PDF.', icon: Type },
    ],
  },
  {
    name: 'Edit PDF',
    description: 'Add content and make page-level changes.',
    icon: PenLine,
    tools: [
      { name: 'Edit PDF', description: 'Replace supported text lines; add text, images, and editable shape overlays.', icon: PenLine, href: '/tools/edit' },
      { name: 'Annotate PDF', description: 'Mark up pages with comments and highlights.', icon: MessageSquareText },
      { name: 'Sign PDF', description: 'Add a visual signature to a document.', icon: Signature },
      { name: 'Watermark PDF', description: 'Add text or image watermarks.', icon: Stamp },
      { name: 'Add page numbers', description: 'Number pages in your document.', icon: Type },
      { name: 'Crop PDF', description: 'Adjust visible page boundaries.', icon: Crop },
      { name: 'Flatten PDF', description: 'Flatten supported interactive elements.', icon: FileOutput },
      { name: 'Fill PDF forms', description: 'Fill supported form fields.', icon: TextCursorInput },
      { name: 'Redact PDF', description: 'Remove supported content permanently.', icon: Shield },
    ],
  },
  {
    name: 'PDF security',
    description: 'Inspect and protect your documents.',
    icon: Shield,
    tools: [
      { name: 'Protect PDF', description: 'Add password protection to a PDF.', icon: LockKeyhole },
      { name: 'Unlock PDF', description: 'Remove protection when authorized.', icon: UnlockKeyhole },
      { name: 'Compare PDF', description: 'Compare two documents for changes.', icon: ArrowLeftRight },
      { name: 'Remove PDF metadata', description: 'Inspect and remove supported metadata.', icon: Fingerprint },
      { name: 'Validate digital signatures', description: 'Inspect signature information and limits.', icon: Check },
    ],
  },
  {
    name: 'Advanced',
    description: 'Ideas for future, optional local tools.',
    icon: CircleHelp,
    tools: [
      { name: 'Ask questions about PDF', description: 'Ask questions about a document locally.', icon: CircleHelp },
      { name: 'PDF summarizer', description: 'Create a summary on your device.', icon: BookOpenText },
      { name: 'PDF translation', description: 'Translate document text locally.', icon: Languages },
      { name: 'Extract tables', description: 'Find tabular data in your document.', icon: TableProperties },
      { name: 'Extract images', description: 'Save images embedded in a PDF.', icon: FileImage },
      { name: 'Extract text', description: 'Export text content from a PDF.', icon: TextCursorInput },
      { name: 'PDF to Handwriting', description: 'Experimental conversion concept; not available yet.', icon: PenLine },
      { name: 'Document classification', description: 'Classify documents using local models.', icon: Search },
    ],
  },
];
