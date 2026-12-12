import { describe, expect, it } from 'vitest';
import { parsePageRanges, splitIntoEqualGroups } from './page-ranges';

describe('parsePageRanges', () => {
  it('creates ordered output groups from individual pages and ranges', () => {
    expect(parsePageRanges('1-2, 5; 3-4; 6', 6)).toEqual([[1, 2, 5], [3, 4], [6]]);
  });

  it('rejects empty input and empty output groups', () => {
    expect(() => parsePageRanges('', 6)).toThrow('Enter at least one page range');
    expect(() => parsePageRanges('1-2;;4', 6)).toThrow('Each output PDF needs');
    expect(() => parsePageRanges('1,,3', 6)).toThrow('Use commas between ranges');
  });

  it('rejects malformed, descending, out-of-bounds, and duplicate pages', () => {
    expect(() => parsePageRanges('1-x', 6)).toThrow('not a valid page');
    expect(() => parsePageRanges('4-2', 6)).toThrow('descending');
    expect(() => parsePageRanges('1-7', 6)).toThrow('outside this PDF');
    expect(() => parsePageRanges('1, 1-2', 6)).toThrow('more than once');
  });

  it('requires a valid source page count', () => {
    expect(() => parsePageRanges('1', 0)).toThrow('at least one page');
  });
});

describe('splitIntoEqualGroups', () => {
  it('creates sequential groups and keeps the final partial group', () => {
    expect(splitIntoEqualGroups(5, 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('rejects empty documents and non-positive or fractional group sizes', () => {
    expect(() => splitIntoEqualGroups(0, 2)).toThrow('at least one page');
    expect(() => splitIntoEqualGroups(5, 0)).toThrow('positive whole number');
    expect(() => splitIntoEqualGroups(5, 1.5)).toThrow('positive whole number');
  });
});
