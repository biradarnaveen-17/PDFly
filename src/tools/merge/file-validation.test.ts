import { describe, expect, it } from 'vitest';
import { isPdfFile } from './file-validation';

describe('PDF file selection', () => {
  it('accepts PDF MIME types and case-insensitive PDF extensions', () => {
    expect(isPdfFile({ name: 'document', type: 'application/pdf' })).toBe(true);
    expect(isPdfFile({ name: 'document.PDF', type: 'application/octet-stream' })).toBe(true);
  });

  it('rejects other file types', () => {
    expect(isPdfFile({ name: 'document.txt', type: 'text/plain' })).toBe(false);
  });
});
