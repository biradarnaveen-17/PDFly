export function parsePageRanges(input: string, pageCount: number): number[][] {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
    throw new Error('The PDF must contain at least one page.');
  }
  if (!input.trim()) throw new Error('Enter at least one page range.');

  const groups = input.split(';');
  if (groups.some((group) => !group.trim())) {
    throw new Error('Each output PDF needs at least one page range.');
  }

  return groups.map((group) => {
    const ranges = group.split(',');
    if (ranges.some((range) => !range.trim())) {
      throw new Error('Use commas between ranges, for example 1-3, 5.');
    }

    const pages: number[] = [];
    const seen = new Set<number>();
    for (const range of ranges) {
      const match = range.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) {
        throw new Error(`“${range.trim()}” is not a valid page number or range.`);
      }

      const start = Number(match[1]);
      const end = match[2] === undefined ? start : Number(match[2]);
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < 1) {
        throw new Error('Page numbers must be positive whole numbers.');
      }
      if (start > end) throw new Error(`Page range ${start}-${end} is descending.`);
      if (end > pageCount) {
        throw new Error(`Page ${end} is outside this PDF (1-${pageCount}).`);
      }

      for (let page = start; page <= end; page += 1) {
        if (seen.has(page)) {
          throw new Error(`Page ${page} appears more than once in one output PDF.`);
        }
        seen.add(page);
        pages.push(page);
      }
    }
    return pages;
  });
}

export function splitIntoEqualGroups(pageCount: number, pagesPerGroup: number): number[][] {
  if (!Number.isSafeInteger(pageCount) || pageCount < 1) {
    throw new Error('The PDF must contain at least one page.');
  }
  if (!Number.isSafeInteger(pagesPerGroup) || pagesPerGroup < 1) {
    throw new Error('Pages per output must be a positive whole number.');
  }

  const groups: number[][] = [];
  for (let firstPage = 1; firstPage <= pageCount; firstPage += pagesPerGroup) {
    const lastPage = Math.min(firstPage + pagesPerGroup - 1, pageCount);
    groups.push(Array.from({ length: lastPage - firstPage + 1 }, (_, index) => firstPage + index));
  }
  return groups;
}
